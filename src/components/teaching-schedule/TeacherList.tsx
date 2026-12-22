import { useMemo, useState } from 'react'
import { AlertTriangle, Search } from 'lucide-react'
import PanelSkeleton from '../teacher-overview/PanelSkeleton'
import type { AdminTeacherLoad } from '../../types'
import { hoursText } from '../../utils/teachingSchedule'
import { DAY_LABELS } from '../courses/weeklyPlanDisplay'
import { teacherNameOf } from './teacherName'

type Filter = 'all' | 'clash' | 'free'

interface Props {
  teachers: AdminTeacherLoad[]
  loading: boolean
  selectedId: number | null
  onSelect: (teacher: AdminTeacherLoad) => void
}

const EMPTY_TEXT: Record<Filter, string> = {
  all: 'Không tìm thấy giáo viên.',
  clash: 'Tuần này không ai bị trùng giờ.',
  free: 'Mọi giáo viên đều đã có buổi dạy.',
}

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(-2).map(part => part[0]).join('').toUpperCase()

const matches = (teacher: AdminTeacherLoad, filter: Filter) =>
  filter === 'all' || (filter === 'clash' ? teacher.clashes > 0 : teacher.sessions === 0)

const daysText = (teacher: AdminTeacherLoad) => {
  const busy = teacher.days.map((day, index) => (day.sessions > 0 ? `${DAY_LABELS[index]}: ${day.sessions} buổi` : '')).filter(Boolean)
  return busy.length > 0 ? busy.join(', ') : 'Chưa có buổi nào trong tuần'
}

export default function TeacherList({ teachers, loading, selectedId, onSelect }: Readonly<Props>) {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<Filter>('all')

  const filters: Array<{ key: Filter; label: string }> = [
    { key: 'all', label: 'Tất cả' },
    { key: 'clash', label: 'Trùng giờ' },
    { key: 'free', label: 'Còn trống' },
  ]

  const rows = useMemo(() => {
    const keyword = search.trim().toLowerCase()
    return teachers.filter(teacher => matches(teacher, filter)
      && (!keyword || teacherNameOf(teacher).toLowerCase().includes(keyword) || teacher.email.toLowerCase().includes(keyword)))
  }, [teachers, search, filter])

  return (
    <aside className="ats-list" aria-label="Giáo viên">
      <div className="ats-list-head">
        <label className="sm-search-wrap">
          <Search size={15} />
          <input value={search} onChange={event => setSearch(event.target.value)} placeholder="Tìm giáo viên..." aria-label="Tìm giáo viên" />
        </label>
        <div className="ats-filters" role="group" aria-label="Lọc giáo viên">
          {filters.map(option => (
            <button key={option.key} type="button" className={filter === option.key ? 'is-active' : undefined}
              aria-pressed={filter === option.key} onClick={() => setFilter(option.key)}>
              {option.label} <b>{loading ? '–' : teachers.filter(teacher => matches(teacher, option.key)).length}</b>
            </button>
          ))}
        </div>
      </div>

      {loading ? <PanelSkeleton rows={6} /> : (
        <ul className="ats-rows scroll-area scroll-area--vertical">
          {rows.length === 0 && <li className="ats-rows-empty">{EMPTY_TEXT[filter]}</li>}
          {rows.map(teacher => {
            const name = teacherNameOf(teacher)
            const selected = teacher.teacherId === selectedId
            return (
              <li key={teacher.teacherId}>
                <button type="button" className={`ats-row${selected ? ' is-selected' : ''}`} aria-pressed={selected} onClick={() => onSelect(teacher)}>
                  {teacher.avatarUrl
                    ? <img src={teacher.avatarUrl} alt="" className="ats-avatar" />
                    : <span className="ats-avatar" aria-hidden="true">{initials(name)}</span>}
                  <span className="ats-row-main">
                    <b title={teacher.email}>{name}</b>
                    <small>{teacher.sessions > 0 ? `${teacher.sessions} buổi · ${hoursText(teacher.minutes)}` : 'Còn trống cả tuần'}</small>
                  </span>
                  {teacher.clashes > 0 && (
                    <span className="ats-clash" title="Có buổi trùng giờ"><AlertTriangle size={14} aria-label="Trùng giờ" /></span>
                  )}
                  <span className="ats-week" title={daysText(teacher)} role="img" aria-label={daysText(teacher)}>
                    {teacher.days.map(day => <i key={day.date} className={day.sessions > 0 ? 'is-busy' : undefined} />)}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </aside>
  )
}
