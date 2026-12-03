import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api'

export const getStoredToken = (key: string): string | null => {
  return localStorage.getItem(key) || sessionStorage.getItem(key)
}

export const setStoredTokens = (access: string, refresh: string, remember = true) => {
  const storage = remember ? localStorage : sessionStorage
  storage.setItem('lbl_access_token', access)
  storage.setItem('lbl_refresh_token', refresh)
}

export const clearStoredTokens = () => {
  localStorage.removeItem('lbl_access_token')
  localStorage.removeItem('lbl_refresh_token')
  sessionStorage.removeItem('lbl_access_token')
  sessionStorage.removeItem('lbl_refresh_token')
}

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use((config) => {
  const token = getStoredToken('lbl_access_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

let isRefreshing = false
let failedQueue: Array<{ resolve: (token: string) => void; reject: (err: unknown) => void }> = []

const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) prom.reject(error)
    else if (token) prom.resolve(token)
  })
  failedQueue = []
}

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const originalRequest = error.config
    if (error.response?.status === 401 && !originalRequest._retry && !originalRequest.url?.includes('/auth/login/')) {
      const refresh = getStoredToken('lbl_refresh_token')
      if (!refresh) {
        clearStoredTokens()
        return Promise.reject(error)
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({
            resolve: (token: string) => {
              originalRequest.headers.Authorization = `Bearer ${token}`
              resolve(api(originalRequest))
            },
            reject,
          })
        })
      }

      originalRequest._retry = true
      isRefreshing = true
      try {
        const res = await axios.post(`${API_BASE_URL}/auth/token/refresh/`, { refresh })
        const newAccess = res.data.access
        const newRefresh = res.data.refresh || refresh
        const remember = Boolean(localStorage.getItem('lbl_refresh_token'))
        setStoredTokens(newAccess, newRefresh, remember)
        processQueue(null, newAccess)
        originalRequest.headers.Authorization = `Bearer ${newAccess}`
        return api(originalRequest)
      } catch (refreshError) {
        processQueue(refreshError, null)
        clearStoredTokens()
        return Promise.reject(refreshError)
      } finally {
        isRefreshing = false
      }
    }
    return Promise.reject(error)
  }
)

export const extractErrorMessage = (err: unknown, fallback = 'Something went wrong.'): string => {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data
    if (typeof data === 'string') return data
    if (data?.detail) return String(data.detail)
    if (data && typeof data === 'object') {
      const firstKey = Object.keys(data)[0]
      const val = data[firstKey]
      if (Array.isArray(val) && val.length > 0) return `${firstKey}: ${val[0]}`
      if (typeof val === 'string') return val
    }
  }
  return fallback
}
