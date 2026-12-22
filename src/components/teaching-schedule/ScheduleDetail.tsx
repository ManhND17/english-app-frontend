import { BookOpen, CalendarClock, ClipboardList, ExternalLink, UserCheck, Users } from 'lucide-react'
import Button from '../common/Button'
import type { AgendaItem } from '../../services/teacherDashboardInsightsService'
import { dayKeyOf, isCancelled, isLive, isOver } from '../../utils/teachingSchedule'
import { dayText, statusOf, timeText } from './scheduleLabels'

export interface ScheduleDetailProps {
  item: AgendaItem
  now: Date
  onOpenCourse: (item: AgendaItem) => void
  onOpenGrading: (item: AgendaItem) => void
  onAttendance: (item: AgendaItem) => void
}

export default function ScheduleDetail({ item, now, onOpenCourse, onOpenGrading, onAttendance }: Readonly<ScheduleDetailProps>) {
  const live = isLive(item)
  const status = statusOf(item, now)
  const canJoin = live && Boolean(item.meetingUrl) && !isCancelled(item) && !isOver(item, now)
  const canAttend = live && !isCancelled(item) && new Date(item.at) <= now
  const total = item.total ?? 0
  const done = item.done ?? 0

  return (
    <div className="ts-detail">
      <span className={status.className}>{status.label}</span>
      <div>
        <h3 className="ts-detail-title">{item.title}</h3>
        <p className="ts-detail-course">{item.courseName ?? 'Khóa học'}</p>
      </div>

      <ul className="ts-detail-facts">
        <li>
          <CalendarClock size={16} aria-hidden="true" />
          <span>{timeText(item)} · {dayText(dayKeyOf(item.at))}</span>
        </li>
        {!live && (
          <li>
            <Users size={16} aria-hidden="true" />
            <span>{done}/{total} học viên đã nộp</span>
          </li>
        )}
      </ul>

      <div className="ts-detail-actions">
        {canJoin && item.meetingUrl && (
          <a className="app-btn app-btn--primary app-btn--md" href={item.meetingUrl} target="_blank" rel="noopener noreferrer">
            <ExternalLink size={15} aria-hidden="true" />
            <span>Vào phòng học</span>
          </a>
        )}
        {canAttend && (
          <Button variant={canJoin ? 'outline' : 'primary'} icon={<UserCheck size={15} />} onClick={() => onAttendance(item)}>Điểm danh</Button>
        )}
        {!live && (
          <Button variant="primary" icon={<ClipboardList size={15} />} onClick={() => onOpenGrading(item)}>Xem bài nộp</Button>
        )}
        <Button variant="outline" icon={<BookOpen size={15} />} onClick={() => onOpenCourse(item)}>Mở lộ trình khóa học</Button>
      </div>
    </div>
  )
}
