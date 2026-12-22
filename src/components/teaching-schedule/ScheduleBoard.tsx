import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { LiveAttendanceModal } from '../courses/LiveAttendanceModal'
import PanelSkeleton from '../teacher-overview/PanelSkeleton'
import type { AgendaItem } from '../../services/teacherDashboardInsightsService'
import { clashingIds, toneMap } from '../../utils/teachingSchedule'
import ScheduleDrawer from './ScheduleDrawer'
import ScheduleList from './ScheduleList'
import type { ScheduleView } from './ScheduleToolbar'
import WeekCalendar from './WeekCalendar'

interface Props {
  from: string
  items: AgendaItem[]
  loading: boolean
  view: ScheduleView
}

/** One teacher's week. Details stay out of the way until a session or a day's deadlines are clicked. */
export default function ScheduleBoard({ from, items, loading, view }: Readonly<Props>) {
  const navigate = useNavigate()
  const [opened, setOpened] = useState<AgendaItem[] | null>(null)
  const [attendanceFor, setAttendanceFor] = useState<AgendaItem | null>(null)
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000)
    return () => window.clearInterval(timer)
  }, [])

  const tones = useMemo(() => toneMap(items.map(item => item.courseId)), [items])
  const clashes = useMemo(() => clashingIds(items), [items])
  const close = useCallback(() => setOpened(null), [])

  if (loading) return <PanelSkeleton rows={8} tall />

  const shared = { from, items, tones, clashes, now, onOpen: setOpened }

  return (
    <div className={`ts-view--${view}`}>
      <WeekCalendar {...shared} />
      <ScheduleList {...shared} />

      {opened && (
        <ScheduleDrawer
          items={opened}
          now={now}
          onClose={close}
          onOpenCourse={item => navigate(`/courses/${item.courseId}/syllabus`)}
          onOpenGrading={item => navigate(`/courses/${item.courseId}/grading?assignmentId=${item.refId}`)}
          onAttendance={item => { close(); setAttendanceFor(item) }}
        />
      )}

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
