import { useMemo, type CSSProperties } from 'react'
import { CalendarX2, ClipboardList } from 'lucide-react'
import type { AgendaItem } from '../../services/teacherDashboardInsightsService'
import { addDays, fromKey, todayKey } from '../../utils/dateRange'
import {
  SCHEDULE_END_HOUR, SCHEDULE_START_HOUR, dayKeyOf, endHourOf, hhmm, hourOf, isCancelled, isHappeningNow, isLive, isOver,
  type CourseTone,
} from '../../utils/teachingSchedule'
import { DAY_LABELS } from '../courses/weeklyPlanDisplay'

export interface WeekCalendarProps {
  from: string
  items: AgendaItem[]
  tones: Map<number, CourseTone>
  selectedKey: string | null
  now: Date
  onSelect: (item: AgendaItem) => void
}

interface PositionedEvent {
  item: AgendaItem
  start: number
  end: number
  col: number
  cols: number
}

const dayClass = (day: string, today: string) => {
  if (day === today) return 'is-today'
  return day < today ? 'is-past' : undefined
}

export const itemKey = (item: AgendaItem) => `${item.type}-${item.refId}`

function eventState(item: AgendaItem, now: Date) {
  if (isCancelled(item)) return 'is-cancelled'
  if (isHappeningNow(item, now)) return 'is-now'
  return isOver(item, now) ? 'is-over' : ''
}

/** Splits overlapping sessions within a single day into side-by-side columns so nothing is hidden underneath. */
function layoutDayEvents(dayItems: AgendaItem[]): PositionedEvent[] {
  const sorted = [...dayItems]
    .map(item => ({ item, start: hourOf(item.at), end: Math.max(endHourOf(item), hourOf(item.at) + 0.5) }))
    .sort((a, b) => a.start - b.start || b.end - a.end)

  const placed: PositionedEvent[] = []
  let cluster: PositionedEvent[] = []
  let clusterEnd = -1

  const flushCluster = () => {
    if (cluster.length === 0) return
    const maxCol = Math.max(...cluster.map(entry => entry.col)) + 1
    cluster.forEach(entry => { entry.cols = maxCol })
    placed.push(...cluster)
    cluster = []
    clusterEnd = -1
  }

  for (const entry of sorted) {
    if (cluster.length > 0 && entry.start >= clusterEnd) flushCluster()
    let col = 0
    while (cluster.some(other => other.col === col && other.end > entry.start)) col += 1
    cluster.push({ ...entry, col, cols: 1 })
    clusterEnd = Math.max(clusterEnd, entry.end)
  }
  flushCluster()
  return placed
}

const DEFAULT_FIRST_HOUR = 7
const DEFAULT_LAST_HOUR = 19
const MIN_VISIBLE_HOURS = 10
const GRID_HEIGHT_PX = 700
const COMPACT_EVENT_HOURS = 1.25

const hourHeight = (span: number) => Math.max(40, Math.min(60, Math.floor(GRID_HEIGHT_PX / span)))

/** Narrows the grid to the hours this week actually uses, so morning and evening classes are visible without scrolling. */
function visibleHours(items: AgendaItem[]) {
  const lives = items.filter(isLive)
  let first = DEFAULT_FIRST_HOUR
  let last = DEFAULT_LAST_HOUR
  if (lives.length > 0) {
    first = Math.min(first, Math.floor(Math.min(...lives.map(item => hourOf(item.at)))) - 1)
    last = Math.max(last, Math.ceil(Math.max(...lives.map(endHourOf))) + 1)
  }
  first = Math.max(SCHEDULE_START_HOUR, first)
  last = Math.min(SCHEDULE_END_HOUR + 1, Math.max(last, first + MIN_VISIBLE_HOURS))
  return { first, last }
}

