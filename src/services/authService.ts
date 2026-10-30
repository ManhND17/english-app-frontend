import { api } from '../lib/api'
import type { Role } from '../types'

type Session = {
  accessToken: string
  refreshToken: string
  role: Role
  fullName: string
  email: string
}

/** The web app is for admins and teachers only; students use the mobile app. */
const WEB_ROLES: Role[] = ['ADMIN', 'TEACHER']

export const isWebRole = (role: string | null): role is Role => WEB_ROLES.includes(role as Role)

/** Whether a stored session may open the web app; a stored student session is cleared. */
export function hasWebSession() {
  if (!localStorage.getItem('english-app.accessToken')) return false
  if (isWebRole(localStorage.getItem('english-app.role'))) return true
  clearSession()
  return false
}

export async function login(email: string, password: string) {
  const session = await api<Session>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
  if (!isWebRole(session.role)) {
    // Do not keep a student session in the browser; revoke its refresh token on the server too.
    await api<void>('/auth/logout', { method: 'POST', body: JSON.stringify({ refreshToken: session.refreshToken }) })
      .catch(() => undefined)
    throw new Error('Trang quản trị chỉ dành cho giáo viên và quản trị viên. Học viên vui lòng dùng ứng dụng trên điện thoại.')
  }
  localStorage.setItem('english-app.accessToken', session.accessToken)
  localStorage.setItem('english-app.refreshToken', session.refreshToken)
  localStorage.setItem('english-app.role', session.role)
  localStorage.setItem('english-app.fullName', session.fullName)
  localStorage.setItem('english-app.email', session.email)
  return session
}

/** Forgot password, step 1: emails a 6-digit code (same answer whether or not the email is registered). */
export function forgotPassword(email: string) {
  return api<void>(`/auth/forgot-password?email=${encodeURIComponent(email)}`, { method: 'POST' })
}

/** Step 2: a correct code is swapped for a reset token valid for `expiresInSeconds`. */
export function verifyResetOtp(email: string, otp: string) {
  return api<{ resetToken: string; expiresInSeconds: number }>('/auth/verify-reset-otp', {
    method: 'POST',
    body: JSON.stringify({ email, otp }),
  })
}

/** Step 3: the token from step 2 sets the new password. */
export function resetPassword(token: string, newPassword: string) {
  // In the body: a password in the URL would end up in server access logs.
  return api<void>('/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify({ token, newPassword }),
  })
}

/**
 * Changing the password revokes every earlier token (all devices); the response carries a new pair that keeps
 * this browser signed in.
 */
export async function changePassword(payload: { oldPassword: string; newPassword: string; confirmPassword: string }) {
  const session = await api<Session>('/auth/change-password', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
  localStorage.setItem('english-app.accessToken', session.accessToken)
  localStorage.setItem('english-app.refreshToken', session.refreshToken)
}

export async function logout() {
  const refreshToken = localStorage.getItem('english-app.refreshToken')
  try {
    if (refreshToken) {
      await api<void>('/auth/logout', { method: 'POST', body: JSON.stringify({ refreshToken }) })
    }
  } catch {
    // Ngay cả khi server lỗi hoặc hết hạn token, ta vẫn dọn dẹp local session
  } finally {
    clearSession()
  }
}

function clearSession() {
  localStorage.removeItem('english-app.accessToken')
  localStorage.removeItem('english-app.refreshToken')
  localStorage.removeItem('english-app.role')
  localStorage.removeItem('english-app.fullName')
  localStorage.removeItem('english-app.email')
}

