import { api } from '../lib/api'
import type { PageResponse, Role, UserCreateParams, UserProfile, UserStats, UserUpdateParams } from '../types'

export interface UserFilterParams {
  page?: number
  size?: number
  keyword?: string
  role?: Role
  isActive?: boolean
  /** `column,direction`, e.g. `createdAt,desc`; the backend accepts id, fullName, email, createdAt. */
  sort?: string
}

export const adminService = {
  listUsers: (params: UserFilterParams = {}) => {
    const query = new URLSearchParams({
      page: String(params.page ?? 0),
      size: String(params.size ?? 10),
    })
    if (params.keyword) query.set('keyword', params.keyword)
    if (params.role) query.set('role', params.role)
    if (params.isActive !== undefined) query.set('isActive', String(params.isActive))
    if (params.sort) query.set('sort', params.sort)
    return api<PageResponse<UserProfile>>(`/admin/users?${query}`)
  },

  userStats: () => api<UserStats>('/admin/users/stats'),

  createUser: (payload: UserCreateParams) =>
    api<UserProfile>('/admin/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateUser: (id: number, payload: UserUpdateParams) =>
    api<UserProfile>(`/admin/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  activateUser: (id: number) =>
    api<UserProfile>(`/admin/users/${id}/activate`, {
      method: 'PATCH',
    }),

  deactivateUser: (id: number) =>
    api<UserProfile>(`/admin/users/${id}/deactivate`, {
      method: 'PATCH',
    }),

  resetUserPassword: (id: number, newPassword: string) =>
    api<void>(`/admin/users/${id}/reset-password`, {
      method: 'POST',
      body: JSON.stringify({ newPassword }),
    }),

  deleteUser: (id: number) =>
    api<void>(`/admin/users/${id}`, {
      method: 'DELETE',
    }),
}
