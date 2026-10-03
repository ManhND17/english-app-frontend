import { api } from '../lib/api'
import type { AccountDeletionResponse, UpdateProfilePayload, UserProfile } from '../types'

export const userService = {
  getProfile: () => api<UserProfile>('/users/me'),
  updateProfile: (payload: UpdateProfilePayload) =>
    api<UserProfile>('/users/me', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteAccount: (confirmation: string, refreshToken?: string) =>
    api<AccountDeletionResponse>('/users/me/deletion-request', {
      method: 'POST',
      body: JSON.stringify({ confirmation, refreshToken }),
    }),
}
