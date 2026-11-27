import type { CourseStatus, CefrLevel, Course, PlanName, SubscriptionPlan } from '../../types'
import { formatNumber } from '../../utils/format'

const DAY_MS = 24 * 60 * 60 * 1000

export const CEFR_LEVELS: Array<{ value: CefrLevel; label: string }> = [
  { value: 'A1', label: 'Mới bắt đầu' },
  { value: 'A2', label: 'Sơ cấp' },
  { value: 'B1', label: 'Trung cấp' },
  { value: 'B2', label: 'Trung cao cấp' },
  { value: 'C1', label: 'Cao cấp' },
  { value: 'C2', label: 'Thành thạo' },
]

/**
 * Course types (benefits follow the course type): Basic accounts cannot join any course. A Premium course takes
 * Premium and Pro Max learners; a Pro Max course only Pro Max learners and adds chat, periodic reviews and live lessons.
 */
export const COURSE_PLANS: Array<{ value: PlanName; label: string; hint: string }> = [
  { value: 'PREMIUM', label: 'Khóa học Premium', hint: 'Học viên Premium và Pro Max · lộ trình, tự chấm, bảng xếp hạng' },
  { value: 'PRO_MAX', label: 'Khóa học Pro Max', hint: 'Chỉ học viên Pro Max · thêm chat, nhận xét định kỳ, học trực tuyến' },
]

export const COURSE_STATUSES: Array<{ value: CourseStatus; label: string; hint: string }> = [
  { value: 'DRAFT', label: 'Nháp', hint: 'Đang chuẩn bị, học viên chưa thấy' },
  { value: 'ENROLLING', label: 'Mở đăng ký', hint: 'Nhận học viên, chưa tới ngày học' },
  { value: 'IN_PROGRESS', label: 'Đang học', hint: 'Đang diễn ra' },
  { value: 'ENDED', label: 'Đã kết thúc', hint: 'Chỉ xem lại' },
]

export function courseStatusLabel(status?: CourseStatus): string {
  return COURSE_STATUSES.find(item => item.value === status)?.label ?? 'Nháp'
}

export const DEFAULT_MAX_STUDENTS = 30

/**
 * The course status follows its dates (the backend moves it the same way every night):
 * ended after the end date, in progress from the start date, enrolling from the enrollment open date, otherwise draft.
 */
export function deriveCourseStatus(dates: { enrollmentOpenAt?: string | null; startDate?: string | null; endDate?: string | null }, today = new Date()): CourseStatus {
  const now = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  const day = (value?: string | null) => (value ? value.slice(0, 10) : '')
  if (day(dates.endDate) && day(dates.endDate) < now) return 'ENDED'
  if (day(dates.startDate) && day(dates.startDate) <= now) return 'IN_PROGRESS'
  if (day(dates.enrollmentOpenAt) && day(dates.enrollmentOpenAt) <= now) return 'ENROLLING'
  return 'DRAFT'
}

/** "Miễn phí", or the price per period of the plan: "99.000 ₫ / tháng". */
export function formatPlanPrice(plan: SubscriptionPlan): string {
  if (!plan.price) return 'Miễn phí'
  const period = plan.durationDays === 30 ? 'tháng' : plan.durationDays === 365 ? 'năm' : `${plan.durationDays} ngày`
  return `${formatNumber(plan.price)} ₫ / ${period}`
}

export function coursePlanLabel(plan?: PlanName): string {
  if (plan === 'PRO_MAX') return 'Pro Max'
  if (plan === 'PREMIUM' || plan === 'BASIC' || !plan) return 'Premium'
  return plan
}

/** Whole weeks between two ISO dates (inclusive of the start day); null when either is missing or invalid. */
export function courseDurationWeeks(startDate?: string, endDate?: string) {
  if (!startDate || !endDate) return null
  const days = (new Date(endDate).getTime() - new Date(startDate).getTime()) / DAY_MS + 1
  return Number.isFinite(days) && days > 0 ? Math.max(1, Math.round(days / 7)) : null
}

export type CoursePhase = 'unscheduled' | 'upcoming' | 'running' | 'finished'

/** Where "today" sits inside the course's training window. */
export function coursePhase(course: Course, now: number = Date.now()) {
  const start = course.startDate ? new Date(course.startDate).getTime() : NaN
  const end = course.endDate ? new Date(course.endDate).getTime() + DAY_MS - 1 : NaN
  if (Number.isNaN(start) && Number.isNaN(end)) return { phase: 'unscheduled' as CoursePhase, percent: 0, label: 'Chưa có lịch' }
  if (!Number.isNaN(start) && now < start) {
    const days = Math.ceil((start - now) / DAY_MS)
    return { phase: 'upcoming' as CoursePhase, percent: 0, label: `Khai giảng sau ${days} ngày` }
  }
  if (!Number.isNaN(end) && now > end) return { phase: 'finished' as CoursePhase, percent: 100, label: 'Đã kết thúc' }
  if (Number.isNaN(start) || Number.isNaN(end)) return { phase: 'running' as CoursePhase, percent: 50, label: 'Đang diễn ra' }
  const percent = Math.round((now - start) / (end - start) * 100)
  return { phase: 'running' as CoursePhase, percent: Math.min(100, Math.max(0, percent)), label: `Đang diễn ra · ${percent}%` }
}

export function courseInitials(course: Course) {
  const words = course.name.replace(/[^\p{L}\p{N}\s]/gu, ' ').trim().split(/\s+/).filter(Boolean)
  const letters = words.length > 1 ? words[0][0] + words[1][0] : (words[0] ?? '?').slice(0, 2)
  return letters.toUpperCase()
}

export function teacherInitials(fullName?: string) {
  const parts = (fullName || '?').trim().split(/\s+/)
  return (parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : parts[0].slice(0, 2)).toUpperCase()
}
