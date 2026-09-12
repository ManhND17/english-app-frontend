import { endpoints } from '../lib/api'

export async function login(email: string, password: string) {
  const session = await endpoints.login({ email, password })
  localStorage.setItem('english-app.accessToken', session.accessToken)
  localStorage.setItem('english-app.refreshToken', session.refreshToken)
  localStorage.setItem('english-app.role', session.role)
  return session
}
