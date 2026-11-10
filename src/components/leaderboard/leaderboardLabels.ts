import type { LeaderboardJobStatus, LeaderboardMetric, LeaderboardPeriod, LeagueTier } from '../../types'
import { formatNumber } from '../../utils/format'

export const METRIC_LABELS: Record<LeaderboardMetric, string> = {
  XP: 'XP',
  STUDY_TIME: 'Thời gian học',
}

export const PERIOD_LABELS: Record<LeaderboardPeriod, string> = {
  DAILY: 'Hôm nay',
  WEEKLY: 'Tuần này',
  MONTHLY: 'Tháng này',
  ALL_TIME: 'Từ trước đến nay',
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
