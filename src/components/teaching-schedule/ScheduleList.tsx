import EmptyIllustration from '../common/EmptyIllustration'
import type { AgendaItem } from '../../services/teacherDashboardInsightsService'
import { addDays, fromKey, todayKey } from '../../utils/dateRange'
import {
  dayKeyOf, endHourOf, hhmm, hourOf, isCancelled, isHappeningNow, isLive, isOver, type CourseTone,
} from '../../utils/teachingSchedule'
import { DAY_LABELS } from '../courses/weeklyPlanDisplay'
import { itemKey } from './WeekCalendar'

export interface ScheduleListProps {
  from: string
  items: AgendaItem[]
  tones: Map<number, CourseTone>
  selectedKey: string | null
  now: Date
  onSelect: (item: AgendaItem) => void
}

function badge(item: AgendaItem, now: Date) {
  if (!isLive(item)) return { label: 'Hạn nộp', className: 'ts-badge ts-badge--due' }
  if (isCancelled(item)) return { label: 'Đã hủy', className: 'ts-badge ts-badge--muted' }
  if (isHappeningNow(item, now)) return { label: 'Đang diễn ra', className: 'ts-badge ts-badge--now' }
  if (isOver(item, now)) return { label: 'Đã dạy', className: 'ts-badge ts-badge--done' }
  return { label: 'Sắp diễn ra', className: 'ts-badge ts-badge--up' }
}

export default function ScheduleList({ from, items, tones, selectedKey, now, onSelect }: Readonly<ScheduleListProps>) {
  const today = todayKey()
  const dayBuckets = Array.from({ length: 7 }, (_, index) => {
    const day = addDays(from, index)
    return {
      day,
      dayLabel: DAY_LABELS[index],
      date: fromKey(day),
      dayItems: items.filter(item => dayKeyOf(item.at) === day),
    }
  }).filter(bucket => bucket.dayItems.length > 0)

  if (dayBuckets.length === 0) {
    return (
      <div className="ts-list ts-list--empty">
        <div className="sm-empty">
          <EmptyIllustration />
          <strong>Tuần này chưa có lịch giảng dạy</strong>
        </div>
      </div>
    )
  }

  return (
    <div className="ts-list">
      {dayBuckets.map(({ day, dayLabel, date, dayItems }) => (
        <section key={day} className={`ts-list-day${day === today ? ' is-today' : ''}`}>
          <div className="ts-list-day-head">
            <h3>
              {dayLabel}, {String(date.getDate()).padStart(2, '0')}/{String(date.getMonth() + 1).padStart(2, '0')}
            </h3>
            {day === today && <span className="ts-today-chip">Hôm nay</span>}
          </div>
          <div className="ts-list-rows">
            {dayItems.map(item => {
              const tag = badge(item, now)
              const tone = tones.get(item.courseId) ?? 'brand'
              const timeRange = isLive(item)
                ? `${hhmm(hourOf(item.at))} – ${hhmm(endHourOf(item))}`
                : hhmm(hourOf(item.at))
              return (
                <button
                  key={itemKey(item)}
                  type="button"
                  className={`ts-list-row ts-tone--${tone}${selectedKey === itemKey(item) ? ' is-selected' : ''}`}
                  onClick={() => onSelect(item)}
                >
                  <span className="ts-list-time">{timeRange}</span>
                  <span className="ts-list-main">
                    <b>{item.title}</b>
                    <small>
                      <i className={`ts-dot ts-tone--${tone}`} aria-hidden="true" />
                      <span>{item.courseName}</span>
                      {!isLive(item) && item.total !== null && (
                        <span>· {item.done ?? 0}/{item.total} đã nộp</span>
                      )}
                    </small>
                  </span>
                  <span className={tag.className}>{tag.label}</span>
                </button>
              )
            })}
          </div>
        </section>
      ))}
    </div>
  )
}
