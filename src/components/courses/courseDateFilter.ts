import type { Course, CourseStatus } from '../../types'

/**
 * Lọc khóa học theo thời gian. Ngày dạng yyyy-MM-dd, tính cả hai đầu; để trống một đầu = không giới hạn đầu đó.
 * - OVERLAP "Diễn ra trong khoảng": khóa học có ít nhất một ngày học trong khoảng (bắt đầu ≤ đến ngày và kết thúc ≥ từ ngày).
 *   Khóa học thiếu ngày bắt đầu hoặc kết thúc coi như không giới hạn ở đầu đó.
 * - START "Bắt đầu trong khoảng": ngày bắt đầu nằm trong khoảng; khóa học chưa có ngày bắt đầu bị loại.
 * - END "Kết thúc trong khoảng": ngày kết thúc nằm trong khoảng; khóa học chưa có ngày kết thúc bị loại.
 * Khóa học chưa có lịch (thiếu cả hai ngày) bị loại khi đã chọn khoảng.
 */
export type CourseDateMode = 'OVERLAP' | 'START' | 'END'

export const DATE_MODE_LABEL: Record<CourseDateMode, string> = {
  OVERLAP: 'Diễn ra trong khoảng',
  START: 'Bắt đầu trong khoảng',
  END: 'Kết thúc trong khoảng',
}

export interface CourseDateFilter { mode: CourseDateMode; from: string; to: string }

const day = (value?: string | null) => (value ? value.slice(0, 10) : '')

export function matchesDateFilter(course: Course, { mode, from, to }: CourseDateFilter): boolean {
  if (!from && !to) return true
  const start = day(course.startDate)
  const end = day(course.endDate)
  if (!start && !end) return false
  const inRange = (value: string) => Boolean(value) && (!from || value >= from) && (!to || value <= to)
  if (mode === 'START') return inRange(start)
  if (mode === 'END') return inRange(end)
  return (!to || !start || start <= to) && (!from || !end || end >= from)
}

/** Filter by the course status (DRAFT, ENROLLING, IN_PROGRESS, ENDED), which the backend moves by date every night. */
export type StatusFilter = 'all' | CourseStatus

export const matchesStatus = (course: Course, status: StatusFilter) => status === 'all' || (course.status ?? 'DRAFT') === status

/** Lỗi của khoảng ngày, hoặc null khi hợp lệ. */
export const dateFilterError = ({ from, to }: CourseDateFilter) =>
  from && to && from > to ? 'Từ ngày phải trước hoặc bằng đến ngày.' : null
