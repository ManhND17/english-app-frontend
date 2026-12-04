import type { AgendaItem } from '../services/teacherDashboardInsightsService'
import { fromKey, toKey } from './dateRange'

export const SCHEDULE_START_HOUR = 6
export const SCHEDULE_END_HOUR = 23
const DEFAULT_LIVE_MINUTES = 60

export const COURSE_TONES = ['brand', 'info', 'violet', 'ok', 'warning'] as const
export type CourseTone = typeof COURSE_TONES[number]

const pad = (value: number) => String(value).padStart(2, '0')

export const mondayOf = (key: string) => {
  const date = fromKey(key)
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7))
  return toKey(date)
}

/** Backend times are wall-clock LocalDateTime strings ('YYYY-MM-DDTHH:mm:ss'), read as local time. */
export const dayKeyOf = (iso: string) => iso.slice(0, 10)
export const hourOf = (iso: string) => {
  const date = new Date(iso)
  return date.getHours() + date.getMinutes() / 60
}
export const endHourOf = (item: AgendaItem) => hourOf(item.at) + (item.durationMinutes ?? DEFAULT_LIVE_MINUTES) / 60
export const hhmm = (hour: number) => {
  const minutes = Math.round(hour * 60)
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`
}

export const isLive = (item: AgendaItem) => item.type === 'LIVE_SESSION'
export const isCancelled = (item: AgendaItem) => item.liveStatus === 'CANCELLED'

export function isHappeningNow(item: AgendaItem, now = new Date()) {
  if (!isLive(item) || isCancelled(item) || item.liveStatus === 'COMPLETED') return false
  if (item.liveStatus === 'LIVE_NOW') return true
  const start = new Date(item.at).getTime()
  return now.getTime() >= start && now.getTime() < start + (item.durationMinutes ?? DEFAULT_LIVE_MINUTES) * 60_000
}

export function isOver(item: AgendaItem, now = new Date()) {
  if (item.liveStatus === 'COMPLETED') return true
  const end = new Date(item.at).getTime() + (item.durationMinutes ?? DEFAULT_LIVE_MINUTES) * 60_000
  return end <= now.getTime()
}

/** Same colour for a course everywhere on the page: by its position in the sorted id list. */
export function toneMap(courseIds: number[]): Map<number, CourseTone> {
  const ids = [...new Set(courseIds)].sort((a, b) => a - b)
  return new Map(ids.map((id, index) => [id, COURSE_TONES[index % COURSE_TONES.length]]))
}

export interface BusySlot { start: number; end: number }

export const overlaps = (a: BusySlot, b: BusySlot) => a.start < b.end && b.start < a.end

/**
 * Up to {@code limit} start hours where a session of {@code durationHours} fits with {@code gapHours} free on both sides,
 * at least an hour apart; evening slots first because most live classes run after work.
 */
export function freeStarts(busy: BusySlot[], durationHours: number, limit = 4, gapHours = 0.25): number[] {
  const fits: number[] = []
  for (let start = 7; start + durationHours <= 22; start += 0.5) {
    const wanted = { start: start - gapHours, end: start + durationHours + gapHours }
    if (!busy.some(slot => overlaps(slot, wanted))) fits.push(start)
  }
  const evening = fits.filter(start => start >= 17.5)
  const pool = evening.length >= limit ? evening : fits
  const picked: number[] = []
  pool.forEach(start => { if (picked.length === 0 || start - picked[picked.length - 1] >= 1) picked.push(start) })
  return picked.slice(0, limit)
}

export const hoursText = (minutes: number) =>
  `${(minutes / 60).toLocaleString('vi-VN', { maximumFractionDigits: 1 })}h`
