import type { AgendaItem } from '../../services/teacherDashboardInsightsService'
import { fromKey } from '../../utils/dateRange'
import { dayMonthOf, endHourOf, hhmm, hourOf, isCancelled, isHappeningNow, isLive, isOver } from '../../utils/teachingSchedule'
import { DAY_LABELS } from '../courses/weeklyPlanDisplay'

export const itemKey = (item: AgendaItem) => `${item.type}-${item.refId}`

export const dayText = (key: string) => `${DAY_LABELS[(fromKey(key).getDay() + 6) % 7]}, ${dayMonthOf(key)}`

export const timeText = (item: AgendaItem) =>
  isLive(item) ? `${hhmm(hourOf(item.at))} – ${hhmm(endHourOf(item))}` : hhmm(hourOf(item.at))

export function statusOf(item: AgendaItem, now: Date) {
  if (!isLive(item)) return { label: 'Hạn nộp', className: 'ts-badge ts-badge--due' }
  if (isCancelled(item)) return { label: 'Đã hủy', className: 'ts-badge ts-badge--muted' }
  if (isHappeningNow(item, now)) return { label: 'Đang diễn ra', className: 'ts-badge ts-badge--now' }
  if (isOver(item, now)) return { label: 'Đã dạy', className: 'ts-badge ts-badge--done' }
  return { label: 'Sắp diễn ra', className: 'ts-badge ts-badge--up' }
}
