import { useEffect, useMemo, useState } from 'react'
import { CircleAlert, CircleCheck } from 'lucide-react'
import { liveSessionService } from '../../services/liveSessionService'
import type { AgendaItem } from '../../services/teacherDashboardInsightsService'
import { addDays, fromKey } from '../../utils/dateRange'
import {
  dayKeyOf, endHourOf, freeStarts, hhmm, hourOf, isCancelled, overlaps, toneMap, type BusySlot,
} from '../../utils/teachingSchedule'
import { DAY_LABELS } from './weeklyPlanDisplay'

interface Props {
  courseId: number
  weekStart: string | undefined
  /** 1 = Monday … 7 = Sunday */
  day: number
  startTime: string
  durationMinutes: number | ''
  editingActivityId?: number
  disabled?: boolean
  onPickDay: (day: number) => void
  onPickStart: (time: string) => void
}

const TIMELINE_FROM = 7
const TIMELINE_TO = 23
const AXIS_HOURS = [7, 9, 11, 13, 15, 17, 19, 21, 23]

const toHour = (time: string) => {
  const [hours, minutes] = time.split(':').map(Number)
  return hours + (minutes || 0) / 60
}
const position = (hour: number) => `${((Math.min(Math.max(hour, TIMELINE_FROM), TIMELINE_TO) - TIMELINE_FROM) / (TIMELINE_TO - TIMELINE_FROM)) * 100}%`

/** The course teacher's live sessions in all their courses that week, so a new session is not placed blindly. */
export default function TeacherBusyPlanner({
  courseId, weekStart, day, startTime, durationMinutes, editingActivityId, disabled, onPickDay, onPickStart,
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
  if (failed) return <p className="cw-busy-note">Không tải được lịch dạy hiện có của giáo viên. Hệ thống vẫn kiểm tra trùng lịch khi lưu.</p>
  if (!sessions) return <div className="cw-busy cw-busy--loading" aria-busy="true">Đang tải lịch dạy của giáo viên…</div>

  const dayKey = addDays(weekStart, day - 1)
  const dayBusy = busy.filter(item => dayKeyOf(item.at) === dayKey)
  const duration = Number(durationMinutes) > 0 ? Number(durationMinutes) / 60 : 1
  const proposed: BusySlot = { start: toHour(startTime || '00:00'), end: toHour(startTime || '00:00') + duration }
  const clash = dayBusy.find(item => overlaps(proposed, { start: hourOf(item.at), end: endHourOf(item) }))
  const suggestions = freeStarts(dayBusy.map(item => ({ start: hourOf(item.at), end: endHourOf(item) })), duration)
  const date = fromKey(dayKey)

  return (
    <div className="cw-busy cf-span-2">
      <div className="cw-busy-head">
        <span className="cf-label">Lịch dạy hiện có của giáo viên</span>
        <span className="cw-busy-hint">Các tuần đã công bố, ở mọi khóa</span>
      </div>

      <div className="cw-busy-week" role="group" aria-label="Chọn ngày theo tải lịch">
        {DAY_LABELS.map((label, index) => {
          const key = addDays(weekStart, index)
          const list = busy.filter(item => dayKeyOf(item.at) === key)
          const minutes = list.reduce((sum, item) => sum + (item.durationMinutes ?? 60), 0)
          return (
            <button key={label} type="button" disabled={disabled} aria-pressed={index + 1 === day}
              className={`cw-busy-day${index + 1 === day ? ' is-active' : ''}`} onClick={() => onPickDay(index + 1)}>
              <small>{index === 6 ? 'CN' : `T${index + 2}`}</small>
              <b>{String(fromKey(key).getDate()).padStart(2, '0')}</b>
              <em>{list.length ? `${list.length} buổi · ${(minutes / 60).toLocaleString('vi-VN', { maximumFractionDigits: 1 })}h` : 'Trống'}</em>
            </button>
          )
        })}
      </div>

      <div className="cw-busy-timeline" aria-label={`Lịch ${DAY_LABELS[day - 1]} ${date.getDate()}/${date.getMonth() + 1}`}>
        {dayBusy.map(item => (
          <span key={item.refId} className={`cw-busy-slot ts-tone--${tones.get(item.courseId) ?? 'brand'}${item.courseId === courseId ? '' : ' is-other'}`}
            style={{ left: position(hourOf(item.at)), width: `calc(${position(endHourOf(item))} - ${position(hourOf(item.at))})` }}
            title={`${item.title} · ${item.courseName ?? ''}`}>
            <b>{hhmm(hourOf(item.at))}–{hhmm(endHourOf(item))}</b>
            <small>{item.courseName}</small>
          </span>
        ))}
        {startTime && (
          <span className={`cw-busy-new${clash ? ' is-clash' : ''}`}
            style={{ left: position(proposed.start), width: `calc(${position(proposed.end)} - ${position(proposed.start)})` }}
            title={`Buổi này · ${hhmm(proposed.start)}–${hhmm(proposed.end)}`} />
        )}
      </div>
      <div className="cw-busy-axis" aria-hidden="true">
        {AXIS_HOURS.map(hour => <span key={hour} style={{ left: position(hour) }}>{hhmm(hour)}</span>)}
      </div>
      <div className="cw-busy-legend" aria-hidden="true">
        <span><i className="cw-busy-key is-new" />Buổi đang xếp</span>
        <span><i className="cw-busy-key" />Khóa này</span>
        <span><i className="cw-busy-key is-other" />Khóa khác</span>
      </div>

      {clash ? (
        <p className="cw-busy-status is-clash"><CircleAlert size={15} aria-hidden="true" />
          Trùng với “{clash.title}” ({clash.courseName}, {hhmm(hourOf(clash.at))}–{hhmm(endHourOf(clash))}).
        </p>
      ) : startTime && (
        <p className="cw-busy-status"><CircleCheck size={15} aria-hidden="true" />
          {hhmm(proposed.start)}–{hhmm(proposed.end)} đang trống{dayBusy.length === 0 ? ', cả ngày chưa có buổi nào' : ''}.
        </p>
      )}

      {suggestions.length > 0 && (
        <div className="cw-busy-suggest">
          <span>Giờ trống gợi ý:</span>
          {suggestions.map(start => (
            <button key={start} type="button" disabled={disabled} onClick={() => onPickStart(hhmm(start))}>
              {hhmm(start)}–{hhmm(start + duration)}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
