import { api } from '../lib/api'
import type {
  Announcement,
  AnnouncementKind,
  AnnouncementPayload,
  AppNotification,
  AssignmentReminderResult,
  PageResponse,
  PendingStudent,
  ReminderAssignment,
} from '../types'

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

/** Announcements and assignment reminders: teachers for their courses, admins for everyone. */
export const announcementService = {
  /** Admins get everything that was sent; a teacher gets what they sent. */
  list: (params: { kind?: AnnouncementKind | ''; page?: number; size?: number } = {}) => {
    const query = new URLSearchParams({ page: String(params.page ?? 0), size: String(params.size ?? 20) })
    if (params.kind) query.set('kind', params.kind)
    return api<PageResponse<Announcement>>(`/notifications/announcements?${query}`)
  },

  send: (payload: AnnouncementPayload) =>
    api<Announcement>('/notifications/announcements', { method: 'POST', body: JSON.stringify(payload) }),

  courseAssignments: (courseId: number) =>
    api<ReminderAssignment[]>(`/notifications/announcements/courses/${courseId}/assignments`),

  pendingStudents: (assignmentId: number) =>
    api<PendingStudent[]>(`/notifications/announcements/assignments/${assignmentId}/pending-students`),

  /** studentIds empty = every student who has not submitted. */
  remind: (payload: { assignmentId: number; studentIds?: number[]; message?: string }) =>
    api<AssignmentReminderResult>('/notifications/announcements/assignment-reminders', { method: 'POST', body: JSON.stringify(payload) }),
}

/** The toast after a reminder: who was notified and who had just been reminded. */
export function reminderResultText(result: AssignmentReminderResult) {
  const parts: string[] = []
  if (result.remindedCount > 0) parts.push(`Đã nhắc ${result.remindedCount} học viên`)
  if (result.skippedCount > 0) parts.push(`${result.skippedCount} học viên vừa được nhắc trong giờ này nên bỏ qua`)
  return parts.join('. ') || 'Không có học viên nào cần nhắc.'
}
