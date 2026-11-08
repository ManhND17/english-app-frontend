import type { CefrLevel, Course, CourseStatus } from '../../types'
import { matchesDateFilter, type CourseDateMode } from './courseDateFilter'

/**
 * Bộ lọc nâng cao của danh sách khóa học. Bộ lọc nằm trên URL (?status=…&level=…) để mở chi tiết rồi quay lại
 * (nút quay lại hoặc nút Back của trình duyệt) vẫn giữ nguyên.
 */
export type CourseStateFilter = 'all' | CourseStatus | 'PAUSED'
export type CourseTypeFilter = 'all' | 'PREMIUM' | 'PRO_MAX'

export interface CourseListFilters {
  state: CourseStateFilter
  level: 'all' | CefrLevel
  type: CourseTypeFilter
  teacher: 'all' | number
  dateMode: CourseDateMode
  from: string
  to: string
}

export const EMPTY_FILTERS: CourseListFilters = { state: 'all', level: 'all', type: 'all', teacher: 'all', dateMode: 'OVERLAP', from: '', to: '' }

/** Một trạng thái duy nhất: giai đoạn của khóa (theo ngày) khi khóa đang hoạt động, hoặc "Tạm ngưng". */
export const STATE_OPTIONS: Array<{ value: Exclude<CourseStateFilter, 'all'>; label: string }> = [
  { value: 'DRAFT', label: 'Nháp' },
  { value: 'ENROLLING', label: 'Mở đăng ký' },
  { value: 'IN_PROGRESS', label: 'Đang học' },
  { value: 'ENDED', label: 'Đã kết thúc' },
  { value: 'PAUSED', label: 'Tạm ngưng' },
]

const DATE_MODES: CourseDateMode[] = ['OVERLAP', 'START', 'END']
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

export function readFilters(params: URLSearchParams): CourseListFilters {
  const state = params.get('status') ?? ''
  const level = params.get('level') ?? ''
  const type = params.get('type') ?? ''
  const teacher = Number(params.get('teacher'))
  const dateMode = params.get('dateMode') as CourseDateMode
  const from = params.get('from') ?? ''
  const to = params.get('to') ?? ''
  return {
    state: STATE_OPTIONS.some(item => item.value === state) ? (state as CourseStateFilter) : 'all',
    level: /^(A1|A2|B1|B2|C1|C2)$/.test(level) ? (level as CefrLevel) : 'all',
    type: type === 'PREMIUM' || type === 'PRO_MAX' ? type : 'all',
    teacher: Number.isInteger(teacher) && teacher > 0 ? teacher : 'all',
    dateMode: DATE_MODES.includes(dateMode) ? dateMode : 'OVERLAP',
    from: DATE_RE.test(from) ? from : '',
    to: DATE_RE.test(to) ? to : '',
  }
}

/** Ghi bộ lọc vào URL, chỉ giữ giá trị khác mặc định. */
export function writeFilters(params: URLSearchParams, filters: CourseListFilters) {
  const put = (key: string, value: string, empty: string) => { if (value && value !== empty) params.set(key, value); else params.delete(key) }
  put('status', filters.state, 'all')
  put('level', filters.level, 'all')
  put('type', filters.type, 'all')
  put('teacher', String(filters.teacher), 'all')
  put('from', filters.from, '')
  put('to', filters.to, '')
  put('dateMode', filters.from || filters.to ? filters.dateMode : 'OVERLAP', 'OVERLAP')
}

/** Số bộ lọc nâng cao đang áp dụng (hiện trên nút Bộ lọc). */
export function countFilters(filters: CourseListFilters, withTeacher: boolean): number {
  return [
    filters.state !== 'all',
    filters.level !== 'all',
    filters.type !== 'all',
    withTeacher && filters.teacher !== 'all',
    Boolean(filters.from || filters.to),
  ].filter(Boolean).length
}

export function matchesFilters(course: Course, filters: CourseListFilters): boolean {
  if (filters.state === 'PAUSED' && course.isActive) return false
  if (filters.state !== 'all' && filters.state !== 'PAUSED' && (!course.isActive || (course.status ?? 'DRAFT') !== filters.state)) return false
  if (filters.level !== 'all' && course.cefrTarget !== filters.level) return false
  if (filters.type !== 'all' && (course.requiredPlan === 'PRO_MAX' ? 'PRO_MAX' : 'PREMIUM') !== filters.type) return false
  if (!(filters.from && filters.to && filters.from > filters.to) && !matchesDateFilter(course, { mode: filters.dateMode, from: filters.from, to: filters.to })) return false
  return true
}

/** Danh sách khóa học (kèm bộ lọc) lần cuối người dùng xem, để nút "Danh sách khóa học" trên trang chi tiết quay về đúng chỗ. */
const LIST_URL_KEY = 'courses.listUrl'

export function rememberListUrl(url: string) {
  try { sessionStorage.setItem(LIST_URL_KEY, url) } catch { /* storage blocked: the back button opens the plain list */ }
}

export function lastListUrl(fallback: string): string {
  try {
    const url = sessionStorage.getItem(LIST_URL_KEY)
    return url && url.startsWith(fallback) ? url : fallback
  } catch {
    return fallback
  }
}
