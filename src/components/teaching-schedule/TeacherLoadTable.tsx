import { AlertTriangle } from 'lucide-react'
import EmptyIllustration from '../common/EmptyIllustration'
import ScrollArea from '../common/ScrollArea'
import type { AdminTeacherLoad } from '../../types'
import { fromKey, todayKey } from '../../utils/dateRange'
import { hoursText } from '../../utils/teachingSchedule'

interface Props {
  rows: AdminTeacherLoad[]
  selectedId: number | null
  emptyText: string
  onSelect: (teacher: AdminTeacherLoad) => void
}

const DAY_SHORT = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']

const heatLevel = (minutes: number) => {
  if (minutes === 0) return 0
  if (minutes <= 60) return 1
  if (minutes <= 120) return 2
  if (minutes <= 240) return 3
  return 4
}

const dayMonth = (key: string) => {
  const date = fromKey(key)
  return `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}`
}

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(-2).map(part => part[0]).join('').toUpperCase()

export default function TeacherLoadTable({ rows, selectedId, emptyText, onSelect }: Readonly<Props>) {
  if (rows.length === 0) {
    return (
      <div className="ats-empty">
        <EmptyIllustration />
        <p>{emptyText}</p>
      </div>
    )
  }

  const today = todayKey()
  const days = rows[0].days

  return (
    <ScrollArea direction="horizontal" className="sm-table-wrap">
      <table className="sm-table ats-table">
        <thead>
          <tr>
            <th scope="col">Giáo viên</th>
            <th scope="col" className="ats-num">Khóa đang chạy</th>
            {days.map((day, index) => (
              <th key={day.date} scope="col" className={`ats-day-head${day.date === today ? ' is-today' : ''}`}>
                <span>{DAY_SHORT[index]}</span>
                <small>{dayMonth(day.date)}</small>
              </th>
            ))}
            <th scope="col" className="ats-num">Tổng tuần</th>
            <th scope="col">Trùng lịch</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(teacher => {
            const name = teacher.fullName?.trim() || teacher.email
            const selected = teacher.teacherId === selectedId
            return (
              <tr key={teacher.teacherId} className={selected ? 'is-selected' : undefined} onClick={() => onSelect(teacher)}>
                <td>
                  <button type="button" className="ats-teacher" aria-pressed={selected} onClick={event => { event.stopPropagation(); onSelect(teacher) }}>
                    {teacher.avatarUrl
                      ? <img src={teacher.avatarUrl} alt="" className="ats-avatar" />
                      : <span className="ats-avatar" aria-hidden="true">{initials(name)}</span>}
                    <span className="ats-teacher-text">
                      <b>{name}</b>
                      <small>{teacher.email}</small>
                    </span>
                  </button>
                </td>
                <td className="ats-num">{teacher.runningCourses}</td>
                {teacher.days.map(day => (
                  <td key={day.date} className="ats-day-cell">
                    {day.sessions > 0 ? (
                      <span className={`ats-heat ats-heat--${heatLevel(day.minutes)}`}
                        title={`${day.sessions} buổi · ${hoursText(day.minutes)}`}>
                        <b>{day.sessions}</b>
                        <small>{hoursText(day.minutes)}</small>
                      </span>
                    ) : <span className="ats-heat ats-heat--0" aria-label="Trống">–</span>}
                  </td>
                ))}
                <td className="ats-num">
                  <b>{teacher.sessions} buổi</b>
                  <small className="ats-sub">{hoursText(teacher.minutes)}</small>
                </td>
                <td>
                  {teacher.clashes > 0
                    ? <span className="ats-clash"><AlertTriangle size={13} aria-hidden="true" />{teacher.clashes} cặp</span>
                    : <span className="ats-ok">Không</span>}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </ScrollArea>
  )
}
