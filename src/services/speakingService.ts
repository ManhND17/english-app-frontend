import { api, apiBlob } from '../lib/api'
import type {
  PageResponse,
  ScenarioSuggestRequest,
  ScenarioSuggestResponse,
  SessionEvaluationResponse,
  SpeakingReportSummary,
  SpeakingScenario,
  SpeakingScenarioFilterParams,
  SpeakingScenarioRequest,
} from '../types'

export function parseHintPhrases(raw: unknown): string[] {
  if (!raw) return []
  if (Array.isArray(raw)) {
    return raw.map((item) => (typeof item === 'string' ? item.trim() : String(item))).filter(Boolean)
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim()
    if (!trimmed) return []
    try {
      const parsed = JSON.parse(trimmed)
      if (Array.isArray(parsed)) {
        return parsed.map((item) => (typeof item === 'string' ? item.trim() : String(item))).filter(Boolean)
      }
    } catch {
      return trimmed.split(/\r?\n/).map((s) => s.trim()).filter(Boolean)
    }
  }
  return []
}

export function formatHintPhrasesToJson(phrases: string[]): string {
  const cleanPhrases = phrases.map((p) => p.trim()).filter((p) => p.length > 0)
  return JSON.stringify(cleanPhrases)
}

// Kiểm tra tính hợp lệ dữ liệu kịch bản trước khi gửi lên API
export function validateScenarioForm(data: {
  titleVi?: string
  titleEn?: string
  contextDescription?: string
  aiRoleName?: string
  aiRoleAvatarUrl?: string
  aiSystemPrompt?: string
  goalDescription?: string
  cefrLevel?: string
  hints?: string[]
}): { isValid: boolean; errors: Record<string, string> } {
  const errors: Record<string, string> = {}

  if (!data.titleVi?.trim()) {
    errors.titleVi = 'Tiêu đề tiếng Việt không được để trống'
  } else if (data.titleVi.trim().length > 200) {
    errors.titleVi = 'Tiêu đề tiếng Việt tối đa 200 ký tự'
  }

  if (!data.titleEn?.trim()) {
    errors.titleEn = 'Tiêu đề tiếng Anh không được để trống'
  } else if (data.titleEn.trim().length > 200) {
    errors.titleEn = 'Tiêu đề tiếng Anh tối đa 200 ký tự'
  }

  if (!data.contextDescription?.trim()) {
    errors.contextDescription = 'Mô tả ngữ cảnh không được để trống'
  } else if (data.contextDescription.trim().length > 2000) {
    errors.contextDescription = 'Mô tả ngữ cảnh tối đa 2000 ký tự'
  }

  if (!data.aiRoleName?.trim()) {
    errors.aiRoleName = 'Tên nhân vật AI không được để trống'
  } else if (data.aiRoleName.trim().length > 100) {
    errors.aiRoleName = 'Tên nhân vật AI tối đa 100 ký tự'
  }

  if (!data.aiRoleAvatarUrl?.trim()) {
    errors.aiRoleAvatarUrl = 'URL ảnh đại diện AI không được để trống'
  } else if (data.aiRoleAvatarUrl.trim().length > 500) {
    errors.aiRoleAvatarUrl = 'URL ảnh đại diện tối đa 500 ký tự'
  }

  if (!data.aiSystemPrompt?.trim()) {
    errors.aiSystemPrompt = 'Prompt hệ thống AI không được để trống'
  } else if (data.aiSystemPrompt.trim().length > 8000) {
    errors.aiSystemPrompt = 'Prompt hệ thống tối đa 8000 ký tự'
  }

  if (!data.goalDescription?.trim()) {
    errors.goalDescription = 'Mô tả mục tiêu không được để trống'
  } else if (data.goalDescription.trim().length > 2000) {
    errors.goalDescription = 'Mô tả mục tiêu tối đa 2000 ký tự'
  }

  if (!data.cefrLevel) {
    errors.cefrLevel = 'Vui lòng chọn trình độ CEFR'
  }

  const cleanHints = (data.hints || []).map((h) => h.trim()).filter((h) => h.length > 0)
  if (cleanHints.length < 3 || cleanHints.length > 5) {
    errors.hints = 'Cần từ 3 đến 5 câu gợi ý đàm thoại (hiện có: ' + cleanHints.length + ' câu)'
  } else {
    // Check duplicates case-insensitive
    const lowerSet = new Set<string>()
    for (const h of cleanHints) {
      if (h.length > 250) {
        errors.hints = 'Mỗi câu gợi ý tối đa 250 ký tự'
        break
      }
      const lower = h.toLowerCase()
      if (lowerSet.has(lower)) {
        errors.hints = 'Các câu gợi ý không được trùng nhau'
        break
      }
      lowerSet.add(lower)
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  }
}

export const speakingService = {
  // Danh sách kịch bản luyện nói
  getScenarios: async (params: SpeakingScenarioFilterParams = {}): Promise<PageResponse<SpeakingScenario>> => {
    const query = new URLSearchParams()
    if (params.custom !== undefined) query.set('custom', String(params.custom))
    if (params.reviewStatus) query.set('reviewStatus', params.reviewStatus)
    if (params.id !== undefined) query.set('id', String(params.id))
    if (params.title && params.title.trim()) query.set('title', params.title.trim())
    if (params.topicId !== undefined && params.topicId !== '') query.set('topicId', String(params.topicId))
    if (params.isActive !== undefined && params.isActive !== '') query.set('isActive', String(params.isActive))
    if (params.cefrLevel) query.set('cefrLevel', params.cefrLevel)
    if (params.page !== undefined) query.set('page', String(params.page))
    if (params.size !== undefined) query.set('size', String(params.size))
    if (params.sort) query.set('sort', params.sort)

    const queryStr = query.toString()
    const res = await api<PageResponse<SpeakingScenario>>(`/speaking-scenarios${queryStr ? `?${queryStr}` : ''}`)

    if (res && res.content) {
      res.content = res.content.map((item) => ({
        ...item,
        hintPhrases: parseHintPhrases(item.hintPhrases || item.hintPhrasesJson),
      }))
    }
    return res
  },

  // Chi tiết kịch bản theo ID
  getScenarioById: async (id: number): Promise<SpeakingScenario> => {
    const res = await api<SpeakingScenario>(`/speaking-scenarios/${id}`)
    if (res) {
      res.hintPhrases = parseHintPhrases(res.hintPhrases || res.hintPhrasesJson)
    }
    return res
  },

  // Tạo kịch bản mới
  createScenario: async (payload: SpeakingScenarioRequest): Promise<SpeakingScenario> => {
    const res = await api<SpeakingScenario>('/speaking-scenarios', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
    if (res) {
      res.hintPhrases = parseHintPhrases(res.hintPhrases || res.hintPhrasesJson)
    }
    return res
  },

  // Cập nhật kịch bản
  updateScenario: async (id: number, payload: SpeakingScenarioRequest): Promise<SpeakingScenario> => {
    const res = await api<SpeakingScenario>(`/speaking-scenarios/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    })
    if (res) {
      res.hintPhrases = parseHintPhrases(res.hintPhrases || res.hintPhrasesJson)
    }
    return res
  },

  // Xóa kịch bản
  deleteScenario: async (id: number): Promise<void> => {
    await api<void>(`/speaking-scenarios/${id}`, {
      method: 'DELETE',
    })
  },

  approveScenario: async (id: number): Promise<SpeakingScenario> =>
    api<SpeakingScenario>(`/speaking-scenarios/${id}/approve`, { method: 'PATCH' }),

  rejectScenario: async (id: number, note: string): Promise<SpeakingScenario> =>
    api<SpeakingScenario>(`/speaking-scenarios/${id}/reject`, {
      method: 'PATCH',
      body: JSON.stringify({ note }),
    }),

  // Kích hoạt kịch bản
  activateScenario: async (id: number): Promise<void> => {
    await api<void>(`/speaking-scenarios/${id}/activate`, {
      method: 'PATCH',
    })
  },

  // Tạm ngưng kịch bản
  deactivateScenario: async (id: number): Promise<void> => {
    await api<void>(`/speaking-scenarios/${id}/deactivate`, {
      method: 'PATCH',
    })
  },

  // Bật/tắt trạng thái hoạt động
  toggleActive: async (id: number, nextState: boolean): Promise<void> => {
    if (nextState) {
      await speakingService.activateScenario(id)
    } else {
      await speakingService.deactivateScenario(id)
    }
  },

  // Danh sách báo cáo phiên luyện nói
  getReports: async (params: { page?: number; size?: number; sort?: string } = {}): Promise<PageResponse<SpeakingReportSummary>> => {
    const query = new URLSearchParams()
    if (params.page !== undefined) query.set('page', String(params.page))
    if (params.size !== undefined) query.set('size', String(params.size))
    query.set('sort', params.sort || 'endedAt,desc')

    const queryStr = query.toString()
    return api<PageResponse<SpeakingReportSummary>>(`/speaking-session/reports${queryStr ? `?${queryStr}` : ''}`)
  },

  // Chi tiết đánh giá phiên đàm thoại
  getReportDetail: async (sessionId: number): Promise<SessionEvaluationResponse> => {
    return api<SessionEvaluationResponse>(`/speaking-session/${sessionId}/report`)
  },

  // Tải file ghi âm lượt nói
  getTurnAudioBlob: async (sessionId: number, turnId: number): Promise<Blob> => {
    return apiBlob(`/speaking-session/${sessionId}/turns/${turnId}/audio`)
  },

  // Gợi ý kịch bản bằng AI
  suggestScenario: async (request: ScenarioSuggestRequest): Promise<ScenarioSuggestResponse> => {
    return api<ScenarioSuggestResponse>('/me/speaking-scenarios/suggest', {
      method: 'POST',
      body: JSON.stringify(request),
    })
  },
}
