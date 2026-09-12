const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api/v1'

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('digiworld.accessToken')
  const response = await fetch(`${API_URL}${path}`, { ...options, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers } })
  if (!response.ok) throw new Error((await response.text()) || `Request failed (${response.status})`)
  const body = await response.json()
  return body.data ?? body
}

export const endpoints = {
  login: (payload: { email: string; password: string }) => api<{ accessToken: string; refreshToken: string; role: Role; fullName: string; email: string }>('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  adminUsers: () => api('/admin/users?page=0&size=10'),
  adminCourses: () => api('/admin/courses?page=0&size=10'),
  teacherCourses: () => api('/teacher/courses?page=0&size=10'),
}
