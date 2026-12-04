import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CalendarDays, ChevronLeft, ChevronRight, Layers, List, RefreshCw } from 'lucide-react'
import MessageComponent from '../components/MessageComponent'
import Button from '../components/common/Button'
import SelectMenu from '../components/common/SelectMenu'
import { LiveAttendanceModal } from '../components/courses/LiveAttendanceModal'
import PanelSkeleton from '../components/teacher-overview/PanelSkeleton'
import ScheduleDetail from '../components/teaching-schedule/ScheduleDetail'
import ScheduleList from '../components/teaching-schedule/ScheduleList'
import WeekCalendar, { itemKey } from '../components/teaching-schedule/WeekCalendar'
import { courseService } from '../services/courseService'
import {
  teacherDashboardInsights, type AgendaItem, type DashboardCourse, type WeekScheduleData,
} from '../services/teacherDashboardInsightsService'
import type { Course } from '../types'
import { addDays, fromKey, todayKey } from '../utils/dateRange'
import { isCancelled, isHappeningNow, isLive, isOver, mondayOf, toneMap } from '../utils/teachingSchedule'

type View = 'week' | 'list'

const COURSE_PAGE_SIZE = 100

const rangeText = (from: string) => {
  const start = fromKey(from)
  const end = fromKey(addDays(from, 6))
  const dm = (date: Date) => `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}`
  return `${dm(start)} – ${dm(end)}/${end.getFullYear()}`
}

