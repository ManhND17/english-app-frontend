import { BookOpenCheck, BookOpenText, FileText, Headphones, Mic, SpellCheck, Video, Volume2 } from 'lucide-react'
import type { Course, CourseActivityType } from '../../types'

export const DAY_LABELS = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ nhật']

export const ACTIVITY_META: Record<CourseActivityType, { label: string; icon: JSX.Element }> = {
  VOCABULARY: { label: 'Từ vựng', icon: <BookOpenCheck size={14} /> },
  GRAMMAR: { label: 'Ngữ pháp', icon: <SpellCheck size={14} /> },
  READING: { label: 'Đọc', icon: <BookOpenText size={14} /> },
  LISTENING: { label: 'Nghe', icon: <Headphones size={14} /> },
  SPEAKING: { label: 'Nói', icon: <Mic size={14} /> },
  PRONUNCIATION: { label: 'Phát âm', icon: <Volume2 size={14} /> },
  MATERIAL: { label: 'Tài liệu', icon: <FileText size={14} /> },
  LIVE_SESSION: { label: 'Học trực tuyến', icon: <Video size={14} /> },
}

const pad = (n: number) => String(n).padStart(2, '0')
const toKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const fromKey = (key: string) => { const [y, m, d] = key.slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d) }

/** The date of a day of the week (1 = Monday) from the week's Monday. */
export function dayDate(weekStart: string, dayOfWeek: number) {
  const date = fromKey(weekStart)
  date.setDate(date.getDate() + dayOfWeek - 1)
  return date
}

/** First day (1 = Monday) that is not over yet: 1 for a future week, 8 once the whole week has passed. */
export function firstOpenDay(weekStart: string) {
  const today = toKey(new Date())
  const index = DAY_LABELS.findIndex((_, day) => toKey(dayDate(weekStart, day + 1)) >= today)
  return index < 0 ? DAY_LABELS.length + 1 : index + 1
}

export type WeekPhase = 'past' | 'current' | 'upcoming'

export const WEEK_PHASE_LABELS: Record<WeekPhase, string> = { past: 'Đã qua', current: 'Tuần này', upcoming: 'Sắp tới' }

export function weekPhase(weekStart: string): WeekPhase {
  const today = toKey(new Date())
  if (toKey(dayDate(weekStart, 7)) < today) return 'past'
  return toKey(dayDate(weekStart, 1)) <= today ? 'current' : 'upcoming'
}

export const shortDate = (date: Date) => `${pad(date.getDate())}/${pad(date.getMonth() + 1)}`

/** "Tuần 1: Du lịch" -> "Du lịch"; the week number is shown separately in the badge. */
export const stripWeekPrefix = (title?: string | null) =>
  (title ?? '').replace(/^\s*tuần\s*\d+\s*[:·\-–]?\s*/i, '').trim()

/** Planned calendar range for one week, matching StudentDetailPage's roadmap date format. */
export function weekRangeLabel(weekStart: string) {
  const from = dayDate(weekStart, 1)
  const to = dayDate(weekStart, 7)
  return `${shortDate(from)} – ${shortDate(to)}/${to.getFullYear()}`
}

export const toDateInputKey = toKey

/** Monday of week N: from the course's start (moved back to its Monday), else from next Monday. */
export function defaultWeekStart(course: Course, weekNumber: number) {
  const base = course.startDate ? fromKey(course.startDate) : new Date()
  const monday = new Date(base.getFullYear(), base.getMonth(), base.getDate())
  const offset = (monday.getDay() + 6) % 7
  monday.setDate(monday.getDate() - offset + (course.startDate ? 0 : 7) + (weekNumber - 1) * 7)
  return toKey(monday)
}
