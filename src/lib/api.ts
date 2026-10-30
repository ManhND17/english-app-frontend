import type { Role } from '../types'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api/v1'
const ACCESS_TOKEN_KEY = 'english-app.accessToken'
const REFRESH_TOKEN_KEY = 'english-app.refreshToken'
let refreshInFlight: Promise<string | null> | null = null

export type ApiErrorBody = {
  status?: number
  code?: number
  message?: string
  error?: string
  data?: unknown
  path?: string
}

/** Keeps structured backend errors available while remaining compatible with existing `err instanceof Error` code. */
export class ApiError extends Error {
  readonly status: number
  readonly code?: number
  readonly data?: unknown
  readonly path?: string

  constructor(status: number, body: ApiErrorBody | null, fallbackMessage: string) {
    super(body?.message || body?.error || fallbackMessage)
    this.name = 'ApiError'
    this.status = status
    this.code = body?.code
    this.data = body?.data
    this.path = body?.path
  }
}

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
    // In the body, not the URL: a long-lived token in the query string ends up in server and proxy logs.
    refreshInFlight = fetch(`${API_URL}/auth/refresh-token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    })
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
    let parsed: ApiErrorBody | null = null
    try {
      parsed = raw ? JSON.parse(raw) as ApiErrorBody : null
    } catch {
      // Some infrastructure errors return plain text instead of the backend error envelope.
    }
    throw new ApiError(response.status, parsed, raw || `Yêu cầu thất bại (${response.status})`)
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
    const body = await response.json().catch(() => null) as ApiErrorBody | null
    throw new ApiError(response.status, body, `Không thể tải tệp (${response.status})`)
  }
  return response.blob()
}
