import { api } from '../lib/api'
import type { Course, PageResponse } from '../types'

export const courseService = {
  listForAdmin: (page = 0, size = 20) => api<PageResponse<Course>>(`/admin/courses?page=${page}&size=${size}`),
  listForTeacher: (page = 0, size = 20) => api<PageResponse<Course>>(`/teacher/courses?page=${page}&size=${size}`),
}
