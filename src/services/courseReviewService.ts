import { api } from '../lib/api'
import type {
  AiDraftReviewPayload, CourseReview, CourseReviewPeriodType, OverdueReviewSummary, SaveCourseReviewPayload,
} from '../types'

export const courseReviewService = {
  getPendingReviews: () => api<CourseReview[]>('/teacher/reviews'),

  getCourseReviews: (courseId: number, periodType?: CourseReviewPeriodType, periodIndex?: number) => {
    const params = new URLSearchParams()
    if (periodType) params.append('periodType', periodType)
    if (periodIndex != null) params.append('periodIndex', String(periodIndex))
    const query = params.toString() ? `?${params.toString()}` : ''
    return api<CourseReview[]>(`/courses/${courseId}/reviews${query}`)
  },

  generateAiDrafts: (courseId: number, payload: AiDraftReviewPayload) =>
    api<CourseReview[]>(`/courses/${courseId}/reviews/ai-drafts`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  saveReviewDraft: (courseId: number, reviewId: number, payload: SaveCourseReviewPayload) =>
    api<CourseReview>(`/courses/${courseId}/reviews/${reviewId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  publishReview: (courseId: number, reviewId: number) =>
    api<CourseReview>(`/courses/${courseId}/reviews/${reviewId}/publish`, {
      method: 'POST',
    }),

  getOverdueReviews: () => api<OverdueReviewSummary[]>('/admin/reviews/overdue'),

  getStudentReviews: (courseId: number) => api<CourseReview[]>(`/student/courses/${courseId}/reviews`),
}
