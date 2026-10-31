export const formatDate = (value?: string | null) => value ? new Intl.DateTimeFormat('vi-VN').format(new Date(value)) : '—'
export const formatNumber = (value: number) => new Intl.NumberFormat('vi-VN').format(value)
/** "17:48 30/10/2026": time, then the date with the full year (dateStyle short would print "30/10/26"). */
export const formatDateTime = (value?: string | null) => value
  ? new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(value))
  : '—'
/** Backend LocalDateTime ("2026-09-26T10:00:00") -> value for <input type="datetime-local">. */
export const toDateTimeInputValue = (value?: string | null) => value ? value.slice(0, 16) : ''
/** <input type="datetime-local"> value -> backend LocalDateTime without timezone (never use toISOString here). */
export const fromDateTimeInputValue = (value: string) => {
  if (!value) return undefined
  return value.length === 16 ? `${value}:00` : value
}
