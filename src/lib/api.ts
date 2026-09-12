import type { Course, PageResponse, Role } from '../types'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api/v1'

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('english-app.accessToken')
  const response = await fetch(`${API_URL}${path}`, { ...options, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers } })
  if (!response.ok) {
    if (response.status === 401) throw new Error('Phiên đăng nhập hết hạn hoặc chưa có access token.')
    if (response.status === 403) throw new Error('Tài khoản không có quyền truy cập chức năng này.')
    throw new Error((await response.text()) || `Request failed (${response.status})`)
  }
  const body = await response.json()
  return body.data ?? body
}

export const endpoints = {
  login: (payload: { email: string; password: string }) => api<{ accessToken: string; refreshToken: string; role: Role; fullName: string; email: string }>('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  adminUsers: () => api('/admin/users?page=0&size=10'),
  adminCourses: (page = 0, size = 10) => api<PageResponse<Course>>(`/admin/courses?page=${page}&size=${size}`),
  teacherCourses: (page = 0, size = 10) => api<PageResponse<Course>>(`/teacher/courses?page=${page}&size=${size}`),
}
