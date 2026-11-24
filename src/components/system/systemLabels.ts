import type { AdminAuditAction, AdminAuditTarget, HealthStatus, SystemQueue } from '../../types'

export const QUEUE_LABEL: Record<SystemQueue, { label: string; hint: string }> = {
  LEARNING_EVENTS: { label: 'Sự kiện học tập', hint: 'Cập nhật thời gian học, XP và lộ trình sau mỗi hoạt động' },
  ROADMAP_GENERATION: { label: 'Sinh lộ trình học', hint: 'AI tạo lộ trình sau bài kiểm tra đầu vào' },
  NOTIFICATION_OUTBOX: { label: 'Gửi thông báo', hint: 'Thông báo trong app và thông báo đẩy' },
  ACCOUNT_DELETION: { label: 'Xóa tài khoản', hint: 'Yêu cầu xóa tài khoản của người dùng' },
  SPEAKING_JOBS: { label: 'Chấm luyện nói AI', hint: 'Phiên âm và chấm điểm phiên luyện nói' },
  PRONUNCIATION_XP_RETRY: { label: 'Cộng XP phát âm', hint: 'Lượt cộng XP lỗi đang chờ thử lại' },
}

export const HEALTH_LABEL: Record<HealthStatus, string> = {
  OK: 'Ổn định',
  WARNING: 'Có lỗi tồn đọng',
  CRITICAL: 'Đang bị kẹt',
}

export const TARGET_LABEL: Record<AdminAuditTarget, string> = {
  USER: 'Người dùng',
  SUBSCRIPTION: 'Gói cước',
  COURSE: 'Khóa học',
  ENROLLMENT_REQUEST: 'Yêu cầu vào khóa học',
}

export const ACTION_LABEL: Record<AdminAuditAction, string> = {
  USER_CREATED: 'Tạo tài khoản',
  USER_UPDATED: 'Sửa tài khoản',
  USER_ACTIVATED: 'Mở khóa tài khoản',
  USER_DEACTIVATED: 'Khóa tài khoản',
  USER_PASSWORD_RESET: 'Đặt lại mật khẩu',
  USER_DELETED: 'Xóa vĩnh viễn tài khoản',
  SUBSCRIPTION_GRANTED: 'Cấp gói',
  SUBSCRIPTION_CANCELLED: 'Kết thúc gói',
  COURSE_CREATED: 'Tạo khóa học',
  COURSE_UPDATED: 'Sửa khóa học',
  COURSE_STATUS_CHANGED: 'Đổi trạng thái khóa học',
  COURSE_ACTIVATED: 'Bật khóa học',
  COURSE_DEACTIVATED: 'Tắt khóa học',
  COURSE_DELETED: 'Xóa khóa học',
  ENROLLMENT_APPROVED: 'Duyệt vào khóa học',
  ENROLLMENT_REJECTED: 'Từ chối vào khóa học',
}

export const ACTIONS_BY_TARGET: Record<AdminAuditTarget, AdminAuditAction[]> = {
  USER: ['USER_CREATED', 'USER_UPDATED', 'USER_ACTIVATED', 'USER_DEACTIVATED', 'USER_PASSWORD_RESET', 'USER_DELETED'],
  SUBSCRIPTION: ['SUBSCRIPTION_GRANTED', 'SUBSCRIPTION_CANCELLED'],
  COURSE: ['COURSE_CREATED', 'COURSE_UPDATED', 'COURSE_STATUS_CHANGED', 'COURSE_ACTIVATED', 'COURSE_DEACTIVATED', 'COURSE_DELETED'],
  ENROLLMENT_REQUEST: ['ENROLLMENT_APPROVED', 'ENROLLMENT_REJECTED'],
}

export function formatWait(minutes: number | null) {
  if (minutes === null) return '—'
  if (minutes < 60) return `${minutes} phút`
  if (minutes < 60 * 24) return `${Math.floor(minutes / 60)} giờ`
  return `${Math.floor(minutes / (60 * 24))} ngày`
}
