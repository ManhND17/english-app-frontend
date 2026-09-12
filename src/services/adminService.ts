import { api } from '../lib/api'

export const adminService = {
  listUsers: (page = 0, size = 10) => api(`/admin/users?page=${page}&size=${size}`),
}
