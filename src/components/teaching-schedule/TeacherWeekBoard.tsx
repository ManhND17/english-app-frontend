import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CalendarDays, List } from 'lucide-react'
import { LiveAttendanceModal } from '../courses/LiveAttendanceModal'
import PanelSkeleton from '../teacher-overview/PanelSkeleton'
import ScheduleDetail from './ScheduleDetail'
import ScheduleList from './ScheduleList'
import WeekCalendar, { itemKey } from './WeekCalendar'
import { adminTeachingScheduleService } from '../../services/adminTeachingScheduleService'
import type { AgendaItem } from '../../services/teacherDashboardInsightsService'
import { isCancelled, isHappeningNow, isLive, isOver, toneMap } from '../../utils/teachingSchedule'

interface Props {
  teacherId: number
  teacherName: string
  from: string
  reloadTick: number
}

type View = 'week' | 'list'

export default function TeacherWeekBoard({ teacherId, teacherName, from, reloadTick }: Readonly<Props>) {
  const navigate = useNavigate()
  const [items, setItems] = useState<AgendaItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [view, setView] = useState<View>('week')
  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  const [attendanceFor, setAttendanceFor] = useState<AgendaItem | null>(null)
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    setSelectedKey(null)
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

  const tones = useMemo(() => toneMap(items.map(item => item.courseId)), [items])
  const courses = useMemo(() => {
    const names = new Map<number, string>()
    items.forEach(item => { if (item.courseName) names.set(item.courseId, item.courseName) })
    return [...names.entries()]
  }, [items])

  const next = items.find(item => isLive(item) && !isCancelled(item) && !isOver(item, now)) ?? null
  const selected = items.find(item => itemKey(item) === selectedKey)
    ?? items.find(item => isHappeningNow(item, now))
    ?? next
    ?? items[0]
    ?? null
  const upcoming = items
    .filter(item => isLive(item) && !isCancelled(item) && !isOver(item, now) && item !== selected)
    .slice(0, 3)
  const select = (item: AgendaItem) => setSelectedKey(itemKey(item))

  return (
    <section className="ats-teacher-week" aria-label={`Lịch của ${teacherName}`}>
      <div className="ats-section-head">
        <div>
          <h2>Lịch của {teacherName}</h2>
          <p>Buổi trực tuyến và hạn nộp bài trong tuần, ở mọi khóa giáo viên phụ trách.</p>
        </div>
        <div className="ts-view-switch" role="group" aria-label="Kiểu hiển thị">
          <button type="button" className={view === 'week' ? 'is-active' : undefined} aria-pressed={view === 'week'}
            onClick={() => setView('week')}>
            <CalendarDays size={14} aria-hidden="true" />
            <span>Tuần</span>
          </button>
          <button type="button" className={view === 'list' ? 'is-active' : undefined} aria-pressed={view === 'list'}
            onClick={() => setView('list')}>
            <List size={14} aria-hidden="true" />
            <span>Danh sách</span>
          </button>
        </div>
      </div>

      {courses.length > 0 && (
        <div className="ts-legend" aria-label="Khóa học trong tuần">
          {courses.map(([id, name]) => (
            <span key={id} className="ts-legend-chip">
              <i className={`ts-dot ts-tone--${tones.get(id) ?? 'brand'}`} aria-hidden="true" />
              <span>{name}</span>
            </span>
          ))}
        </div>
      )}

      {error && <p className="ats-error" role="alert">{error}</p>}

      <div className="ts-board">
        <section className={`sm-card ts-board-main ts-view--${view}`}>
          {loading ? <PanelSkeleton rows={8} tall /> : (
            <>
              <WeekCalendar from={from} items={items} tones={tones} selectedKey={selected ? itemKey(selected) : null}
                now={now} onSelect={select} />
              <ScheduleList from={from} items={items} tones={tones} selectedKey={selected ? itemKey(selected) : null}
                now={now} onSelect={select} />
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
    </section>
  )
}
