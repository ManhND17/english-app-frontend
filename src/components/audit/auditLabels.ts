import type { AdminAuditAction, AdminAuditTarget } from '../../types'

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
