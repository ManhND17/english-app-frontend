import { api } from '../lib/api'
import type { UpdateProfilePayload, UserProfile } from '../types'

export const userService = {
  getProfile: () => api<UserProfile>('/users/me'),
  updateProfile: (payload: UpdateProfilePayload) =>
    api<UserProfile>('/users/me', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
}
