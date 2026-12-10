import type { AdminAuditAction, AdminAuditLog, AdminAuditTarget } from '../../types'

export type AuditActionTone = 'positive' | 'negative' | 'info' | 'warning'
export type AuditDatePreset = 'all' | 'today' | '7d' | '30d' | 'custom'
export type AuditTargetColor = 'info' | 'violet' | 'brand' | 'ok' | 'amber' | 'slate'

export const TARGET_ORDER: AdminAuditTarget[] = [
  'AUTH',
  'USER',
  'SUBSCRIPTION',
  'SUBSCRIPTION_PLAN',
  'COURSE',
  'ENROLLMENT_REQUEST',
  'TOPIC',
  'VOCABULARY',
  'VOCABULARY_IMPORT',
  'QUESTION',
  'SKILL_EXERCISE',
  'IPA',
  'SPEAKING_SCENARIO',
  'ANNOUNCEMENT',
  'LEADERBOARD',
]

export const TARGET_LABEL: Record<AdminAuditTarget, string> = {
  AUTH: 'Đăng nhập',
  USER: 'Người dùng',
  SUBSCRIPTION: 'Gói cước',
  SUBSCRIPTION_PLAN: 'Gói dịch vụ',
  COURSE: 'Khóa học',
  ENROLLMENT_REQUEST: 'Yêu cầu vào khóa học',
  VOCABULARY: 'Từ vựng',
  VOCABULARY_IMPORT: 'Nhập từ vựng',
  TOPIC: 'Chủ đề từ vựng',
  QUESTION: 'Ngân hàng câu hỏi',
  SKILL_EXERCISE: 'Bài luyện kỹ năng',
  IPA: 'Phát âm IPA',
  SPEAKING_SCENARIO: 'Kịch bản luyện nói',
  ANNOUNCEMENT: 'Thông báo',
  LEADERBOARD: 'Bảng xếp hạng',
}

export const TARGET_SHORT_LABEL: Record<AdminAuditTarget, string> = {
  AUTH: 'Đăng nhập',
  USER: 'Người dùng',
  SUBSCRIPTION: 'Gói cước',
  SUBSCRIPTION_PLAN: 'Gói dịch vụ',
  COURSE: 'Khóa học',
  ENROLLMENT_REQUEST: 'Yêu cầu vào khóa',
  VOCABULARY: 'Từ vựng',
  VOCABULARY_IMPORT: 'Nhập từ',
  TOPIC: 'Chủ đề',
  QUESTION: 'Câu hỏi',
  SKILL_EXERCISE: 'Bài kỹ năng',
  IPA: 'IPA',
  SPEAKING_SCENARIO: 'Luyện nói AI',
  ANNOUNCEMENT: 'Thông báo',
  LEADERBOARD: 'Bảng xếp hạng',
}

export const TARGET_COLOR: Record<AdminAuditTarget, AuditTargetColor> = {
  AUTH: 'slate',
  USER: 'info',
  SUBSCRIPTION: 'violet',
  SUBSCRIPTION_PLAN: 'violet',
  COURSE: 'brand',
  ENROLLMENT_REQUEST: 'ok',
  VOCABULARY: 'amber',
  VOCABULARY_IMPORT: 'amber',
  TOPIC: 'amber',
  QUESTION: 'info',
  SKILL_EXERCISE: 'ok',
  IPA: 'violet',
  SPEAKING_SCENARIO: 'brand',
  ANNOUNCEMENT: 'amber',
  LEADERBOARD: 'info',
}

