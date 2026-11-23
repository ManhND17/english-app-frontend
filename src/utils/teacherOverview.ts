const DAY_MS = 24 * 60 * 60 * 1000

export const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate())
export const parseLocalDate = (value: string) => { const [y, m, d] = value.split('-').map(Number); return new Date(y, m - 1, d) }
export const clock = (iso: string) => new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit' }).format(new Date(iso))
export const dayMonth = (date: Date) => new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit' }).format(date)
export const daysFrom = (today: Date, date: Date) => Math.round((startOfDay(date).getTime() - today.getTime()) / DAY_MS)

export function initials(name: string) {
  const parts = name.trim().split(/\s+/)
  return (parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : name.slice(0, 2)).toUpperCase()
}

/** "Hôm nay", "Ngày mai", else "Thứ hai, 03/11". */
export function dayLabel(date: Date, today: Date) {
  const diff = daysFrom(today, date)
  if (diff === 0) return 'Hôm nay'
  if (diff === 1) return 'Ngày mai'
  const weekday = new Intl.DateTimeFormat('vi-VN', { weekday: 'long' }).format(date)
  return `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)}, ${dayMonth(date)}`
}

export function greeting(hour = new Date().getHours()) {
  if (hour < 11) return 'Chào buổi sáng'
  if (hour < 14) return 'Chào buổi trưa'
  if (hour < 18) return 'Chào buổi chiều'
  return 'Chào buổi tối'
}

/** ok from 80 %, warn from 50 %, bad below; none without a value. */
export function rateTone(rate: number | null) {
  if (rate === null) return 'none'
  if (rate >= 80) return 'ok'
  return rate >= 50 ? 'warn' : 'bad'
}
