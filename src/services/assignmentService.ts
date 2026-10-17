import { api } from '../lib/api'
import type { Assignment, AssignmentPayload, AssignmentSubmission, AssignmentSubmissionDetail, AssignmentSubmissionStatus, AssignmentSummary, AudioUploadResponse, GradeSubmissionPayload, PageResponse, VocabularyAssignmentProgress } from '../types'

export interface AssignmentListParams {
  page?: number
  size?: number
  keyword?: string
}

export interface SubmissionListParams {
  page?: number
  size?: number
  status?: AssignmentSubmissionStatus
}

const base = (courseId: number) => `/teacher/courses/${courseId}/assignments`

export const assignmentService = {
  list: (courseId: number, params: AssignmentListParams = {}) => {
    const query = new URLSearchParams({ page: String(params.page ?? 0), size: String(params.size ?? 10) })
    if (params.keyword) query.set('keyword', params.keyword)
    return api<PageResponse<Assignment>>(`${base(courseId)}?${query}`)
  },
  summary: (courseId: number) => api<AssignmentSummary>(`${base(courseId)}/summary`),
  create: (courseId: number, payload: AssignmentPayload) =>
    api<Assignment>(base(courseId), { method: 'POST', body: JSON.stringify(payload) }),
  update: (courseId: number, assignmentId: number, payload: AssignmentPayload) =>
    api<Assignment>(`${base(courseId)}/${assignmentId}`, { method: 'PUT', body: JSON.stringify(payload) }),
  remove: (courseId: number, assignmentId: number) =>
    api<void>(`${base(courseId)}/${assignmentId}`, { method: 'DELETE' }),

  listSubmissions: (courseId: number, assignmentId: number, params: SubmissionListParams = {}) => {
    const query = new URLSearchParams({ page: String(params.page ?? 0), size: String(params.size ?? 10) })
    if (params.status) query.set('status', params.status)
    return api<PageResponse<AssignmentSubmission>>(`${base(courseId)}/${assignmentId}/submissions?${query}`)
  },
  /** VOCABULARY: words done by every active student, those who have not submitted first */
  getVocabularyProgress: (courseId: number, assignmentId: number) =>
    api<VocabularyAssignmentProgress>(`${base(courseId)}/${assignmentId}/vocabulary-progress`),
  getSubmission: (courseId: number, assignmentId: number, submissionId: number) =>
    api<AssignmentSubmissionDetail>(`${base(courseId)}/${assignmentId}/submissions/${submissionId}`),
  grade: (courseId: number, assignmentId: number, submissionId: number, payload: GradeSubmissionPayload) =>
    api<AssignmentSubmission>(`${base(courseId)}/${assignmentId}/submissions/${submissionId}/grade`, {
      method: 'PUT', body: JSON.stringify(payload),
    }),

  uploadAudioComment: (file: Blob, fileName: string) => {
    const data = new FormData()
    data.append('file', file, fileName)
    return api<AudioUploadResponse>('/teacher/upload-audio', { method: 'POST', body: data })
  },
}
