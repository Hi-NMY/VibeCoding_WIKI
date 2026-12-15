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
  readAdminSession,
  updateAdminSession,
} from '@/utils/auth'
import { showMessage } from './status'

const service: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  adapter: 'fetch',
})

interface EnhancedRequestConfig extends AxiosRequestConfig {
  pathParams?: Record<string, any>
  skipAuthRefresh?: boolean
}

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean
  skipAuthRefresh?: boolean
}

interface ApiError {
  code: number
  message: string
  status: number
  traceID?: string
}

let refreshPromise: Promise<NonNullable<ReturnType<typeof readAdminSession>>> | null = null

function normalizeError(error: AxiosError): ApiError {
  const responseData = error.response?.data as
    | { code?: number; message?: string; traceID?: string }
    | undefined
  const status = error.response?.status || 500
  return {
    code: responseData?.code || status,
    message: responseData?.message || showMessage(status, null),
    status,
    traceID: responseData?.traceID,
  }
}

function redirectToLogin() {
  const route = window.location.hash.slice(1) || '/admin/workbench'
  if (route.startsWith('/admin/login')) return
  window.location.hash = `#/admin/login?redirect=${encodeURIComponent(route)}`
}

async function refreshAccessToken() {
  const session = readAdminSession()
  if (!session?.refreshToken) {
    throw new Error('管理员登录状态已失效')
  }
  const payload = await service.post(
    '/admin/auth/refresh',
    { refreshToken: session.refreshToken },
    { skipAuthRefresh: true } as EnhancedRequestConfig,
  )
  if (!payload?.accessToken) {
    throw new Error('管理员登录状态已失效')
  }
  const nextSession = {
    ...session,
    ...payload,
    profile: payload.profile || session.profile,
    menus: session.menus || [],
    menusLoaded: Boolean(session.menusLoaded),
  }
  updateAdminSession(nextSession)
  return nextSession
}

service.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const session = readAdminSession()
    if (session?.accessToken) {
      config.headers.Authorization = `Bearer ${session.accessToken}`
    }
    return config
  },
  (error: AxiosError) => Promise.reject(normalizeError(error)),
)

service.interceptors.response.use(
  (response: AxiosResponse) => {
    const payload = response.data
    if ([0, 200].includes(payload?.code)) {
      return payload.data
    }
    return Promise.reject({
      code: payload?.code || response.status,
      message: payload?.message || showMessage(response.status, null),
      status: response.status,
      traceID: payload?.traceID,
    } satisfies ApiError)
  },
  async (error: AxiosError) => {
    const config = error.config as RetryableRequestConfig | undefined
    const normalized = normalizeError(error)
    const isAuthEndpoint = [
      '/admin/auth/login',
      '/admin/auth/refresh',
      '/admin/auth/captcha',
    ].some((path) => config?.url?.includes(path))

    if (
      normalized.status !== 401 ||
      !config ||
      config._retry ||
      config.skipAuthRefresh ||
      isAuthEndpoint
    ) {
      return Promise.reject(normalized)
    }

    config._retry = true
    try {
      refreshPromise ||= refreshAccessToken().finally(() => {
        refreshPromise = null
      })
      const session = await refreshPromise
      config.headers.Authorization = `Bearer ${session.accessToken}`
      return service.request(config)
    } catch (refreshError) {
      clearAdminSession()
      redirectToLogin()
      return Promise.reject(refreshError)
    }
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
