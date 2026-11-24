/**
 * Khoảng thời gian cho các màn thống kê của admin: các lựa chọn nhanh, kiểm tra khoảng tùy chọn và cách chia biểu đồ
 * theo ngày/tuần/tháng (backend chia điểm và tính kỳ trước). Ngày dạng yyyy-MM-dd theo giờ máy (Việt Nam), tính cả hai đầu.
 */

export type StatsPreset = 'today' | '7d' | '30d' | 'thisMonth' | 'lastMonth' | 'thisQuarter' | 'thisYear' | 'custom'
export type Granularity = 'DAY' | 'WEEK' | 'MONTH'
export interface DateRange { from: string; to: string }

export const PRESETS: Array<{ key: StatsPreset; label: string }> = [
  { key: 'today', label: 'Hôm nay' },
  { key: '7d', label: '7 ngày' },
  { key: '30d', label: '30 ngày' },
  { key: 'thisMonth', label: 'Tháng này' },
  { key: 'lastMonth', label: 'Tháng trước' },
  { key: 'thisQuarter', label: 'Quý này' },
  { key: 'thisYear', label: 'Năm nay' },
  { key: 'custom', label: 'Tùy chọn' },
]

/** Số ngày tối đa của mỗi cách chia; quá thì không cho chọn cách chia đó. */
export const GRANULARITY_MAX_DAYS: Record<Granularity, number> = { DAY: 92, WEEK: 366, MONTH: 1096 }
export const MAX_RANGE_DAYS = GRANULARITY_MAX_DAYS.MONTH
export const GRANULARITY_LABEL: Record<Granularity, string> = { DAY: 'Ngày', WEEK: 'Tuần', MONTH: 'Tháng' }

const pad = (n: number) => String(n).padStart(2, '0')
export const toKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const fromKey = (key: string) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d) }
export const addDays = (key: string, days: number) => { const d = fromKey(key); d.setDate(d.getDate() + days); return toKey(d) }
export const daysBetween = (from: string, to: string) => Math.round((fromKey(to).getTime() - fromKey(from).getTime()) / 86_400_000) + 1
export const todayKey = () => toKey(new Date())

export const formatDay = (key: string) =>
  new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(fromKey(key))

export const formatRange = (range: DateRange) =>
  range.from === range.to ? formatDay(range.from) : `${formatDay(range.from)} – ${formatDay(range.to)}`

/** Khoảng ngày của một lựa chọn nhanh, tính đến hôm nay. */
export function resolveRange(preset: StatsPreset, custom: DateRange, today = todayKey()): DateRange {
  const t = fromKey(today)
  switch (preset) {
    case 'today': return { from: today, to: today }
    case '7d': return { from: addDays(today, -6), to: today }
    case '30d': return { from: addDays(today, -29), to: today }
    case 'thisMonth': return { from: toKey(new Date(t.getFullYear(), t.getMonth(), 1)), to: today }
    case 'lastMonth': return {
      from: toKey(new Date(t.getFullYear(), t.getMonth() - 1, 1)),
      to: toKey(new Date(t.getFullYear(), t.getMonth(), 0)),
    }
    case 'thisQuarter': return { from: toKey(new Date(t.getFullYear(), Math.floor(t.getMonth() / 3) * 3, 1)), to: today }
    case 'thisYear': return { from: toKey(new Date(t.getFullYear(), 0, 1)), to: today }
    case 'custom': return custom
  }
}

/** Lỗi của khoảng tùy chọn, hoặc null khi hợp lệ. */
export function validateRange(range: DateRange, today = todayKey()): string | null {
  if (!range.from || !range.to) return 'Chọn đủ ngày bắt đầu và ngày kết thúc.'
  if (range.from > range.to) return 'Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.'
  if (range.to > today) return 'Không chọn ngày trong tương lai.'
  if (daysBetween(range.from, range.to) > MAX_RANGE_DAYS) return 'Khoảng tối đa 3 năm.'
  return null
}

/** Tự chọn cách chia: đến 31 ngày theo ngày, đến 6 tháng theo tuần, dài hơn theo tháng. */
export function autoGranularity(days: number): Granularity {
  if (days <= 31) return 'DAY'
  if (days <= 183) return 'WEEK'
  return 'MONTH'
}

export const granularityAllowed = (g: Granularity, days: number) => days <= GRANULARITY_MAX_DAYS[g]

export function bucketLabel(start: string, g: Granularity) {
  const d = fromKey(start)
  if (g === 'MONTH') return `T${d.getMonth() + 1}/${String(d.getFullYear()).slice(2)}`
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`
}

/** % thay đổi so với kỳ trước; null khi kỳ trước bằng 0 (không chia được). */
export function changePercent(current: number, previous: number): number | null {
  if (previous === 0) return current === 0 ? 0 : null
  return Math.round(((current - previous) / previous) * 1000) / 10
}
