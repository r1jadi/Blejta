import axios, { AxiosError } from 'axios'
import { getApiUrl } from './api-url'

const API = axios.create({ baseURL: getApiUrl(), timeout: 15_000 })

const AUTH_KEY = 'auth-storage'

/** Token lives in sessionStorage for admins and localStorage for customers (see auth-store). */
function readToken(): string | null {
  if (typeof window === 'undefined') return null
  const raw = sessionStorage.getItem(AUTH_KEY) || localStorage.getItem(AUTH_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw)?.state?.token ?? null
  } catch {
    return null
  }
}

API.interceptors.request.use((config) => {
  const token = readToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

API.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    // Only treat a 401 as "session expired" when we actually sent a token.
    // (A wrong password on /auth/login is also a 401 and must reach the form.)
    const sentToken = !!error.config?.headers?.Authorization
    if (error.response?.status === 401 && sentToken && typeof window !== 'undefined') {
      localStorage.removeItem(AUTH_KEY)
      sessionStorage.removeItem(AUTH_KEY)
      window.location.href = `/login?next=${encodeURIComponent(window.location.pathname)}`
    }
    return Promise.reject(error)
  },
)

/** Human-readable message from an API error (NestJS validation errors come as an array). */
export function getErrorMessage(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (axios.isAxiosError(error)) {
    if (!error.response) return 'Cannot reach the server. Check your connection and try again.'
    const message = (error.response.data as { message?: string | string[] } | undefined)?.message
    if (Array.isArray(message)) return message.join('. ')
    if (message) return message
  }
  if (error instanceof Error && error.message) return error.message
  return fallback
}

export default API
