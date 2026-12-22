import type {
  AxiosError,
  AxiosInstance,
  AxiosRequestConfig,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from 'axios'
import axios from 'axios'
import { ADMIN_SESSION_KEY, ADMIN_TOKEN_KEY, BASE_URL } from '@/store/constants'
import { showMessage } from './status'

const service: AxiosInstance = axios.create({
  // baseURL: import.meta.env.BASE_URL + '',
  baseURL: BASE_URL + '',
  timeout: 15000,
  adapter: 'fetch',
})

interface EnhancedRequestConfig extends AxiosRequestConfig {
  pathParams?: Record<string, any>
}

// axios实例拦截请求
service.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem(ADMIN_TOKEN_KEY)
    if (token && shouldRenew(config.url)) {
      await renewTokenIfNeeded(token)
    }
    const currentToken = localStorage.getItem(ADMIN_TOKEN_KEY)
    if (currentToken) {
      config.headers.Authorization = `Bearer ${currentToken}`
    }
    return config
  },
  (error: AxiosError) => {
    return Promise.reject(error)
  },
)

// axios实例拦截响应
service.interceptors.response.use(
  (response: AxiosResponse) => {
    const { status, data } = response
    if (status === 200 && [0, 200].includes(data.code)) {
      return data
    }
    const message = showMessage(data.code, data.message)
    return Promise.reject(data)
  },
  // 请求失败
  (error: AxiosError) => {
    const status = error.response?.status
    if (status === 401) {
      localStorage.removeItem(ADMIN_TOKEN_KEY)
      localStorage.removeItem(ADMIN_SESSION_KEY)
      sessionStorage.removeItem(ADMIN_TOKEN_KEY)
      sessionStorage.removeItem(ADMIN_SESSION_KEY)
      const currentRoute = window.location.hash.replace(/^#/, '') || '/'
      if (!currentRoute.startsWith('/login')) {
        window.location.hash = `#/login?redirect=${encodeURIComponent(currentRoute)}`
      }
    }
    showMessage(status, null)
    return Promise.reject(error.response ?? error)
  },
)

let renewingPromise: Promise<void> | null = null

function shouldRenew(url?: string) {
  return !url?.includes('/auth/sessions')
}

async function renewTokenIfNeeded(token: string) {
  try {
    const session = JSON.parse(localStorage.getItem(ADMIN_SESSION_KEY) || 'null')
    if (!session?.expiresAt) {
      return
    }
    const expiresAt = new Date(session.expiresAt.replace(' ', 'T')).getTime()
    if (!Number.isFinite(expiresAt) || expiresAt - Date.now() > 5 * 60 * 1000) {
      return
    }
    if (!renewingPromise) {
      renewingPromise = axios
        .post(`${BASE_URL}/admin/auth/sessions/renew`, undefined, {
          adapter: 'fetch',
          headers: { Authorization: `Bearer ${token}` },
        })
        .then((response) => {
          if (response.data?.code !== 200) {
            return
          }
          localStorage.setItem(ADMIN_TOKEN_KEY, response.data.data.token)
          session.expiresAt = response.data.data.expiresAt
          localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(session))
        })
        .finally(() => {
          renewingPromise = null
        })
    }
    await renewingPromise
  } catch {
    renewingPromise = null
  }
}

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
      if (value.every((item) => item instanceof File)) {
        value.forEach((file) => formData.append(formattedKey, file))
      } else {
        value.forEach((item, index) => {
          createFormData({ [index]: item }, formData, formattedKey)
        })
      }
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