export const ACTION_LABEL: Record<AdminAuditAction, string> = {
  ADMIN_LOGIN: 'Admin đăng nhập',
  TEACHER_LOGIN: 'Giáo viên đăng nhập',
  USER_CREATED: 'Tạo tài khoản',
  USER_UPDATED: 'Sửa tài khoản',
  USER_ACTIVATED: 'Mở khóa tài khoản',
  USER_DEACTIVATED: 'Khóa tài khoản',
  USER_PASSWORD_RESET: 'Đặt lại mật khẩu',
  USER_DELETED: 'Xóa vĩnh viễn tài khoản',
  SUBSCRIPTION_GRANTED: 'Cấp gói',
  SUBSCRIPTION_CANCELLED: 'Kết thúc gói',
  PLAN_CREATED: 'Tạo gói dịch vụ',
  PLAN_UPDATED: 'Sửa gói dịch vụ',
  PLAN_DELETED: 'Xóa gói dịch vụ',
  COURSE_CREATED: 'Tạo khóa học',
  COURSE_UPDATED: 'Sửa khóa học',
  COURSE_STATUS_CHANGED: 'Đổi trạng thái khóa học',
  COURSE_ACTIVATED: 'Bật khóa học',
  COURSE_DEACTIVATED: 'Tắt khóa học',
  COURSE_DELETED: 'Xóa khóa học',
  ENROLLMENT_APPROVED: 'Duyệt vào khóa học',
  ENROLLMENT_REJECTED: 'Từ chối vào khóa học',
  VOCABULARY_CREATED: 'Thêm từ vựng',
  VOCABULARY_UPDATED: 'Sửa từ vựng',
  VOCABULARY_DELETED: 'Xóa từ vựng',
  VOCABULARY_APPROVED: 'Duyệt từ vựng',
  VOCABULARY_REJECTED: 'Từ chối từ vựng',
  VOCABULARY_BULK_REVIEWED: 'Duyệt hàng loạt từ vựng',
  VOCABULARY_IMPORT_STARTED: 'Nhập từ vựng',
  VOCABULARY_IMPORT_RETRIED: 'Chạy lại đợt nhập',
  TOPIC_CREATED: 'Tạo chủ đề',
  TOPIC_UPDATED: 'Sửa chủ đề',
  TOPIC_DELETED: 'Xóa chủ đề',
  QUESTION_CREATED: 'Tạo câu hỏi',
  QUESTION_UPDATED: 'Sửa câu hỏi',
  QUESTION_STATUS_CHANGED: 'Đổi trạng thái câu hỏi',
  QUESTION_DELETED: 'Xóa câu hỏi',
  SKILL_EXERCISE_CREATED: 'Tạo bài luyện kỹ năng',
  SKILL_EXERCISE_UPDATED: 'Sửa bài luyện kỹ năng',
  SKILL_EXERCISE_PUBLISHED: 'Xuất bản bài kỹ năng',
  SKILL_EXERCISE_ARCHIVED: 'Lưu trữ bài kỹ năng',
  SKILL_EXERCISE_DELETED: 'Xóa bài luyện kỹ năng',
  IPA_PHONEME_UPDATED: 'Cập nhật âm IPA',
  IPA_EXAMPLE_CREATED: 'Thêm ví dụ IPA',
  IPA_EXAMPLE_UPDATED: 'Sửa ví dụ IPA',
  IPA_EXAMPLE_DELETED: 'Xóa ví dụ IPA',
  IPA_MINIMAL_PAIR_CREATED: 'Thêm cặp âm tối thiểu',
  IPA_MINIMAL_PAIR_UPDATED: 'Sửa cặp âm tối thiểu',
  IPA_MINIMAL_PAIR_DELETED: 'Xóa cặp âm tối thiểu',
  IPA_RULE_CREATED: 'Thêm quy tắc IPA',
  IPA_RULE_UPDATED: 'Sửa quy tắc IPA',
  IPA_RULE_DELETED: 'Xóa quy tắc IPA',
  SPEAKING_SCENARIO_CREATED: 'Tạo kịch bản luyện nói',
  SPEAKING_SCENARIO_UPDATED: 'Sửa kịch bản luyện nói',
  SPEAKING_SCENARIO_DELETED: 'Xóa kịch bản luyện nói',
  ANNOUNCEMENT_SENT: 'Gửi thông báo',
  LEADERBOARD_EXCLUDED: 'Loại học viên khỏi BXH',
  LEADERBOARD_INCLUDED: 'Đưa học viên trở lại BXH',
}

