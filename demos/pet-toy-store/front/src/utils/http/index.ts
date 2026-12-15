import axios, {
  type AxiosError,
  type AxiosInstance,
  type AxiosRequestConfig,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios'
import { BASE_URL } from '@/store/constants'
import { clearAuthSession, readAuthSession, updateAuthSession } from '@/utils/auth'
import { showMessage } from './status'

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

const service: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  adapter: 'fetch',
})

let refreshPromise: Promise<NonNullable<ReturnType<typeof readAuthSession>>> | null = null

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
  const route = window.location.hash.slice(1) || '/'
  if (['/login', '/register'].some((path) => route.startsWith(path))) return
  window.location.hash = `#/login?redirect=${encodeURIComponent(route)}`
}

async function refreshAccessToken() {
  const session = readAuthSession()
  if (!session?.refreshToken) {
    throw new Error('登录状态已失效')
  }
  const payload = await service.post(
    '/auth/refresh',
    { refreshToken: session.refreshToken },
    { skipAuthRefresh: true } as EnhancedRequestConfig,
  )
  if (!payload?.accessToken) {
    throw new Error('登录状态已失效')
  }
  const nextSession = {
    ...payload,
    profile: payload.profile || session.profile,
  }
  updateAuthSession(nextSession)
  return nextSession
}

service.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const session = readAuthSession()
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
      '/auth/login',
      '/auth/register',
      '/auth/refresh',
      '/auth/captcha',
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
      clearAuthSession()
      redirectToLogin()
      return Promise.reject(refreshError)
    }
  },
)

const request = <T = any>(config: EnhancedRequestConfig): Promise<T> => {
  if (config.pathParams) {
    config.url = config.url?.replace(/{(\w+)}/g, (_, key) =>
      encodeURIComponent(config.pathParams![key]),
    )
  }

  if (config.method?.toUpperCase() === 'POST' && hasFileData(config.data)) {
    config.data = createFormData(config.data)
    config.headers = {
      ...config.headers,
      'Content-Type': 'multipart/form-data;charset=utf-8',
    }
  }

  return service.request(config)
}

const hasFileData = (data: any): boolean => {
  if (!data) return false
  return Object.values(data).some(
    (item) =>
      item instanceof File ||
      item instanceof FileList ||
      (Array.isArray(item) && item.some((value) => value instanceof File)),
  )
}

const createFormData = (
  data: Record<string, any>,
  formData = new FormData(),
  parentKey = '',
) => {
  Object.entries(data).forEach(([key, value]) => {
    const formattedKey = parentKey ? `${parentKey}[${key}]` : key
    if (value instanceof File) {
      formData.append(formattedKey, value)
    } else if (value instanceof FileList) {
      Array.from(value).forEach((file) => formData.append(formattedKey, file))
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
