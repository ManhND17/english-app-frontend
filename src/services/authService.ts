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
