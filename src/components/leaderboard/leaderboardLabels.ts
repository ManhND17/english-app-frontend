import type {
  LeaderboardJobStatus,
  LeaderboardMetric,
  LeaderboardPeriod,
  LeagueIneligibleReason,
  LeagueOutcome,
  LeagueTier,
  LeagueWeek,
  LeagueZone,
} from '../../types'
import { formatDate, formatNumber } from '../../utils/format'

export const METRIC_LABELS: Record<LeaderboardMetric, string> = {
  XP: 'XP',
  STUDY_TIME: 'Thời gian học',
}

export const PERIOD_LABELS: Record<LeaderboardPeriod, string> = {
  DAILY: 'Hôm nay',
  WEEKLY: 'Tuần này',
  MONTHLY: 'Tháng này',
  ALL_TIME: 'Tất cả',
}

const pad = (value: number) => String(value).padStart(2, '0')
const toIsoDate = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
const parseIsoDate = (iso: string): Date | null => {
  const match = iso.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!match) return null
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
}

function formatDateSpan(startIso: string, endIso: string): string {
  const start = parseIsoDate(startIso)
  const end = parseIsoDate(endIso)
  if (!start || !end) return `${formatDate(startIso)} – ${formatDate(endIso)}`
  if (startIso === endIso) return formatDate(startIso)
  if (start.getFullYear() === end.getFullYear()) {
    return `${pad(start.getDate())}/${pad(start.getMonth() + 1)} – ${pad(end.getDate())}/${pad(end.getMonth() + 1)}/${end.getFullYear()}`
  }
  return `${formatDate(startIso)} – ${formatDate(endIso)}`
}

/** Computes the local date window matching backend LeaderboardWindow (weeks start on Monday). */
export function localPeriodBounds(period: LeaderboardPeriod, now = new Date()): { start: string; end: string } {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const todayIso = toIsoDate(today)
  switch (period) {
    case 'DAILY':
      return { start: todayIso, end: todayIso }
    case 'WEEKLY': {
      const offset = (today.getDay() + 6) % 7
      const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset)
      const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6)
      return { start: toIsoDate(monday), end: toIsoDate(sunday) }
    }
    case 'MONTHLY': {
      const first = new Date(today.getFullYear(), today.getMonth(), 1)
      const last = new Date(today.getFullYear(), today.getMonth() + 1, 0)
      return { start: toIsoDate(first), end: toIsoDate(last) }
    }
    case 'ALL_TIME':
      return { start: '2000-01-01', end: todayIso }
  }
}

export function formatLeaderboardPeriodRange(period: LeaderboardPeriod, periodStart?: string, periodEnd?: string): string {
  const bounds = periodStart && periodEnd ? { start: periodStart, end: periodEnd } : localPeriodBounds(period)
  if (period === 'ALL_TIME') return `Đến ${formatDate(bounds.end)}`
  return formatDateSpan(bounds.start, bounds.end)
}

export function periodOptionLabel(period: LeaderboardPeriod): string {
  const range = formatLeaderboardPeriodRange(period)
  return `${PERIOD_LABELS[period]} (${range})`
}

export const JOB_STATUS_LABELS: Record<LeaderboardJobStatus, string> = {
  RUNNING: 'Đang chạy',
  SUCCESS: 'Thành công',
  PARTIAL: 'Một phần',
  FAILED: 'Thất bại',
}

export function formatMinutes(minutes: number): string {
  if (!minutes || minutes <= 0) return '0m'
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (hours > 0 && rest > 0) return `${hours}h ${rest}m`
  return hours > 0 ? `${hours}h` : `${rest}m`
}

/** XP stays a plain number with a unit; study time is shown as hours and minutes. */
export function formatScore(metric: LeaderboardMetric, score: number): string {
  return metric === 'XP' ? `${formatNumber(score)} XP` : formatMinutes(score)
}

export const TIER_LABELS: Record<LeagueTier, string> = {
  BRONZE: 'Đồng',
  SILVER: 'Bạc',
  GOLD: 'Vàng',
  SAPPHIRE: 'Lam ngọc',
  DIAMOND: 'Kim cương',
}

export function studentInitials(name: string): string {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'HV'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export const ZONE_LABELS: Record<LeagueZone, string> = {
  PROMOTION: 'Lên hạng',
  SAFE: 'An toàn',
  DEMOTION: 'Xuống hạng',
}

export const OUTCOME_LABELS: Record<LeagueOutcome, string> = {
  PROMOTED: 'Đã lên hạng',
  DEMOTED: 'Đã xuống hạng',
  STAY: 'Giữ hạng',
}

export const INELIGIBLE_LABELS: Record<LeagueIneligibleReason, string> = {
  EXCLUDED: 'Đã bị loại khỏi BXH',
  HIDDEN: 'Tự ẩn khỏi BXH',
  INACTIVE: 'Tài khoản đã khóa',
}

export function leagueWeekLabel(week: Pick<LeagueWeek, 'weekStart' | 'weekEnd' | 'current' | 'settled'>): string {
  const range = formatDateSpan(week.weekStart, week.weekEnd)
  if (week.current) return `${range} (đang diễn ra)`
  return week.settled ? `${range} (đã chốt)` : range
}
