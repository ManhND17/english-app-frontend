import type { Role } from '../types'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api/v1'
const ACCESS_TOKEN_KEY = 'english-app.accessToken'
const REFRESH_TOKEN_KEY = 'english-app.refreshToken'
let refreshInFlight: Promise<string | null> | null = null

type RefreshedSession = {
  accessToken: string
  refreshToken?: string
  role?: Role
  fullName?: string
  email?: string
}

export function clearSession() {
  localStorage.removeItem(ACCESS_TOKEN_KEY)
  localStorage.removeItem(REFRESH_TOKEN_KEY)
  localStorage.removeItem('english-app.role')
  localStorage.removeItem('english-app.fullName')
  localStorage.removeItem('english-app.email')
  window.dispatchEvent(new Event('english-app:session-expired'))
}

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY)
  if (!refreshToken) {
    return null
  }

  if (!refreshInFlight) {
    refreshInFlight = fetch(
      `${API_URL}/auth/refresh-token?refreshToken=${encodeURIComponent(refreshToken)}`,
      { method: 'POST' }
    )
      .then(async (response) => {
        if (!response.ok) {
          return null
        }
        const body = await response.json()
        const session = (body.data ?? body) as RefreshedSession
        if (!session.accessToken) {
          return null
        }

        localStorage.setItem(ACCESS_TOKEN_KEY, session.accessToken)
        if (session.refreshToken) {
          localStorage.setItem(REFRESH_TOKEN_KEY, session.refreshToken)
        }
        if (session.role) {
          localStorage.setItem('english-app.role', session.role)
        }
        if (session.fullName) {
          localStorage.setItem('english-app.fullName', session.fullName)
        }
        if (session.email) {
          localStorage.setItem('english-app.email', session.email)
        }

        return session.accessToken
      })
      .catch(() => null)
      .finally(() => {
        refreshInFlight = null
      })
  }

  return refreshInFlight
}

export async function api<T>(
  path: string,
  options: RequestInit = {},
  hasRetriedAfterRefresh = false
): Promise<T> {
  const token = localStorage.getItem(ACCESS_TOKEN_KEY)
  const isFormData = options.body instanceof FormData

  const headers: HeadersInit = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  })

  if (!response.ok) {
    if (response.status === 401) {
      const canRefresh =
        !hasRetriedAfterRefresh &&
        path !== '/auth/login' &&
        path !== '/auth/refresh-token'

      if (canRefresh && (await refreshAccessToken())) {
        return api<T>(path, options, true)
      }

      if (path !== '/auth/login') {
        clearSession()
      }

      throw new Error(
        path === '/auth/login'
          ? 'Sai tài khoản hoặc mật khẩu.'
          : 'Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn.'
      )
    }

    if (response.status === 403) {
      throw new Error('Tài khoản không có quyền truy cập chức năng này.')
    }

    const raw = await response.text()
    try {
      const parsed = JSON.parse(raw)
      throw new Error(parsed.message || parsed.error || `Yêu cầu thất bại (${response.status})`)
    } catch (error) {
      if (error instanceof Error && error.message !== raw) {
        throw error
      }
      throw new Error(raw || `Yêu cầu thất bại (${response.status})`)
    }
  }

  const body = await response.json()
  return body.data ?? body
}

/** Binary download through the same auth/refresh handling as api(); throws the server's message on failure. */
export async function apiBlob(path: string, hasRetriedAfterRefresh = false): Promise<Blob> {
  const token = localStorage.getItem(ACCESS_TOKEN_KEY)
  const response = await fetch(`${API_URL}${path}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} })
  if (response.status === 401 && !hasRetriedAfterRefresh && (await refreshAccessToken())) {
    return apiBlob(path, true)
  }
  if (!response.ok) {
    if (response.status === 401) clearSession()
    const body = await response.json().catch(() => null) as { message?: string } | null
    throw new Error(body?.message || `Không thể tải tệp (${response.status})`)
  }
  return response.blob()
}
