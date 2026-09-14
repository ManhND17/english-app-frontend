import { api } from '../lib/api'
import type { Role } from '../types'

type Session = {
  accessToken: string
  refreshToken: string
  role: Role
  fullName: string
  email: string
}

export async function login(email: string, password: string) {
  const session = await api<Session>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
  localStorage.setItem('english-app.accessToken', session.accessToken)
  localStorage.setItem('english-app.refreshToken', session.refreshToken)
  localStorage.setItem('english-app.role', session.role)
  localStorage.setItem('english-app.fullName', session.fullName)
  localStorage.setItem('english-app.email', session.email)
  return session
}

export function forgotPassword(email: string) {
  return api<void>(`/auth/forgot-password?email=${encodeURIComponent(email)}`, { method: 'POST' })
}

export function resetPassword(token: string, newPassword: string) {
  return api<void>(`/auth/reset-password?token=${encodeURIComponent(token)}&newPassword=${encodeURIComponent(newPassword)}`, { method: 'POST' })
}

export function changePassword(payload: { oldPassword: string; newPassword: string; confirmPassword: string }) {
  return api<void>('/auth/change-password', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function logout() {
  const refreshToken = localStorage.getItem('english-app.refreshToken')
  try {
    if (refreshToken) {
      await api<void>(`/auth/logout?refreshToken=${encodeURIComponent(refreshToken)}`, { method: 'POST' })
    }
  } catch {
    // Ngay cả khi server lỗi hoặc hết hạn token, ta vẫn dọn dẹp local session
  } finally {
    localStorage.removeItem('english-app.accessToken')
    localStorage.removeItem('english-app.refreshToken')
    localStorage.removeItem('english-app.role')
    localStorage.removeItem('english-app.fullName')
    localStorage.removeItem('english-app.email')
  }
}

