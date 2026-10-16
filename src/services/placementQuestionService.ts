import { api } from '../lib/api'
import type {
  AdminPlacementQuestion,
  AdminQuestionRequestPayload,
  CefrLevel,
  PageResponse,
  QuestionBankStats,
  QuestionSkill,
} from '../types'

export interface QuestionFilterParams {
  level?: CefrLevel | ''
  skill?: QuestionSkill | ''
  isActive?: boolean | ''
  keyword?: string
  page?: number
  size?: number
  sort?: string
}

export const placementQuestionService = {
  /** Lấy danh sách câu hỏi theo bộ lọc và phân trang */
  getQuestions: (params: QuestionFilterParams = {}) => {
    const query = new URLSearchParams()
    if (params.page !== undefined) query.set('page', String(params.page))
    if (params.size !== undefined) query.set('size', String(params.size))
    if (params.sort) query.set('sort', params.sort)
    if (params.level) query.set('level', params.level)
    if (params.skill) query.set('skill', params.skill)
    if (params.isActive !== undefined && params.isActive !== '') {
      query.set('isActive', String(params.isActive))
    }
    if (params.keyword && params.keyword.trim()) {
      query.set('keyword', params.keyword.trim())
    }

    const queryStr = query.toString()
    return api<PageResponse<AdminPlacementQuestion>>(
      `/admin/questions${queryStr ? `?${queryStr}` : ''}`
    )
  },

  /** Lấy chi tiết 1 câu hỏi */
  getQuestionById: (id: number) => {
    return api<AdminPlacementQuestion>(`/admin/questions/${id}`)
  },

  /** Lấy dữ liệu thống kê ngân hàng câu hỏi (active/inactive, by level, by skill) */
  getStats: () => {
    return api<QuestionBankStats>('/admin/questions/stats')
  },

  /** Tạo câu hỏi mới */
  createQuestion: (payload: AdminQuestionRequestPayload) => {
    return api<AdminPlacementQuestion>('/admin/questions', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  /** Cập nhật câu hỏi */
  updateQuestion: (id: number, payload: AdminQuestionRequestPayload) => {
    return api<AdminPlacementQuestion>(`/admin/questions/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    })
  },

  /** Xóa câu hỏi */
  deleteQuestion: (id: number) => {
    return api<{ message: string }>(`/admin/questions/${id}`, {
      method: 'DELETE',
    })
  },

  /** Kích hoạt câu hỏi */
  activateQuestion: (id: number) => {
    return api<AdminPlacementQuestion>(`/admin/questions/${id}/activate`, {
      method: 'PATCH',
    })
  },

  /** Vô hiệu hóa câu hỏi */
  deactivateQuestion: (id: number) => {
    return api<AdminPlacementQuestion>(`/admin/questions/${id}/deactivate`, {
      method: 'PATCH',
    })
  },

  /** Bật/tắt nhanh trạng thái câu hỏi */
  toggleActive: (id: number, active: boolean) => {
    return active
      ? placementQuestionService.activateQuestion(id)
      : placementQuestionService.deactivateQuestion(id)
  },

  /** Tự động kiểm tra và sinh audio Azure Blob MP3 còn thiếu cho các câu hỏi Listening */
  generateMissingListeningAudio: () => {
    return api<Record<string, unknown>>('/admin/questions/listening-media/generate-missing', {
      method: 'POST',
    })
  },
}
