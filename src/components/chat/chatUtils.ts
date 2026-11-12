import type { ChatConversation, ChatMember, ChatMessage } from '../../types'

export function isGroupConversation(conv: ChatConversation | null | undefined): boolean {
  return conv?.type === 'GROUP'
}

export function conversationTitle(conv: ChatConversation | null | undefined): string {
  if (!conv) return ''
  return conv.name || conv.counterpartName || 'Cuộc trò chuyện'
}

export function conversationAvatar(conv: ChatConversation | null | undefined): string | null {
  if (!conv) return null
  return conv.avatarUrl || conv.counterpartAvatar || null
}

export function roleLabel(role?: string | null): string {
  if (role === 'TEACHER') return 'Giáo viên'
  if (role === 'ADMIN') return 'Quản trị viên'
  return 'Học viên'
}

export function isMineMessage(msg: ChatMessage, currentUserId: number | null): boolean {
  return currentUserId != null ? msg.senderId === currentUserId : !!msg.isMine
}

/** Optimistic messages carry a temporary id until the server confirms them. */
export function isConfirmed(msg: ChatMessage): boolean {
  return msg.status !== 'SENDING' && msg.status !== 'FAILED'
}

export function otherMembers(conv: ChatConversation | null | undefined, currentUserId: number | null): ChatMember[] {
  return (conv?.members ?? []).filter(m => m.userId !== currentUserId)
}

export function formatFileSize(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function messageSnippet(msg: Pick<ChatMessage, 'content' | 'attachmentType' | 'attachmentName' | 'deleted'>): string {
  if (msg.deleted) return 'Tin nhắn đã bị thu hồi'
  if (msg.content && msg.content.trim()) return msg.content
  switch (msg.attachmentType) {
    case 'IMAGE':
      return '[Hình ảnh]'
    case 'VIDEO':
      return '[Video]'
    case 'AUDIO':
      return '[Tệp âm thanh]'
    case 'FILE':
      return msg.attachmentName ? `[Tệp] ${msg.attachmentName}` : '[Tệp đính kèm]'
    default:
      return ''
  }
}

export function formatDateTime(dateStr: string): string {
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return ''
  return d.toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' })
}

const WEEKDAYS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']
const pad = (n: number) => String(n).padStart(2, '0')

/** Messenger-style stamp: "09:45" today, "09:45 T3" within a week, "09:45 12/11" this year, else with the year. */
export function formatTimeStamp(dateStr: string): string {
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return ''
  const now = new Date()
  const time = `${pad(d.getHours())}:${pad(d.getMinutes())}`
  const startOfDay = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime()
  const days = Math.round((startOfDay(now) - startOfDay(d)) / 86_400_000)
  if (days === 0) return time
  if (days > 0 && days < 7) return `${time} ${WEEKDAYS[d.getDay()]}`
  const date = `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`
  return d.getFullYear() === now.getFullYear() ? `${time} ${date}` : `${time} ${date}/${d.getFullYear()}`
}

export function newestConfirmedId(list: ChatMessage[]): number {
  for (let i = list.length - 1; i >= 0; i--) {
    if (isConfirmed(list[i])) return list[i].id
  }
  return 0
}

export function oldestConfirmedId(list: ChatMessage[]): number | null {
  return list.find(isConfirmed)?.id ?? null
}

export function previewFor(msg: ChatMessage, conv: ChatConversation | undefined, currentUserId: number | null): string {
  if (msg.kind === 'SYSTEM') return msg.content
  if (msg.deleted) return 'Tin nhắn đã bị thu hồi'
  const text = messageSnippet(msg)
  if (msg.senderId === currentUserId) return `Bạn: ${text}`
  if (isGroupConversation(conv)) return `${msg.senderName}: ${text}`
  return text
}

/**
 * Adds server messages to the list. The same message can arrive from the send response, the WebSocket and the
 * polling fallback, so known ids are skipped and an optimistic copy is swapped for the confirmed one.
 */
export function mergeIncoming(prev: ChatMessage[], incoming: ChatMessage[]): ChatMessage[] {
  let next = prev
  for (const msg of incoming) {
    if (next.some(m => m.id === msg.id && isConfirmed(m))) continue
    const optimisticIndex = next.findIndex(m => m.clientMessageId && m.clientMessageId === msg.clientMessageId)
    next =
      optimisticIndex >= 0
        ? next.map((m, i) => (i === optimisticIndex ? { ...msg, status: 'SENT' as const } : m))
        : [...next, msg]
  }
  return next
}
