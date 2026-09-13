import { api } from '../lib/api'
import type { PageResponse, Role, UserCreateParams, UserProfile, UserUpdateParams } from '../types'

export interface UserFilterParams {
  page?: number
  size?: number
  keyword?: string
  role?: Role
}

export const adminService = {
  listUsers: (params: UserFilterParams = {}) => {
    const query = new URLSearchParams({
      page: String(params.page ?? 0),
      size: String(params.size ?? 10),
    })
    if (params.keyword) query.set('keyword', params.keyword)
    if (params.role) query.set('role', params.role)
    return api<PageResponse<UserProfile>>(`/admin/users?${query}`)
  },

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

  deleteUser: (id: number) =>
    api<void>(`/admin/users/${id}`, {
      method: 'DELETE',
    }),
}
