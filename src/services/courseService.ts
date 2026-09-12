import { api } from '../lib/api'
import type { Course } from '../types'

export const courseService = {
  listForAdmin: () => api<Course[]>('/admin/courses?page=0&size=20'),
  listForTeacher: () => api<Course[]>('/teacher/courses?page=0&size=20'),
}