export const ACTIONS_BY_TARGET: Record<AdminAuditTarget, AdminAuditAction[]> = {
  AUTH: ['ADMIN_LOGIN', 'TEACHER_LOGIN'],
  USER: ['USER_CREATED', 'USER_UPDATED', 'USER_ACTIVATED', 'USER_DEACTIVATED', 'USER_PASSWORD_RESET', 'USER_DELETED'],
  SUBSCRIPTION: ['SUBSCRIPTION_GRANTED', 'SUBSCRIPTION_CANCELLED'],
  SUBSCRIPTION_PLAN: ['PLAN_CREATED', 'PLAN_UPDATED', 'PLAN_DELETED'],
  COURSE: ['COURSE_CREATED', 'COURSE_UPDATED', 'COURSE_STATUS_CHANGED', 'COURSE_ACTIVATED', 'COURSE_DEACTIVATED', 'COURSE_DELETED'],
  ENROLLMENT_REQUEST: ['ENROLLMENT_APPROVED', 'ENROLLMENT_REJECTED'],
  VOCABULARY: ['VOCABULARY_CREATED', 'VOCABULARY_UPDATED', 'VOCABULARY_DELETED', 'VOCABULARY_APPROVED', 'VOCABULARY_REJECTED', 'VOCABULARY_BULK_REVIEWED'],
  VOCABULARY_IMPORT: ['VOCABULARY_IMPORT_STARTED', 'VOCABULARY_IMPORT_RETRIED'],
  TOPIC: ['TOPIC_CREATED', 'TOPIC_UPDATED', 'TOPIC_DELETED'],
  QUESTION: ['QUESTION_CREATED', 'QUESTION_UPDATED', 'QUESTION_STATUS_CHANGED', 'QUESTION_DELETED'],
  SKILL_EXERCISE: [
    'SKILL_EXERCISE_CREATED',
    'SKILL_EXERCISE_UPDATED',
    'SKILL_EXERCISE_PUBLISHED',
    'SKILL_EXERCISE_ARCHIVED',
    'SKILL_EXERCISE_DELETED',
  ],
  IPA: [
    'IPA_PHONEME_UPDATED',
    'IPA_EXAMPLE_CREATED',
    'IPA_EXAMPLE_UPDATED',
    'IPA_EXAMPLE_DELETED',
    'IPA_MINIMAL_PAIR_CREATED',
    'IPA_MINIMAL_PAIR_UPDATED',
    'IPA_MINIMAL_PAIR_DELETED',
    'IPA_RULE_CREATED',
    'IPA_RULE_UPDATED',
    'IPA_RULE_DELETED',
  ],
  SPEAKING_SCENARIO: ['SPEAKING_SCENARIO_CREATED', 'SPEAKING_SCENARIO_UPDATED', 'SPEAKING_SCENARIO_DELETED'],
  ANNOUNCEMENT: ['ANNOUNCEMENT_SENT'],
  LEADERBOARD: ['LEADERBOARD_EXCLUDED', 'LEADERBOARD_INCLUDED'],
}

export const ACTION_TONE: Record<AdminAuditAction, AuditActionTone> = {
  ADMIN_LOGIN: 'info',
  TEACHER_LOGIN: 'info',
  USER_CREATED: 'positive',
  USER_UPDATED: 'info',
  USER_ACTIVATED: 'positive',
  USER_DEACTIVATED: 'negative',
  USER_PASSWORD_RESET: 'warning',
  USER_DELETED: 'negative',
  SUBSCRIPTION_GRANTED: 'positive',
  SUBSCRIPTION_CANCELLED: 'negative',
  PLAN_CREATED: 'positive',
  PLAN_UPDATED: 'info',
  PLAN_DELETED: 'negative',
  COURSE_CREATED: 'positive',
  COURSE_UPDATED: 'info',
  COURSE_STATUS_CHANGED: 'warning',
  COURSE_ACTIVATED: 'positive',
  COURSE_DEACTIVATED: 'warning',
  COURSE_DELETED: 'negative',
  ENROLLMENT_APPROVED: 'positive',
  ENROLLMENT_REJECTED: 'negative',
  VOCABULARY_CREATED: 'positive',
  VOCABULARY_UPDATED: 'info',
  VOCABULARY_DELETED: 'negative',
  VOCABULARY_APPROVED: 'positive',
  VOCABULARY_REJECTED: 'negative',
  VOCABULARY_BULK_REVIEWED: 'positive',
  VOCABULARY_IMPORT_STARTED: 'info',
  VOCABULARY_IMPORT_RETRIED: 'warning',
  TOPIC_CREATED: 'positive',
  TOPIC_UPDATED: 'info',
  TOPIC_DELETED: 'negative',
  QUESTION_CREATED: 'positive',
  QUESTION_UPDATED: 'info',
  QUESTION_STATUS_CHANGED: 'warning',
  QUESTION_DELETED: 'negative',
  SKILL_EXERCISE_CREATED: 'positive',
  SKILL_EXERCISE_UPDATED: 'info',
  SKILL_EXERCISE_PUBLISHED: 'positive',
  SKILL_EXERCISE_ARCHIVED: 'warning',
  SKILL_EXERCISE_DELETED: 'negative',
  IPA_PHONEME_UPDATED: 'info',
  IPA_EXAMPLE_CREATED: 'positive',
  IPA_EXAMPLE_UPDATED: 'info',
  IPA_EXAMPLE_DELETED: 'negative',
  IPA_MINIMAL_PAIR_CREATED: 'positive',
  IPA_MINIMAL_PAIR_UPDATED: 'info',
  IPA_MINIMAL_PAIR_DELETED: 'negative',
  IPA_RULE_CREATED: 'positive',
  IPA_RULE_UPDATED: 'info',
  IPA_RULE_DELETED: 'negative',
  SPEAKING_SCENARIO_CREATED: 'positive',
  SPEAKING_SCENARIO_UPDATED: 'info',
  SPEAKING_SCENARIO_DELETED: 'negative',
  ANNOUNCEMENT_SENT: 'positive',
  LEADERBOARD_EXCLUDED: 'negative',
  LEADERBOARD_INCLUDED: 'positive',
}

