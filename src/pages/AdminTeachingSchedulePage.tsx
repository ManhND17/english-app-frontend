import { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, ArrowDownUp, CalendarCheck2, ChevronLeft, ChevronRight, Clock, RefreshCw, Search, UserCheck } from 'lucide-react'
import MessageComponent from '../components/MessageComponent'
import Button from '../components/common/Button'
import KpiCard from '../components/common/KpiCard'
import SelectMenu from '../components/common/SelectMenu'
import PanelSkeleton from '../components/teacher-overview/PanelSkeleton'
import TeacherLoadTable from '../components/teaching-schedule/TeacherLoadTable'
import TeacherWeekBoard from '../components/teaching-schedule/TeacherWeekBoard'
import { adminTeachingScheduleService } from '../services/adminTeachingScheduleService'
import type { AdminTeacherLoad, AdminTeachingWeek } from '../types'
import { addDays, fromKey, todayKey } from '../utils/dateRange'
import { hoursText, mondayOf } from '../utils/teachingSchedule'

type Filter = 'all' | 'clash' | 'free'
type Sort = 'load' | 'light' | 'name'

const FILTERS: Array<{ key: Filter; label: string }> = [
  { key: 'all', label: 'Tất cả' },
  { key: 'clash', label: 'Bị trùng lịch' },
  { key: 'free', label: 'Chưa có buổi nào' },
]

const SORTS: Array<{ value: Sort; label: string }> = [
  { value: 'load', label: 'Nhiều giờ dạy nhất' },
  { value: 'light', label: 'Ít giờ dạy nhất' },
  { value: 'name', label: 'Tên A–Z' },
]

const EMPTY_TEXT: Record<Filter, string> = {
  all: 'Không có giáo viên nào khớp với từ khóa.',
  clash: 'Tuần này không giáo viên nào bị trùng lịch.',
  free: 'Mọi giáo viên đều đã có buổi dạy trong tuần.',
}

const nameOf = (teacher: AdminTeacherLoad) => teacher.fullName?.trim() || teacher.email

const rangeText = (from: string) => {
  const start = fromKey(from)
  const end = fromKey(addDays(from, 6))
  const dm = (date: Date) => `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}`
  return `${dm(start)} – ${dm(end)}/${end.getFullYear()}`
}

function sortTeachers(rows: AdminTeacherLoad[], sort: Sort) {
  const byName = (a: AdminTeacherLoad, b: AdminTeacherLoad) => nameOf(a).localeCompare(nameOf(b), 'vi')
  if (sort === 'name') return [...rows].sort(byName)
  const direction = sort === 'load' ? -1 : 1
  return [...rows].sort((a, b) => (a.minutes - b.minutes) * direction || byName(a, b))
}

function pickDefault(rows: AdminTeacherLoad[]) {
  return rows.find(row => row.clashes > 0) ?? [...rows].sort((a, b) => b.minutes - a.minutes)[0] ?? null
}

