import { api } from '../lib/api'
import type { AppNotification, PageResponse } from '../types'

/** Backend DTO: Jackson serialises the Lombok `boolean isRead` field as `read`. */
type NotificationDto = Omit<AppNotification, 'isRead'> & { read?: boolean; isRead?: boolean }

const normalize = (dto: NotificationDto): AppNotification => ({ ...dto, isRead: Boolean(dto.isRead ?? dto.read) })

export const notificationService = {
  list: async (page = 0, size = 20): Promise<PageResponse<AppNotification>> => {
    const result = await api<PageResponse<NotificationDto>>(`/notifications?page=${page}&size=${size}`)
    return { ...result, content: (result.content || []).map(normalize) }
  },
  unreadCount: () => api<number>('/notifications/unread-count'),
  markRead: (id: number) => api<string>(`/notifications/${id}/read`, { method: 'PATCH' }),
  markAllRead: () => api<string>('/notifications/read-all', { method: 'PATCH' }),
}
