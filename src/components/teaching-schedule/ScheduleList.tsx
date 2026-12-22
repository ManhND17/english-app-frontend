import { ClipboardList } from 'lucide-react'
import EmptyIllustration from '../common/EmptyIllustration'
import type { AgendaItem } from '../../services/teacherDashboardInsightsService'
import { addDays, todayKey } from '../../utils/dateRange'
import { dayKeyOf, isLive, type CourseTone } from '../../utils/teachingSchedule'
import { dayText, itemKey, statusOf, timeText } from './scheduleLabels'

export interface ScheduleListProps {
  from: string
  items: AgendaItem[]
  tones: Map<number, CourseTone>
  clashes: Set<number>
  now: Date
  onOpen: (items: AgendaItem[]) => void
}

export default function ScheduleList({ from, items, tones, clashes, now, onOpen }: Readonly<ScheduleListProps>) {
  const today = todayKey()
  const days = Array.from({ length: 7 }, (_, index) => addDays(from, index))
    .map(day => {
      const dayItems = items.filter(item => dayKeyOf(item.at) === day)
      return { day, lives: dayItems.filter(isLive), deadlines: dayItems.filter(item => !isLive(item)) }
    })
    .filter(({ lives, deadlines }) => lives.length + deadlines.length > 0)

  return (
    <div className="ts-list">
      {days.length === 0 && (
        <div className="ts-empty">
          <EmptyIllustration />
          <strong>Tuần này chưa có lịch giảng dạy</strong>
          <span>Buổi trực tuyến và hạn nộp chỉ hiện khi tuần học đã được xuất bản.</span>
        </div>
      )}
      {days.map(({ day, lives, deadlines }) => (
        <section key={day} className={`ts-list-day${day === today ? ' is-today' : ''}`}>
          <h3>{day === today ? `Hôm nay, ${dayText(day)}` : dayText(day)}</h3>
          <div>
            {lives.map(item => {
              const status = statusOf(item, now)
              return (
                <button key={itemKey(item)} type="button" className={`ts-list-row ts-tone--${tones.get(item.courseId) ?? 'brand'}`} onClick={() => onOpen([item])}>
                  <span className="ts-list-time">{timeText(item)}</span>
                  <span className="ts-list-main">
                    <b>{item.courseName ?? item.title}</b>
                    {item.courseName && <small>{item.title}</small>}
                  </span>
                  {clashes.has(item.refId)
                    ? <span className="ts-badge ts-badge--clash">Trùng giờ</span>
                    : <span className={status.className}>{status.label}</span>}
                </button>
              )
            })}
            {deadlines.length > 0 && (
              <button type="button" className="ts-list-due" onClick={() => onOpen(deadlines)}>
                <ClipboardList size={14} aria-hidden="true" />
                {deadlines.length} hạn nộp
              </button>
            )}
          </div>
        </section>
      ))}
    </div>
  )
}
