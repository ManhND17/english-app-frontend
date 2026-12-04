import { BookOpen, CalendarClock, CalendarDays, ClipboardList, ExternalLink, UserCheck, Users, Video } from 'lucide-react'
import Button from '../common/Button'
import type { AgendaItem } from '../../services/teacherDashboardInsightsService'
import { fromKey } from '../../utils/dateRange'
import {
  dayKeyOf, endHourOf, hhmm, hourOf, isCancelled, isHappeningNow, isLive, isOver, type CourseTone,
} from '../../utils/teachingSchedule'
import { DAY_LABELS } from '../courses/weeklyPlanDisplay'

export interface ScheduleDetailProps {
  item: AgendaItem | null
  upcoming: AgendaItem[]
  tone: CourseTone
  now: Date
  onSelect: (item: AgendaItem) => void
  onOpenCourse: (item: AgendaItem) => void
  onOpenGrading: (item: AgendaItem) => void
  onAttendance: (item: AgendaItem) => void
}

const dayText = (iso: string) => {
  const date = fromKey(dayKeyOf(iso))
  return `${DAY_LABELS[(date.getDay() + 6) % 7]}, ${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}`
}

function liveBadge(item: AgendaItem, now: Date) {
  if (isCancelled(item)) return { label: 'Đã hủy', className: 'ts-badge ts-badge--muted' }
  if (isHappeningNow(item, now)) return { label: 'Đang diễn ra', className: 'ts-badge ts-badge--now' }
  if (isOver(item, now)) return { label: 'Đã dạy', className: 'ts-badge ts-badge--done' }
  return { label: 'Sắp diễn ra', className: 'ts-badge ts-badge--up' }
}

function startsInText(item: AgendaItem, now: Date) {
  const minutes = Math.round((new Date(item.at).getTime() - now.getTime()) / 60_000)
  if (minutes <= 0 || minutes > 7 * 24 * 60) return null
  if (minutes < 60) return `Bắt đầu sau ${minutes} phút`
  if (minutes < 24 * 60) return `Bắt đầu sau ${Math.floor(minutes / 60)} giờ ${minutes % 60 ? `${minutes % 60} phút` : ''}`.trim()
  return `Bắt đầu sau ${Math.round(minutes / (24 * 60))} ngày`
}

function displayHost(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

export default function ScheduleDetail({
  item, upcoming, tone, now, onSelect, onOpenCourse, onOpenGrading, onAttendance,
}: Readonly<ScheduleDetailProps>) {
  if (!item) {
    return (
      <aside className="sm-card ts-detail ts-detail--empty">
        <div className="ts-detail-empty-icon" aria-hidden="true">
          <CalendarDays size={22} />
        </div>
        <p className="ts-detail-empty">Chọn một buổi học hoặc hạn nộp trên lịch để xem chi tiết.</p>
      </aside>
    )
  }

  const course = (
    <span className="ts-detail-course">
      <i className={`ts-dot ts-tone--${tone}`} aria-hidden="true" />
      <span>{item.courseName ?? 'Khóa học'}</span>
    </span>
  )

  if (!isLive(item)) {
    const total = item.total ?? 0
    const done = item.done ?? 0
    return (
      <aside className={`sm-card ts-detail ts-detail--accent ts-tone--${tone}`}>
        <div className="ts-detail-top">
          {course}
          <span className="ts-badge ts-badge--due">Hạn nộp</span>
        </div>
        <h2 className="ts-detail-title">{item.title}</h2>

        <dl className="ts-detail-facts">
          <dt><CalendarClock size={15} aria-label="Thời gian" /></dt>
          <dd>{hhmm(hourOf(item.at))} · {dayText(item.at)}</dd>
          <dt><Users size={15} aria-label="Đã nộp" /></dt>
          <dd>
            <span>{done}/{total} học viên đã nộp</span>
            <span className="ts-progress" aria-hidden="true">
              <i style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
            </span>
          </dd>
        </dl>

        <div className="ts-detail-actions">
          <Button variant="primary" icon={<ClipboardList size={15} />} onClick={() => onOpenGrading(item)}>
            Mở bài tập &amp; chấm
          </Button>
          <Button variant="outline" icon={<BookOpen size={15} />} onClick={() => onOpenCourse(item)}>
            Mở lộ trình khóa học
          </Button>
        </div>
      </aside>
    )
  }

  const badge = liveBadge(item, now)
  const canJoin = Boolean(item.meetingUrl) && !isCancelled(item) && !isOver(item, now)
  const canAttend = !isCancelled(item) && new Date(item.at) <= now
  const startsIn = isCancelled(item) ? null : startsInText(item, now)

  return (
    <aside className={`sm-card ts-detail ts-detail--accent ts-tone--${tone}`}>
      <div className="ts-detail-top">
        {course}
        <span className={badge.className}>{badge.label}</span>
      </div>
      <h2 className="ts-detail-title">{item.title}</h2>
      {startsIn && <p className="ts-detail-countdown">{startsIn}</p>}

      <dl className="ts-detail-facts">
        <dt><CalendarClock size={15} aria-label="Thời gian" /></dt>
        <dd>
          <span>{hhmm(hourOf(item.at))} – {hhmm(endHourOf(item))} · {dayText(item.at)}</span>
          {item.durationMinutes && <small>{item.durationMinutes} phút</small>}
        </dd>
        {item.meetingUrl && (
          <>
            <dt><Video size={15} aria-label="Phòng học" /></dt>
            <dd>
              <a className="ts-detail-link" href={item.meetingUrl} target="_blank" rel="noopener noreferrer">
                <span>{displayHost(item.meetingUrl)}</span>
                <ExternalLink size={12} aria-hidden="true" />
              </a>
            </dd>
          </>
        )}
      </dl>

      <div className="ts-detail-actions">
        {canJoin && item.meetingUrl && (
          <a className="app-btn app-btn--primary app-btn--md ts-join-link" href={item.meetingUrl} target="_blank" rel="noopener noreferrer">
            <ExternalLink size={15} aria-hidden="true" />
            <span>Vào phòng học</span>
          </a>
        )}
        {canAttend && (
          <Button variant="outline" icon={<UserCheck size={15} />} onClick={() => onAttendance(item)}>
            Điểm danh
          </Button>
        )}
        <Button variant="outline" icon={<BookOpen size={15} />} onClick={() => onOpenCourse(item)}>
          Mở lộ trình khóa học
        </Button>
      </div>

      {upcoming.length > 0 && (
        <div className="ts-detail-next">
          <h3>Tiếp theo trong tuần</h3>
          {upcoming.map(next => (
            <button key={next.refId} type="button" onClick={() => onSelect(next)}>
              <span>{next.title}</span>
              <span>{dayText(next.at)} · {hhmm(hourOf(next.at))}</span>
            </button>
          ))}
        </div>
      )}
    </aside>
  )
}