export default function TeachingSchedulePage() {
  const navigate = useNavigate()
  const currentMonday = mondayOf(todayKey())
  const [from, setFrom] = useState(currentMonday)
  const [courseId, setCourseId] = useState<DashboardCourse>('')
  const [courses, setCourses] = useState<Course[]>([])
  const [data, setData] = useState<WeekScheduleData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [view, setView] = useState<View>('week')
  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  const [attendanceFor, setAttendanceFor] = useState<AgendaItem | null>(null)
  const [reloadTick, setReloadTick] = useState(0)
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000)
    return () => window.clearInterval(timer)
  }, [])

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

  const items = data?.items ?? []
  const tones = useMemo(() => toneMap([...courses.map(course => course.id), ...items.map(item => item.courseId)]), [courses, items])

  const summary = useMemo(() => {
    const lives = items.filter(isLive)
    const activeLives = lives.filter(item => !isCancelled(item))
    const minutes = activeLives.reduce((sum, item) => sum + (item.durationMinutes ?? 0), 0)
    const next = activeLives.find(item => !isOver(item, now)) ?? null
    return {
      lives: activeLives.length,
      hours: (minutes / 60).toLocaleString('vi-VN', { maximumFractionDigits: 1 }),
      deadlines: items.filter(item => !isLive(item)).length,
      next,
    }
  }, [items, now])

  const selected = items.find(item => itemKey(item) === selectedKey)
    ?? items.find(item => isHappeningNow(item, now))
    ?? summary.next
    ?? items[0]
    ?? null

  const upcoming = items
    .filter(item => isLive(item) && !isCancelled(item) && !isOver(item, now) && item !== selected)
    .slice(0, 3)

  const courseEntries = useMemo(() => {
    const names = new Map(courses.map(course => [course.id, course.name]))
    items.forEach(item => { if (item.courseName) names.set(item.courseId, item.courseName) })
    return [...names.entries()]
  }, [courses, items])

  const select = (item: AgendaItem) => setSelectedKey(itemKey(item))
  const isCurrentWeek = from === currentMonday

  return (
    <div className="sm-page ts-page">
      <MessageComponent type="error" message={error} onClose={() => setError('')} />

      <div className="sm-card ts-toolbar-card">
        <div className="ts-toolbar-left">
          <div className="ts-week-nav">
            <Button
              variant="outline"
              size="icon"
              aria-label="Tuần trước"
              title="Tuần trước"
              onClick={() => setFrom(addDays(from, -7))}
            >
              <ChevronLeft size={16} />
            </Button>
            <span className="ts-week-label">{rangeText(from)}</span>
            <Button
              variant="outline"
              size="icon"
              aria-label="Tuần sau"
              title="Tuần sau"
              onClick={() => setFrom(addDays(from, 7))}
            >
              <ChevronRight size={16} />
            </Button>
          </div>

          <Button
            variant="outline"
            size="sm"
            disabled={isCurrentWeek}
            onClick={() => setFrom(currentMonday)}
          >
            Tuần này
          </Button>

          <div className="ts-course-filter">
            <SelectMenu
              block
              label="Lọc theo khóa học"
              emptyOption="Tất cả khóa học"
              icon={<Layers size={15} />}
              options={courses.map(course => ({ value: course.id, label: course.name }))}
              value={courseId}
              onChange={setCourseId}
            />
          </div>
        </div>

        <div className="ts-toolbar-right">
          {!loading && (
            <div className="ts-summary-pills" aria-label="Tóm tắt tuần">
              <span className="ts-summary-pill"><b>{summary.lives}</b> buổi live</span>
              {summary.lives > 0 && <span className="ts-summary-pill"><b>{summary.hours}</b> giờ</span>}
              {summary.deadlines > 0 && <span className="ts-summary-pill ts-summary-pill--due"><b>{summary.deadlines}</b> hạn nộp</span>}
            </div>
          )}

          <div className="ts-view-switch" role="group" aria-label="Kiểu hiển thị">
            <button
              type="button"
              className={view === 'week' ? 'is-active' : undefined}
              aria-pressed={view === 'week'}
              onClick={() => setView('week')}
            >
              <CalendarDays size={14} aria-hidden="true" />
              <span>Tuần</span>
            </button>
            <button
              type="button"
              className={view === 'list' ? 'is-active' : undefined}
              aria-pressed={view === 'list'}
              onClick={() => setView('list')}
            >
              <List size={14} aria-hidden="true" />
              <span>Danh sách</span>
            </button>
          </div>

          <Button
            variant="outline"
            size="icon"
            title="Làm mới"
            aria-label="Làm mới lịch giảng dạy"
            disabled={loading}
            onClick={() => setReloadTick(value => value + 1)}
          >
            <RefreshCw size={15} className={loading ? 'cm-spin' : ''} />
          </Button>
        </div>
      </div>

      {courseEntries.length > 1 && (
        <div className="ts-legend" role="group" aria-label="Chọn nhanh khóa học">
          {courseEntries.map(([id, name]) => {
            const active = courseId === id
            return (
              <button
                key={id}
                type="button"
                className={`ts-legend-chip${active ? ' is-active' : ''}`}
                aria-pressed={active}
                onClick={() => setCourseId(active ? '' : id)}
              >
                <i className={`ts-dot ts-tone--${tones.get(id) ?? 'brand'}`} aria-hidden="true" />
                <span>{name}</span>
              </button>
            )
          })}
        </div>
      )}

      <div className="ts-board">
        <section className={`sm-card ts-board-main ts-view--${view}`}>
          {loading ? <PanelSkeleton rows={8} tall /> : (
            <>
              <WeekCalendar
                from={from}
                items={items}
                tones={tones}
                selectedKey={selected ? itemKey(selected) : null}
                now={now}
                onSelect={select}
              />
              <ScheduleList
                from={from}
                items={items}
                tones={tones}
                selectedKey={selected ? itemKey(selected) : null}
                now={now}
                onSelect={select}
              />
            </>
          )}
        </section>

        <ScheduleDetail
          item={loading ? null : selected}
          upcoming={upcoming}
          tone={(selected && tones.get(selected.courseId)) || 'brand'}
          now={now}
          onSelect={select}
          onOpenCourse={item => navigate(`/courses/${item.courseId}/syllabus`)}
          onOpenGrading={item => navigate(`/courses/${item.courseId}/grading?assignmentId=${item.refId}`)}
          onAttendance={setAttendanceFor}
        />
      </div>

      {attendanceFor && (
        <LiveAttendanceModal
          courseId={attendanceFor.courseId}
          activityId={attendanceFor.refId}
          activityTitle={attendanceFor.title}
          onClose={() => setAttendanceFor(null)}
        />
      )}
    </div>
  )
}
