import { api } from '../lib/api'
import type {
  ChatContact,
  ChatConversation,
  ChatMessage,
  ChatMessageWindow,
  ChatUnreadCount,
  PageResponse,
  RealtimeTicket,
} from '../types'

export const CHAT_UNREAD_CHANGED = 'english-app:chat-unread-changed'

export const chatService = {
  /** Lấy danh bạ người có thể chat (Học viên thấy GV các khóa học Pro Max; GV thấy HV Pro Max đang học). */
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
      replyToId?: number
    }
  ): Promise<ChatMessage> => {
    return api<ChatMessage>(`/chat/conversations/${conversationId}/messages`, {
      method: 'POST',
      body: JSON.stringify(req),
    })
  },

  getConversation: (conversationId: number): Promise<ChatConversation> => {
    return api<ChatConversation>(`/chat/conversations/${conversationId}`)
  },

  /** Deletes the chat for the current user only; other members keep the history. */
  clearConversation: (conversationId: number): Promise<void> => {
    return api<void>(`/chat/conversations/${conversationId}`, { method: 'DELETE' })
  },

  searchMessages: (conversationId: number, q: string, size = 30): Promise<ChatMessage[]> => {
    const params = new URLSearchParams({ q, size: String(size) })
    return api<ChatMessage[]>(`/chat/conversations/${conversationId}/messages/search?${params.toString()}`)
  },

  getMessagesAround: (conversationId: number, messageId: number, size = 20): Promise<ChatMessageWindow> => {
    const params = new URLSearchParams({ messageId: String(messageId), size: String(size) })
    return api<ChatMessageWindow>(`/chat/conversations/${conversationId}/messages/around?${params.toString()}`)
  },

  editMessage: (messageId: number, content: string): Promise<ChatMessage> => {
    return api<ChatMessage>(`/chat/messages/${messageId}`, {
      method: 'PATCH',
      body: JSON.stringify({ content }),
    })
  },

  recallMessage: (messageId: number): Promise<ChatMessage> => {
    return api<ChatMessage>(`/chat/messages/${messageId}`, { method: 'DELETE' })
  },

  createGroup: (name: string, memberIds: number[]): Promise<ChatConversation> => {
    return api<ChatConversation>('/chat/groups', {
      method: 'POST',
      body: JSON.stringify({ name, memberIds }),
    })
  },

  renameGroup: (conversationId: number, name: string): Promise<ChatConversation> => {
    return api<ChatConversation>(`/chat/groups/${conversationId}`, {
      method: 'PATCH',
      body: JSON.stringify({ name }),
    })
  },

  /** `avatarUrl` comes from `uploadService.image`; null removes the group's avatar. Group admins only. */
  updateGroupAvatar: (conversationId: number, avatarUrl: string | null): Promise<ChatConversation> => {
    return api<ChatConversation>(`/chat/groups/${conversationId}/avatar`, {
      method: 'PATCH',
      body: JSON.stringify({ avatarUrl }),
    })
  },

  addGroupMembers: (conversationId: number, memberIds: number[]): Promise<ChatConversation> => {
    return api<ChatConversation>(`/chat/groups/${conversationId}/members`, {
      method: 'POST',
      body: JSON.stringify({ memberIds }),
    })
  },

  removeGroupMember: (conversationId: number, memberId: number): Promise<void> => {
    return api<void>(`/chat/groups/${conversationId}/members/${memberId}`, { method: 'DELETE' })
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

