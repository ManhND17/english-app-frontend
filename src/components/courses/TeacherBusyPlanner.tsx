import { useEffect, useMemo, useState, type CSSProperties, type MouseEvent } from 'react'
import { CircleAlert, CircleCheck } from 'lucide-react'
import { liveSessionService } from '../../services/liveSessionService'
import type { AgendaItem } from '../../services/teacherDashboardInsightsService'
import { addDays } from '../../utils/dateRange'
import {
  dayKeyOf, dayMonthOf, endHourOf, freeStarts, hhmm, hourOf, isCancelled, layoutDayEvents, overlaps, toneMap, visibleHours,
  type BusySlot,
} from '../../utils/teachingSchedule'
import { DAY_LABELS } from './weeklyPlanDisplay'

interface Props {
  courseId: number
  teacherName?: string
  weekStart: string | undefined
  /** Days before this one are over and cannot be picked. */
  openDay: number
  /** 1 = Monday … 7 = Sunday */
  day: number
  startTime: string
  durationMinutes: number | ''
  editingActivityId?: number
  disabled?: boolean
  onPick: (day: number, time: string) => void
}

const PICK_STEP_HOURS = 0.5

const toHour = (time: string) => {
  const [hours, minutes] = time.split(':').map(Number)
  return hours + (minutes || 0) / 60
}
const slotOf = (item: AgendaItem): BusySlot => ({ start: hourOf(item.at), end: endHourOf(item) })

/** The course teacher's week across all their courses; clicking an empty spot sets the new session's day and start. */
export default function TeacherBusyPlanner({
  courseId, teacherName, weekStart, openDay, day, startTime, durationMinutes, editingActivityId, disabled, onPick,
}: Readonly<Props>) {
  const [sessions, setSessions] = useState<AgendaItem[] | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!weekStart) return undefined
    let cancelled = false
    setSessions(null)
    setFailed(false)
    liveSessionService.getTeacherSchedule(courseId, weekStart)
      .then(result => { if (!cancelled) setSessions(result.items) })
      .catch(() => { if (!cancelled) setFailed(true) })
    return () => { cancelled = true }
  }, [courseId, weekStart])

  const busy = useMemo(
    () => (sessions ?? []).filter(item => !isCancelled(item) && item.refId !== editingActivityId),
    [sessions, editingActivityId],
  )
  const tones = useMemo(() => toneMap(busy.map(item => item.courseId)), [busy])

  if (!weekStart) return null

  const days = DAY_LABELS.map((label, index) => ({ label, number: index + 1, key: addDays(weekStart, index) }))
  const duration = Number(durationMinutes) > 0 ? Number(durationMinutes) / 60 : 1
  const start = toHour(startTime || '00:00')
  const proposed: BusySlot | null = startTime ? { start, end: start + duration } : null
  const dayBusy = busy.filter(item => dayKeyOf(item.at) === days[day - 1].key)
  const clash = proposed && dayBusy.find(item => overlaps(proposed, slotOf(item)))
  const suggestions = clash ? freeStarts(dayBusy.map(slotOf), duration) : []

  const { first, last } = visibleHours([...busy.map(slotOf), ...(proposed ? [proposed] : [])])
  const span = last - first
  const box = (slot: BusySlot) => {
    const top = Math.max(slot.start, first)
    return { top: `${((top - first) / span) * 100}%`, height: `${((Math.min(slot.end, last) - top) / span) * 100}%` }
  }

  const pick = (event: MouseEvent<HTMLButtonElement>, dayNumber: number) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const hour = first + ((event.clientY - rect.top) / rect.height) * span
    const snapped = Math.floor(hour / PICK_STEP_HOURS) * PICK_STEP_HOURS
    onPick(dayNumber, hhmm(Math.max(first, Math.min(snapped, last - PICK_STEP_HOURS))))
  }

  const renderStatus = () => {
    if (failed) return <p className="cw-busy-status is-muted">Không tải được lịch dạy hiện có, hệ thống vẫn kiểm tra trùng khi lưu.</p>
    if (!sessions) return <p className="cw-busy-status is-muted">Đang tải lịch dạy…</p>
    if (clash) {
      return (
        <p className="cw-busy-status is-clash"><CircleAlert size={15} aria-hidden="true" />
          Trùng với {clash.courseName ?? clash.title}, {hhmm(hourOf(clash.at))}–{hhmm(endHourOf(clash))}
        </p>
      )
    }
    return proposed && <p className="cw-busy-status"><CircleCheck size={15} aria-hidden="true" />{hhmm(proposed.start)}–{hhmm(proposed.end)} đang trống</p>
  }

  return (
    <div className="cw-busy cf-span-2">
      <div className="cw-busy-head">
        <span className="cf-label">Lịch dạy của {teacherName ? `giáo viên ${teacherName}` : 'giáo viên phụ trách'} <small>· mọi khóa học, bấm ô trống để chọn giờ</small></span>
        <div role="status">{renderStatus()}</div>
      </div>

      <div className="cw-busy-grid" style={{ '--cw-span': span } as CSSProperties} aria-busy={!sessions && !failed}>
        <div className="cw-busy-row cw-busy-row--head">
          <span aria-hidden="true" />
          {days.map(({ label, number, key }) => (
            <span key={key} className={`cw-busy-day${number === day ? ' is-active' : ''}`}>{number === 7 ? 'CN' : `T${number + 1}`} {dayMonthOf(key)}</span>
          ))}
        </div>
        <div className="cw-busy-row cw-busy-row--body">
          <div className="cw-busy-hours" aria-hidden="true">
            {Array.from({ length: Math.ceil(span / 2) }, (_, index) => <span key={index}>{hhmm(first + index * 2)}</span>)}
          </div>
          {days.map(({ label, number, key }) => (
            <div key={key} className={`cw-busy-col${number === day ? ' is-active' : ''}${number < openDay ? ' is-past' : ''}`}>
              {/* Out of the tab order: the day and start fields above do the same from the keyboard. */}
              <button type="button" className="cw-busy-pick" tabIndex={-1} disabled={disabled || number < openDay} aria-label={`Chọn giờ vào ${label}`}
                onClick={event => pick(event, number)} />
              {layoutDayEvents(busy.filter(item => dayKeyOf(item.at) === key)).map(({ item, col, cols }) => (
                <div key={item.refId} className={`cw-busy-slot ts-tone--${tones.get(item.courseId) ?? 'brand'}`}
                  style={{ ...box(slotOf(item)), left: `${(col / cols) * 100}%`, width: `${100 / cols}%` }}
                  title={`${hhmm(hourOf(item.at))}–${hhmm(endHourOf(item))} · ${item.title} · ${item.courseName ?? ''}`}>
                  <b>{hhmm(hourOf(item.at))}</b> <span>{item.courseName ?? item.title}</span>
                </div>
              ))}
              {proposed && number === day && <div className={`cw-busy-new${clash ? ' is-clash' : ''}`} style={box(proposed)}>{hhmm(proposed.start)}</div>}
            </div>
          ))}
        </div>
      </div>

      {suggestions.length > 0 && (
        <div className="cw-busy-suggest">
          <span>Giờ trống cùng ngày:</span>
          {suggestions.map(hour => (
            <button key={hour} type="button" disabled={disabled} onClick={() => onPick(day, hhmm(hour))}>{hhmm(hour)}–{hhmm(hour + duration)}</button>
          ))}
        </div>
      )}
    </div>
  )
}
