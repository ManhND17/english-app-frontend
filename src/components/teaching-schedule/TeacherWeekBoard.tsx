import { useEffect, useState } from 'react'
import { adminTeachingScheduleService } from '../../services/adminTeachingScheduleService'
import type { AgendaItem } from '../../services/teacherDashboardInsightsService'
import type { AdminTeacherLoad } from '../../types'
import { hoursText } from '../../utils/teachingSchedule'
import ScheduleBoard from './ScheduleBoard'
import type { ScheduleView } from './ScheduleToolbar'
import { teacherNameOf } from './teacherName'

interface Props {
  teacher: AdminTeacherLoad
  from: string
  view: ScheduleView
  reloadTick: number
}

export default function TeacherWeekBoard({ teacher, from, view, reloadTick }: Readonly<Props>) {
  const { teacherId } = teacher
  const [items, setItems] = useState<AgendaItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    adminTeachingScheduleService.teacherWeek(teacherId, from)
      .then(result => { if (!cancelled) setItems(result.items) })
      .catch(err => {
        if (cancelled) return
        setItems([])
        setError(err instanceof Error ? err.message : 'Không tải được lịch của giáo viên.')
      })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [teacherId, from, reloadTick])

  return (
    <section className="ats-main" aria-label={`Lịch của ${teacherNameOf(teacher)}`}>
      <header className="ats-main-head">
        <h2>{teacherNameOf(teacher)}</h2>
        <p>
          {teacher.runningCourses} khóa đang chạy · {teacher.sessions} buổi · {hoursText(teacher.minutes)}
          {teacher.clashes > 0 && <strong> · {teacher.clashes} cặp buổi trùng giờ</strong>}
        </p>
      </header>
      {error
        ? <p className="ats-error" role="alert">{error}</p>
        : <ScheduleBoard from={from} items={items} loading={loading} view={view} />}
    </section>
  )
}