export const DATE_PRESET_OPTIONS: Array<{ key: Exclude<AuditDatePreset, 'custom'>; label: string }> = [
  { key: 'all', label: 'Tất cả' },
  { key: 'today', label: 'Hôm nay' },
  { key: '7d', label: '7 ngày' },
  { key: '30d', label: '30 ngày' },
]

const pad2 = (value: number) => String(value).padStart(2, '0')

export function toLocalDateIso(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}

export function dateRangeForPreset(preset: Exclude<AuditDatePreset, 'custom'>): { from: string; to: string } {
  if (preset === 'all') return { from: '', to: '' }
  const today = new Date()
  const to = toLocalDateIso(today)
  if (preset === 'today') return { from: to, to }
  const offset = preset === '7d' ? 6 : 29
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset)
  return { from: toLocalDateIso(start), to }
}

export function detectDatePreset(from: string, to: string): AuditDatePreset {
  if (!from && !to) return 'all'
  for (const option of DATE_PRESET_OPTIONS) {
    if (option.key === 'all') continue
    const range = dateRangeForPreset(option.key)
    if (range.from === from && range.to === to) return option.key
  }
  return 'custom'
}

function isDeletedAction(action: AdminAuditAction): boolean {
  return action.endsWith('_DELETED')
}

export function getTargetRoute(log: AdminAuditLog): string | null {
  if (log.targetType === 'AUTH') return null
  if (isDeletedAction(log.action)) return null
  if (log.targetType === 'COURSE') return log.targetId !== null ? `/courses/${log.targetId}` : '/courses'
  if (log.targetType === 'USER') return log.targetLabel ? '/users' : null
  if (log.targetType === 'SUBSCRIPTION' || log.targetType === 'SUBSCRIPTION_PLAN') return '/subscriptions'
  if (log.targetType === 'ENROLLMENT_REQUEST') return '/enrollment-requests'
  if (log.targetType === 'VOCABULARY') return '/vocabularies'
  if (log.targetType === 'VOCABULARY_IMPORT') return '/vocabularies?tab=imports'
  if (log.targetType === 'TOPIC') return '/topics'
  if (log.targetType === 'QUESTION') return '/questions'
  if (log.targetType === 'SKILL_EXERCISE') return '/skill-exercises'
  if (log.targetType === 'IPA') return '/ipa'
  if (log.targetType === 'SPEAKING_SCENARIO') return '/speaking'
  if (log.targetType === 'ANNOUNCEMENT') return '/announcements'
  if (log.targetType === 'LEADERBOARD') return '/leaderboard'
  return null
}

export function formatTargetDisplay(log: AdminAuditLog): { label: string; idText: string | null; deleted: boolean } {
  const idText = log.targetId !== null ? `#${log.targetId}` : null
  const deleted = isDeletedAction(log.action) || (log.targetType === 'USER' && !log.targetLabel)
  if (log.targetType === 'USER' && !log.targetLabel) {
    return { label: 'Tài khoản', idText, deleted: true }
  }
  return {
    label: log.targetLabel ?? TARGET_LABEL[log.targetType],
    idText,
    deleted,
  }
}

export function actorDisplayName(log: AdminAuditLog): string {
  if (log.actorName) return log.actorName
  return log.actorId === null ? 'Hệ thống' : `Tài khoản #${log.actorId}`
}

export function actorInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'AD'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export function splitTimestamp(iso: string): { time: string; date: string } {
  const parsed = new Date(iso)
  const time = new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit' }).format(parsed)
  const date = new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(parsed)
  return { time, date }
}
