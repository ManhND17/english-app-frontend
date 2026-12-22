import { useEffect, useMemo, useState } from 'react'
import MessageComponent from '../components/MessageComponent'
import ScheduleToolbar, { type ScheduleView } from '../components/teaching-schedule/ScheduleToolbar'
import TeacherList from '../components/teaching-schedule/TeacherList'
import TeacherWeekBoard from '../components/teaching-schedule/TeacherWeekBoard'
import { teacherNameOf } from '../components/teaching-schedule/teacherName'
import { adminTeachingScheduleService } from '../services/adminTeachingScheduleService'
import type { AdminTeacherLoad, AdminTeachingWeek } from '../types'
import { todayKey } from '../utils/dateRange'
import { mondayOf } from '../utils/teachingSchedule'

/** Clashes first because they need action, then the busiest teachers. */
const byUrgency = (a: AdminTeacherLoad, b: AdminTeacherLoad) =>
  b.clashes - a.clashes || b.minutes - a.minutes || teacherNameOf(a).localeCompare(teacherNameOf(b), 'vi')

export default function AdminTeachingSchedulePage() {
  const [from, setFrom] = useState(() => mondayOf(todayKey()))
  const [data, setData] = useState<AdminTeachingWeek | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [view, setView] = useState<ScheduleView>('week')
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

  const teachers = useMemo(() => [...(data?.teachers ?? [])].sort(byUrgency), [data])
  const selected = teachers.find(teacher => teacher.teacherId === selectedId) ?? teachers[0] ?? null

  return (
    <div className="sm-page ts-page">
      <MessageComponent type="error" message={error} onClose={() => setError('')} />

      <section className="sm-card ts-card">
        <ScheduleToolbar from={from} view={view} loading={loading} onFromChange={setFrom} onViewChange={setView}
          onRefresh={() => setReloadTick(value => value + 1)} />
        <div className="ats-layout">
          <TeacherList teachers={teachers} loading={loading && !data} selectedId={selected?.teacherId ?? null}
            onSelect={teacher => setSelectedId(teacher.teacherId)} />
          {selected
            ? <TeacherWeekBoard key={selected.teacherId} teacher={selected} from={from} view={view} reloadTick={reloadTick} />
            : <p className="ats-none">{loading ? 'Đang tải lịch…' : 'Chưa có giáo viên nào đang hoạt động.'}</p>}
        </div>
      </section>
    </div>
  )
}