export default function AdminTeachingSchedulePage() {
  const currentMonday = mondayOf(todayKey())
  const [from, setFrom] = useState(currentMonday)
  const [data, setData] = useState<AdminTeachingWeek | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [sort, setSort] = useState<Sort>('load')
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [reloadTick, setReloadTick] = useState(0)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    adminTeachingScheduleService.week(from)
      .then(result => { if (!cancelled) setData(result) })
      .catch(err => {
        if (cancelled) return
        setData(null)
        setError(err instanceof Error ? err.message : 'Không tải được lịch giảng dạy.')
      })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [from, reloadTick])

  const teachers = useMemo(() => data?.teachers ?? [], [data])

  const summary = useMemo(() => {
    const busy = teachers.filter(teacher => teacher.sessions > 0)
    return {
      total: teachers.length,
      busy: busy.length,
      free: teachers.length - busy.length,
      sessions: teachers.reduce((sum, teacher) => sum + teacher.sessions, 0),
      minutes: teachers.reduce((sum, teacher) => sum + teacher.minutes, 0),
      clashes: teachers.reduce((sum, teacher) => sum + teacher.clashes, 0),
      clashTeachers: teachers.filter(teacher => teacher.clashes > 0).length,
    }
  }, [teachers])

  const rows = useMemo(() => {
    const keyword = search.trim().toLowerCase()
    const matched = teachers.filter(teacher => {
      if (filter === 'clash' && teacher.clashes === 0) return false
      if (filter === 'free' && teacher.sessions > 0) return false
      return !keyword || nameOf(teacher).toLowerCase().includes(keyword) || teacher.email.toLowerCase().includes(keyword)
    })
    return sortTeachers(matched, sort)
  }, [teachers, search, filter, sort])

  const selected = teachers.find(teacher => teacher.teacherId === selectedId) ?? pickDefault(teachers)
  const isCurrentWeek = from === currentMonday

  return (
    <div className="sm-page ts-page ats-page">
      <MessageComponent type="error" message={error} onClose={() => setError('')} />

      <div className="sm-card ts-toolbar-card">
        <div className="ts-toolbar-left">
          <div className="ts-week-nav">
            <Button variant="outline" size="icon" aria-label="Tuần trước" title="Tuần trước" onClick={() => setFrom(addDays(from, -7))}>
              <ChevronLeft size={16} />
            </Button>
            <span className="ts-week-label">{rangeText(from)}</span>
            <Button variant="outline" size="icon" aria-label="Tuần sau" title="Tuần sau" onClick={() => setFrom(addDays(from, 7))}>
              <ChevronRight size={16} />
            </Button>
          </div>
          <Button variant="outline" size="sm" disabled={isCurrentWeek} onClick={() => setFrom(currentMonday)}>Tuần này</Button>
        </div>
        <div className="ts-toolbar-right">
          <Button variant="outline" size="icon" title="Làm mới" aria-label="Làm mới lịch giảng dạy" disabled={loading}
            onClick={() => setReloadTick(value => value + 1)}>
            <RefreshCw size={15} className={loading ? 'cm-spin' : ''} />
          </Button>
        </div>
      </div>

      <div className="sm-kpi-grid">
        <KpiCard icon={<UserCheck size={18} />} label="Giáo viên có lịch dạy" value={loading ? '—' : `${summary.busy}/${summary.total}`}
          sub="Có ít nhất một buổi trực tuyến trong tuần"
          progress={summary.total ? (summary.busy / summary.total) * 100 : undefined} />
        <KpiCard icon={<CalendarCheck2 size={18} />} label="Buổi trực tuyến" value={loading ? '—' : String(summary.sessions)}
          sub={`Tổng ${hoursText(summary.minutes)} dạy, không tính buổi đã hủy`} />
        <KpiCard icon={<Clock size={18} />} label="Giáo viên còn trống" value={loading ? '—' : String(summary.free)}
          sub="Chưa có buổi nào, có thể nhận thêm lớp" onClick={summary.free ? () => setFilter('free') : undefined} />
        <KpiCard icon={<AlertTriangle size={18} />} label="Trùng lịch" value={loading ? '—' : String(summary.clashes)}
          sub={summary.clashes ? `${summary.clashTeachers} giáo viên có buổi chồng giờ` : 'Không có buổi nào chồng giờ'}
          badge={summary.clashes ? 'Cần xử lý' : undefined} badgeTone="warn"
          onClick={summary.clashes ? () => setFilter('clash') : undefined} />
      </div>

      <section className="sm-card sm-list-card">
        <div className="ats-section-head">
          <div>
            <h2>Tải giảng dạy theo giáo viên</h2>
            <p>Số buổi và số giờ dạy từng ngày; bấm vào một giáo viên để xem chi tiết lịch bên dưới.</p>
          </div>
        </div>
        <div className="sm-list-toolbar">
          <div className="sm-toolbar-filters">
            <label className="sm-search-wrap">
              <Search size={15} />
              <input value={search} onChange={event => setSearch(event.target.value)} placeholder="Tìm theo tên hoặc email..."
                aria-label="Tìm giáo viên" />
            </label>
            <div className="ts-view-switch ats-filter" role="group" aria-label="Lọc giáo viên">
              {FILTERS.map(option => (
                <button key={option.key} type="button" className={filter === option.key ? 'is-active' : undefined}
                  aria-pressed={filter === option.key} onClick={() => setFilter(option.key)}>
                  {option.label}
                </button>
              ))}
            </div>
          </div>
          <div className="sm-list-actions ats-sort">
            <SelectMenu<Sort> label="Sắp xếp" icon={<ArrowDownUp size={15} />} options={SORTS} value={sort}
              onChange={value => setSort(value || 'load')} />
          </div>
        </div>

        {loading ? <PanelSkeleton rows={6} /> : (
          <TeacherLoadTable rows={rows} selectedId={selected?.teacherId ?? null}
            emptyText={teachers.length === 0 ? 'Hệ thống chưa có giáo viên nào đang hoạt động.' : EMPTY_TEXT[filter]}
            onSelect={teacher => setSelectedId(teacher.teacherId)} />
        )}
      </section>

      {!loading && selected && (
        <TeacherWeekBoard key={selected.teacherId} teacherId={selected.teacherId} teacherName={nameOf(selected)} from={from}
          reloadTick={reloadTick} />
      )}
    </div>
  )
}
