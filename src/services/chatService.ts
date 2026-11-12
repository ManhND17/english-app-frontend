import { api } from '../lib/api'
import type {
  ChatContact,
  ChatConversation,
  ChatMessage,
  ChatUnreadCount,
  PageResponse,
  RealtimeTicket,
} from '../types'

export const CHAT_UNREAD_CHANGED = 'english-app:chat-unread-changed'

export const chatService = {
  /** Lấy danh bạ người có thể chat (Học viên thấy GV các lớp Pro Max; GV thấy HV Pro Max đang học). */
  getContacts: (): Promise<ChatContact[]> => {
    return api<ChatContact[]>('/chat/contacts')
  },

  /** Mở hoặc tạo mới cuộc trò chuyện với đối phương (idempotent). */
  startConversation: (counterpartId: number): Promise<ChatConversation> => {
    return api<ChatConversation>('/chat/conversations', {
      method: 'POST',
      body: JSON.stringify({ counterpartId }),
    })
  },

  /** Danh sách cuộc trò chuyện của người dùng hiện tại, sắp xếp theo tin nhắn mới nhất giảm dần. */
  getConversations: (page = 0, size = 20): Promise<PageResponse<ChatConversation>> => {
    const params = new URLSearchParams({ page: String(page), size: String(size) })
    return api<PageResponse<ChatConversation>>(`/chat/conversations?${params.toString()}`)
  },

  /** Lấy lịch sử tin nhắn trong cuộc trò chuyện (hỗ trợ cursor pagination qua before hoặc after). */
  getMessages: (
    conversationId: number,
    options?: { before?: number; after?: number; size?: number }
  ): Promise<ChatMessage[]> => {
    const params = new URLSearchParams()
    if (options?.before) params.set('before', String(options.before))
    if (options?.after) params.set('after', String(options.after))
    if (options?.size) params.set('size', String(options.size))
    const q = params.toString() ? `?${params.toString()}` : ''
    return api<ChatMessage[]>(`/chat/conversations/${conversationId}/messages${q}`)
  },

  /** Gửi tin nhắn mới vào cuộc trò chuyện. */
  sendMessage: (
    conversationId: number,
    req: {
      clientMessageId: string
      content?: string
      attachmentUrl?: string
      attachmentName?: string
      attachmentType?: string
      attachmentSize?: number
    }
  ): Promise<ChatMessage> => {
    return api<ChatMessage>(`/chat/conversations/${conversationId}/messages`, {
      method: 'POST',
      body: JSON.stringify(req),
    })
  },

  /** Đánh dấu đã đọc tới tin nhắn chỉ định. */
  markRead: (conversationId: number, lastReadMessageId: number): Promise<void> => {
    return api<void>(`/chat/conversations/${conversationId}/read`, {
      method: 'POST',
      body: JSON.stringify({ lastReadMessageId }),
    }).then(() => {
      window.dispatchEvent(new Event(CHAT_UNREAD_CHANGED))
    })
  },

  /** Lấy tổng số tin nhắn chưa đọc của người dùng hiện tại (hiển thị badge). */
  getTotalUnreadCount: (): Promise<ChatUnreadCount> => {
    return api<ChatUnreadCount>('/chat/unread-count')
  },

  /** Lấy vé một lần (TTL 30s) để kết nối WebSocket an toàn. */
  getRealtimeTicket: (): Promise<RealtimeTicket> => {
    return api<RealtimeTicket>('/realtime/ticket', { method: 'POST' })
  },
}

