import { api } from '../lib/api'
import type {
  PageResponse,
  TutorConfig,
  TutorConversation,
  TutorDocument,
  TutorMessage,
  TutorSendMessageRequest,
  TutorSendMessageResponse,
  TutorUsage,
} from '../types'

export const tutorService = {
  config: () => api<TutorConfig>('/tutor/config'),
  createConversation: (materialId?: number) =>
    api<TutorConversation>('/tutor/conversations', {
      method: 'POST',
      body: JSON.stringify(materialId ? { materialId } : {}),
    }),
  listConversations: (page = 0, size = 30) => {
    const params = new URLSearchParams({ page: String(page), size: String(size) })
    return api<PageResponse<TutorConversation>>(`/tutor/conversations?${params.toString()}`)
  },
  getConversation: (conversationId: number) => api<TutorConversation>(`/tutor/conversations/${conversationId}`),
  listMessages: (conversationId: number, beforeId?: number, size = 30) => {
    const params = new URLSearchParams({ size: String(size) })
    if (beforeId) params.set('beforeId', String(beforeId))
    return api<TutorMessage[]>(`/tutor/conversations/${conversationId}/messages?${params.toString()}`)
  },
  sendMessage: (conversationId: number, body: TutorSendMessageRequest) =>
    api<TutorSendMessageResponse>(`/tutor/conversations/${conversationId}/messages`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  getMessage: (messageId: number) => api<TutorMessage>(`/tutor/messages/${messageId}`),
  cancelMessage: (messageId: number) => api<void>(`/tutor/messages/${messageId}/cancel`, { method: 'POST' }),
  deleteConversation: (conversationId: number) =>
    api<void>(`/tutor/conversations/${conversationId}`, { method: 'DELETE' }),
  uploadAttachment: (conversationId: number, file: File) => {
    const data = new FormData()
    data.append('file', file)
    return api<TutorDocument>(`/tutor/conversations/${conversationId}/attachments`, { method: 'POST', body: data })
  },
  usage: (from?: string, to?: string) => {
    const params = new URLSearchParams()
    if (from) params.set('from', from)
    if (to) params.set('to', to)
    return api<TutorUsage>(`/admin/tutor/usage?${params.toString()}`)
  },
}