export default function WeekCalendar({ from, items, tones, selectedKey, now, onSelect }: Readonly<WeekCalendarProps>) {
  const days = useMemo(() => Array.from({ length: 7 }, (_, index) => addDays(from, index)), [from])
  const today = todayKey()
  const nowHour = now.getHours() + now.getMinutes() / 60
  const { first, last } = useMemo(() => visibleHours(items), [items])
  const span = last - first
  const hours = Array.from({ length: span }, (_, index) => first + index)
  const hasDeadlines = items.some(item => !isLive(item))
  const hasLives = items.some(isLive)

  const positionPct = (hour: number) => ((Math.min(Math.max(hour, first), last) - first) / span) * 100

  return (
    <div className="ts-cal scroll-area scroll-area--vertical" role="grid" aria-label="Lịch tuần" style={{ '--ts-span': span, '--ts-hour': `${hourHeight(span)}px` } as CSSProperties}>
      <div className="ts-cal-sticky">
        <div className="ts-cal-row ts-cal-head" role="row">
          <span aria-hidden="true" />
          {days.map((day, index) => (
            <div key={day} role="columnheader" className={dayClass(day, today)}>
              <small>{DAY_LABELS[index]}</small>
              <b>{String(fromKey(day).getDate()).padStart(2, '0')}/{String(fromKey(day).getMonth() + 1).padStart(2, '0')}</b>
            </div>
          ))}
        </div>

        {hasDeadlines && (
          <div className="ts-cal-row ts-cal-allday" role="row">
            <span className="ts-cal-axis-label">Hạn nộp</span>
            {days.map(day => (
              <div key={day} className={day === today ? 'is-today' : undefined}>
                {items.filter(item => !isLive(item) && dayKeyOf(item.at) === day).map(item => (
                  <button
                    key={itemKey(item)}
                    type="button"
                    className={`ts-due ts-tone--${tones.get(item.courseId) ?? 'brand'}${selectedKey === itemKey(item) ? ' is-selected' : ''}`}
                    title={`${item.title}${item.courseName ? ` · ${item.courseName}` : ''}`}
                    onClick={() => onSelect(item)}
                  >
                    <ClipboardList size={12} aria-hidden="true" />
                    <span>{item.title}</span>
                  </button>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="ts-cal-row ts-cal-body">
        <div className="ts-cal-hours" aria-hidden="true">
          {hours.map(hour => <span key={hour}>{hhmm(hour)}</span>)}
        </div>
        {days.map(day => {
          const placed = layoutDayEvents(items.filter(item => isLive(item) && dayKeyOf(item.at) === day))
          return (
            <div key={day} className={`ts-cal-col ${dayClass(day, today) ?? ''}`}>
              {placed.map(({ item, start, end, col, cols }) => {
                const state = eventState(item, now)
                const topPct = positionPct(start)
                const heightPct = Math.max(positionPct(end) - topPct, (0.6 / span) * 100)
                const widthPct = 100 / cols
                const leftPct = col * widthPct
                return (
                  <button
                    key={itemKey(item)}
                    type="button"
                    className={`ts-event ts-tone--${tones.get(item.courseId) ?? 'brand'} ${state}${end - start < COMPACT_EVENT_HOURS ? ' is-compact' : ''}${selectedKey === itemKey(item) ? ' is-selected' : ''}`}
                    style={{
                      top: `${topPct}%`,
                      height: `calc(${heightPct}% - 3px)`,
                      left: `calc(${leftPct}% + 3px)`,
                      width: `calc(${widthPct}% - 6px)`,
                    }}
                    onClick={() => onSelect(item)}
                  >
                    <span className="ts-event-time">
                      {hhmm(start)} – {hhmm(end)}
                      {state === 'is-now' && <i className="ts-event-tag">Live</i>}
                      {state === 'is-cancelled' && <i className="ts-event-tag">Hủy</i>}
                    </span>
                    <b>{item.title}</b>
                    {item.courseName && <span className="ts-event-course">{item.courseName}</span>}
                  </button>
                )
              })}
              {day === today && nowHour >= first && nowHour <= last && (
                <span className="ts-now-line" style={{ top: `${positionPct(nowHour)}%` }} aria-hidden="true" />
              )}
            </div>
          )
        })}
        {!hasLives && (
          <div className="ts-cal-empty">
            <CalendarX2 size={22} aria-hidden="true" />
            <b>Tuần này chưa có buổi live nào</b>
            <span>Chỉ các tuần đã công bố trong lộ trình mới hiện ở đây.</span>
          </div>
        )}
      </div>
    </div>
  )
}
