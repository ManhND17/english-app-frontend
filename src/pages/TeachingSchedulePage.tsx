import { useEffect, useMemo, useState } from 'react'
import { Layers } from 'lucide-react'
import MessageComponent from '../components/MessageComponent'
import SelectMenu from '../components/common/SelectMenu'
import ScheduleBoard from '../components/teaching-schedule/ScheduleBoard'
import ScheduleToolbar, { type ScheduleView } from '../components/teaching-schedule/ScheduleToolbar'
import { courseService } from '../services/courseService'
import { teacherDashboardInsights, type DashboardCourse, type WeekScheduleData } from '../services/teacherDashboardInsightsService'
import type { Course } from '../types'
import { todayKey } from '../utils/dateRange'
import { hoursText, isCancelled, isLive, mondayOf } from '../utils/teachingSchedule'

const COURSE_PAGE_SIZE = 100

export default function TeachingSchedulePage() {
  const [from, setFrom] = useState(() => mondayOf(todayKey()))
  const [courseId, setCourseId] = useState<DashboardCourse>('')
  const [courses, setCourses] = useState<Course[]>([])
  const [data, setData] = useState<WeekScheduleData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [view, setView] = useState<ScheduleView>('week')
  const [reloadTick, setReloadTick] = useState(0)

  useEffect(() => {
    let cancelled = false
    courseService.listForTeacher({ page: 0, size: COURSE_PAGE_SIZE })
      .then(page => { if (!cancelled) setCourses(page.content) })
      .catch(() => { if (!cancelled) setCourses([]) })
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    teacherDashboardInsights.schedule(from, courseId)
      .then(result => { if (!cancelled) setData(result) })
      .catch(err => {
        if (cancelled) return
        setData(null)
        setError(err instanceof Error ? err.message : 'Không tải được lịch giảng dạy.')
      })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [from, courseId, reloadTick])

  const items = useMemo(() => data?.items ?? [], [data])
  const lives = items.filter(item => isLive(item) && !isCancelled(item))
  const minutes = lives.reduce((sum, item) => sum + (item.durationMinutes ?? 0), 0)

  return (
    <div className="sm-page ts-page">
      <MessageComponent type="error" message={error} onClose={() => setError('')} />

      <section className="sm-card ts-card">
        <ScheduleToolbar from={from} view={view} loading={loading} onFromChange={setFrom} onViewChange={setView}
          onRefresh={() => setReloadTick(value => value + 1)}>
          {!loading && lives.length > 0 && <span className="ts-total">{lives.length} buổi · {hoursText(minutes)}</span>}
          {courses.length > 1 && (
            <div className="ts-course-filter">
              <SelectMenu block label="Lọc theo khóa học" emptyOption="Tất cả khóa học" icon={<Layers size={15} />}
                options={courses.map(course => ({ value: course.id, label: course.name }))} value={courseId} onChange={setCourseId} />
            </div>
          )}
        </ScheduleToolbar>
        <ScheduleBoard from={from} items={items} loading={loading} view={view} />
      </section>
    </div>
  )
}
