import { useMemo, type CSSProperties } from 'react'
import { AlertTriangle, ClipboardList } from 'lucide-react'
import type { AgendaItem } from '../../services/teacherDashboardInsightsService'
import { addDays, todayKey } from '../../utils/dateRange'
import {
  dayKeyOf, dayMonthOf, endHourOf, hhmm, hourOf, isCancelled, isHappeningNow, isLive, isOver, layoutDayEvents, visibleHours,
  type CourseTone,
} from '../../utils/teachingSchedule'
import { DAY_LABELS } from '../courses/weeklyPlanDisplay'
import { itemKey } from './scheduleLabels'

export interface WeekCalendarProps {
  from: string
  items: AgendaItem[]
  tones: Map<number, CourseTone>
  clashes: Set<number>
  now: Date
  onOpen: (items: AgendaItem[]) => void
}

const dayClass = (day: string, today: string) => {
  if (day === today) return 'is-today'
  return day < today ? 'is-past' : undefined
}

function eventState(item: AgendaItem, now: Date) {
  if (isCancelled(item)) return 'is-cancelled'
  if (isHappeningNow(item, now)) return 'is-now'
  return isOver(item, now) ? 'is-over' : ''
}

const COMPACT_EVENT_HOURS = 1.25

export default function WeekCalendar({ from, items, tones, clashes, now, onOpen }: Readonly<WeekCalendarProps>) {
  const days = useMemo(() => Array.from({ length: 7 }, (_, index) => addDays(from, index)), [from])
  const today = todayKey()
  const nowHour = now.getHours() + now.getMinutes() / 60
  const { first, last } = useMemo(
    () => visibleHours(items.filter(isLive).map(item => ({ start: hourOf(item.at), end: endHourOf(item) }))),
    [items],
  )
  const span = last - first
  const hours = Array.from({ length: span }, (_, index) => first + index)
  const hasLives = items.some(isLive)

  const positionPct = (hour: number) => ((Math.min(Math.max(hour, first), last) - first) / span) * 100

  return (
    <div className="ts-cal scroll-area scroll-area--vertical" style={{ '--ts-span': span } as CSSProperties}>
      <div className="ts-cal-row ts-cal-head">
        <span aria-hidden="true" />
        {days.map((day, index) => {
          const deadlines = items.filter(item => !isLive(item) && dayKeyOf(item.at) === day)
          return (
            <div key={day} className={dayClass(day, today)}>
              <small>{DAY_LABELS[index]}</small>
              <b>{dayMonthOf(day)}</b>
              {deadlines.length > 0 && (
                <button type="button" className="ts-due" onClick={() => onOpen(deadlines)}>
                  <ClipboardList size={12} aria-hidden="true" />
                  <span>{deadlines.length} hạn nộp</span>
                </button>
              )}
            </div>
          )
        })}
      </div>

      {!hasLives && (
        <p className="ts-cal-nolive">
          {items.length > 0 ? 'Tuần này không có buổi trực tuyến, chỉ có hạn nộp.' : 'Tuần này chưa có lịch giảng dạy.'}
        </p>
      )}

      <div className="ts-cal-row ts-cal-body">
        <div className="ts-cal-hours" aria-hidden="true">
          {hours.map(hour => <span key={hour}>{hhmm(hour)}</span>)}
        </div>
        {days.map(day => (
          <div key={day} className={`ts-cal-col ${dayClass(day, today) ?? ''}`}>
            {layoutDayEvents(items.filter(item => isLive(item) && dayKeyOf(item.at) === day)).map(({ item, start, end, col, cols }) => {
              const state = eventState(item, now)
              const clash = clashes.has(item.refId)
              const topPct = positionPct(start)
              const heightPct = Math.max(positionPct(end) - topPct, (0.6 / span) * 100)
              const widthPct = 100 / cols
              const timeRange = `${hhmm(start)} – ${hhmm(endHourOf(item))}`
              return (
                <button
                  key={itemKey(item)}
                  type="button"
                  className={`ts-event ts-tone--${tones.get(item.courseId) ?? 'brand'} ${state}${clash ? ' is-clash' : ''}${end - start < COMPACT_EVENT_HOURS ? ' is-compact' : ''}`}
                  style={{
                    top: `${topPct}%`,
                    height: `calc(${heightPct}% - 3px)`,
                    left: `calc(${col * widthPct}% + 3px)`,
                    width: `calc(${widthPct}% - 6px)`,
                  }}
                  title={`${timeRange} · ${item.title}${item.courseName ? ` · ${item.courseName}` : ''}${clash ? ' · Trùng giờ' : ''}`}
                  onClick={() => onOpen([item])}
                >
                  <span className="ts-event-time">
                    {clash && <AlertTriangle size={12} aria-label="Trùng giờ" />}
                    {cols > 1 ? hhmm(start) : timeRange}
                  </span>
                  <b>{item.courseName ?? item.title}</b>
                  {state === 'is-now' && <i className="ts-event-tag">Đang dạy</i>}
                  {state === 'is-cancelled' && <i className="ts-event-tag">Đã hủy</i>}
                </button>
              )
            })}
            {day === today && nowHour >= first && nowHour <= last && (
              <span className="ts-now-line" style={{ top: `${positionPct(nowHour)}%` }} aria-hidden="true" />
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
