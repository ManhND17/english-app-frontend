import { api } from '../lib/api'
import type { AdminCourseSuggestions, EnrollmentRequest, EnrollmentRequestStatus, PageResponse } from '../types'

export interface AdminEnrollmentListParams {
  status?: EnrollmentRequestStatus
  courseId?: number
  page?: number
  size?: number
}

export const enrollmentService = {
  listForAdmin: (params: AdminEnrollmentListParams = {}) => {
    const query = new URLSearchParams({
      page: String(params.page ?? 0),
      size: String(params.size ?? 20),
    })
    if (params.status) query.set('status', params.status)
    if (params.courseId != null) query.set('courseId', String(params.courseId))
    return api<PageResponse<EnrollmentRequest>>(`/admin/enrollment-requests?${query}`)
  },

  approve: (requestId: number) =>
    api<EnrollmentRequest>(`/admin/enrollment-requests/${requestId}/approve`, {
      method: 'POST',
    }),

  reject: (requestId: number, note: string) =>
    api<EnrollmentRequest>(`/admin/enrollment-requests/${requestId}/reject`, {
      method: 'POST',
      body: JSON.stringify({ note }),
    }),

  suggestions: (studentId: number) =>
    api<AdminCourseSuggestions>(`/admin/courses/suggestions?studentId=${studentId}`),
}

