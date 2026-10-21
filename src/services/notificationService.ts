import { api } from '../lib/api'
import type { AppNotification, PageResponse } from '../types'

/** Backend DTO: Jackson serialises the Lombok `boolean isRead` field as `read`. */
type NotificationDto = Omit<AppNotification, 'isRead'> & { read?: boolean; isRead?: boolean }

const normalize = (dto: NotificationDto): AppNotification => ({ ...dto, isRead: Boolean(dto.isRead ?? dto.read) })

/**
 * Fired after notifications are marked read anywhere (bell popover or notification centre), so the other one
 * updates at once instead of waiting for the next poll.
 */
export const NOTIFICATIONS_CHANGED = 'english-app:notifications-changed'
const announceChange = () => window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED))

export const notificationService = {
  list: async (page = 0, size = 20): Promise<PageResponse<AppNotification>> => {
    const result = await api<PageResponse<NotificationDto>>(`/notifications?page=${page}&size=${size}`)
    return { ...result, content: (result.content || []).map(normalize) }
  },
  unreadCount: () => api<number>('/notifications/unread-count'),
  markRead: async (id: number) => {
    const result = await api<string>(`/notifications/${id}/read`, { method: 'PATCH' })
    announceChange()
    return result
  },
  markAllRead: async () => {
    const result = await api<string>('/notifications/read-all', { method: 'PATCH' })
    announceChange()
    return result
  },
}
