import type { AppNotification, NotificationType } from '../../types'

export type NotificationTone = 'brand' | 'ok' | 'warning' | 'info' | 'violet' | 'gray'

/** Label + badge tone per backend NotificationType. */
const NOTIFICATION_META: Record<NotificationType, { label: string; tone: NotificationTone }> = {
  ASSIGNMENT: { label: 'Bài tập', tone: 'brand' },
  ASSIGNMENT_DUE: { label: 'Sắp hết hạn', tone: 'warning' },
  GRADE: { label: 'Điểm số', tone: 'ok' },
  TEACHER_COMMENT: { label: 'Nhận xét', tone: 'violet' },
  NEW_MATERIAL: { label: 'Tài liệu mới', tone: 'info' },
  STREAK_REMINDER: { label: 'Nhắc học', tone: 'warning' },
  SYSTEM: { label: 'Hệ thống', tone: 'gray' },
  ANNOUNCEMENT: { label: 'Thông báo chung', tone: 'info' },
}

const FALLBACK_META = { label: 'Thông báo', tone: 'gray' as NotificationTone }

export function notificationMeta(notification: AppNotification) {
  return (notification.type && NOTIFICATION_META[notification.type]) || FALLBACK_META
}

/**
 * Where clicking a notification leads in the teacher/admin web. The backend's target names a route, not a page,
 * so the web maps the routes it has a page for; a route it does not know (meant for mobile) points nowhere.
 * Older notifications without a target: teachers' ASSIGNMENT ones (new submissions) open the grading page.
 * `null` = the notification points nowhere and should not look clickable.
 */
export function notificationTarget(notification: AppNotification): string | null {
  const target = notification.target
  if (target?.route === 'SUBMISSION') {
    const courseId = target.courseId != null ? String(target.courseId) : ''
    const query = new URLSearchParams()
    for (const key of ['assignmentId', 'submissionId']) {
      if (target[key] != null) query.set(key, String(target[key]))
    }
    const q = query.toString() ? `?${query.toString()}` : ''
    return courseId ? `/courses/${courseId}/grading${q}` : '/my_courses'
  }
  if (target?.route === 'ENROLLMENT_REQUESTS') {
    return target.courseId != null ? `/enrollment-requests?courseId=${target.courseId}` : '/enrollment-requests'
  }
  if (target?.route === 'COURSE_SUGGESTIONS') {
    return target.studentId != null
      ? `/enrollment-requests?tab=suggestions&studentId=${target.studentId}`
      : '/enrollment-requests?tab=suggestions'
  }
  if (target?.route === 'COURSE') {
    return target.courseId != null ? `/courses/${target.courseId}` : '/my_courses'
  }
  // A teacher's draft published by an admin.
  if (target?.route === 'SKILL_EXERCISE_MANAGEMENT') return '/skill-exercises'
  if (target) return null
  if (notification.type === 'ASSIGNMENT') return '/my_courses'
  return null
}

/** Backend sends LocalDateTime without zone (server time = Asia/Ho_Chi_Minh), read as local time. */
export function notificationTime(value: string): string {
  const at = new Date(value)
  if (!value || Number.isNaN(at.getTime())) return value
  const minutes = Math.round((Date.now() - at.getTime()) / 60_000)
  if (minutes < 1) return 'Vừa xong'
  if (minutes < 60) return `${minutes} phút trước`
  if (minutes < 60 * 24) return `${Math.floor(minutes / 60)} giờ trước`
  if (minutes < 60 * 24 * 7) return `${Math.floor(minutes / (60 * 24))} ngày trước`
  return at.toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

/** Day group for the notification centre: "Hôm nay", "Hôm qua", otherwise the date. */
export function notificationDay(value: string): { key: string; label: string } {
  const at = new Date(value)
  if (!value || Number.isNaN(at.getTime())) return { key: 'unknown', label: 'Không rõ thời điểm' }
  const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
  const diffDays = Math.round((startOfDay(new Date()) - startOfDay(at)) / 86_400_000)
  const key = new Date(startOfDay(at)).toISOString().slice(0, 10)
  if (diffDays === 0) return { key, label: 'Hôm nay' }
  if (diffDays === 1) return { key, label: 'Hôm qua' }
  return { key, label: at.toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' }) }
}
