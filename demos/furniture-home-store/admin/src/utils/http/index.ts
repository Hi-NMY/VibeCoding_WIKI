import type {
  AxiosError,
  AxiosInstance,
  AxiosRequestConfig,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from 'axios'
import axios from 'axios'
import { BASE_URL } from '@/store/constants'
import {
  clearAdminSession,
  getAccessToken,
  getRefreshToken,
  saveAdminTokens,
} from '@/services/auth-session'

const service: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  adapter: 'fetch',
})

interface EnhancedRequestConfig extends AxiosRequestConfig {
  pathParams?: Record<string, any>
  _retry?: boolean
}

service.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const accessToken = getAccessToken()
    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`
    }
    return config
  },
  (error: AxiosError) => {
    return Promise.reject(error)
  },
)

service.interceptors.response.use(
  (response: AxiosResponse) => {
    const { data } = response
    if ([0, 200].includes(data.code)) {
      return data.data
    }
    return Promise.reject(data)
  },
  async (error: AxiosError) => {
    const response = error.response
    const originalRequest = error.config as EnhancedRequestConfig | undefined
    const status = response?.status ?? 500
    const responseData = response?.data as
      | { code?: number; message?: string; data?: unknown; traceID?: string }
      | undefined
    const isAuthEndpoint =
      originalRequest?.url?.includes('/auth/') ||
      originalRequest?.url?.includes('/captcha')

    if (
      status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !isAuthEndpoint &&
      getRefreshToken()
    ) {
      originalRequest._retry = true
      try {
        const refreshResponse = await axios.post(
          `${BASE_URL}/admin/auth/refresh`,
          { refreshToken: getRefreshToken() },
          { timeout: 15000, adapter: 'fetch' },
        )
        const tokens = refreshResponse.data?.data
        saveAdminTokens(tokens)
        originalRequest.headers = {
          ...originalRequest.headers,
          Authorization: `Bearer ${tokens.accessToken}`,
        }
        return service.request(originalRequest)
      } catch {
        clearAdminSession()
        window.dispatchEvent(new CustomEvent('admin-auth:expired'))
      }
    }

    if (status === 401 && !isAuthEndpoint) {
      clearAdminSession()
      window.dispatchEvent(new CustomEvent('admin-auth:expired'))
    }

    return Promise.reject({
      status,
      code: responseData?.code ?? status,
      message: responseData?.message || '请求失败，请稍后重试',
      data: responseData?.data ?? null,
      traceID: responseData?.traceID ?? '',
    })
  },
)

// 核心请求方法
const request = <T = any>(config: EnhancedRequestConfig): Promise<T> => {
  // 处理路径参数
  if (config.pathParams) {
    config.url = config.url?.replace(/{(\w+)}/g, (_, key) =>
      encodeURIComponent(config.pathParams![key]),
    )
  }

  // 自动处理FormData
  if (config.method?.toUpperCase() === 'POST' && hasFileData(config.data)) {
    config.data = createFormData(config.data)
    config.headers = {
      ...config.headers,
      'Content-Type': 'multipart/form-data;charset=utf-8',
    }
  }

  return service.request(config)
}

// 类型守卫检查文件数据
const hasFileData = (data: any): boolean => {
  if (!data) {
    return false
  }
  return Object.values(data).some(
    (item) =>
      item instanceof File ||
      item instanceof FileList ||
      (Array.isArray(item) && item.some((i) => i instanceof File)),
  )
}

// 递归创建FormData
const createFormData = (data: Record<string, any>, formData = new FormData(), parentKey = '') => {
  Object.entries(data).forEach(([key, value]) => {
    const formattedKey = parentKey ? `${parentKey}[${key}]` : key

    if (value instanceof File) {
      formData.append(formattedKey, value)
    } else if (value instanceof FileList) {
      Array.from(value).forEach((file) => {
        formData.append(formattedKey, file)
      })
    } else if (Array.isArray(value)) {
      value.forEach((item, index) => {
        createFormData({ [index]: item }, formData, formattedKey)
      })
    } else if (typeof value === 'object' && value !== null) {
      createFormData(value, formData, formattedKey)
    } else {
      formData.append(formattedKey, value)
    }
  })
  return formData
}

// GET请求封装
export function get<T = any>(
  url: string,
  params?: Record<string, any>,
  pathParams?: Record<string, any>,
  config?: EnhancedRequestConfig,
): Promise<T> {
  return request<T>({
    url,
    method: 'GET',
    params,
    pathParams,
    ...config,
  })
}

// POST请求封装
export function post<T = any>(
  url: string,
  data?: Record<string, any>,
  config?: EnhancedRequestConfig,
): Promise<T> {
  return request<T>({
    url,
    method: 'POST',
    data,
    ...config,
  })
}

export default {
  request,
  get,
  post,
}

export type { AxiosInstance, AxiosResponse }
