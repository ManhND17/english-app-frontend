import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import SelectMenu from '../components/common/SelectMenu'
import ScoreDistributionCard from '../components/assignments/ScoreDistributionCard'
import MessageComponent from '../components/MessageComponent'
import AgendaTiles, { type AgendaTile } from '../components/teacher-overview/AgendaTiles'
import AtRiskStudentList from '../components/teacher-overview/AtRiskStudentList'
import CommonMistakesPanel from '../components/teacher-overview/CommonMistakesPanel'
import CourseHealthTable from '../components/teacher-overview/CourseHealthTable'
import FinalResultsPanel from '../components/teacher-overview/FinalResultsPanel'
import OnTimeByAssignment from '../components/teacher-overview/OnTimeByAssignment'
import PanelHead from '../components/teacher-overview/PanelHead'
import SkillAverages from '../components/teacher-overview/SkillAverages'
import WeekSchedule from '../components/teacher-overview/WeekSchedule'
import { chatService } from '../services/chatService'
import { loadTeacherOverview, type TeacherCourseSummary } from '../services/teacherDashboardService'
import {
  teacherDashboardInsights,
  type Agenda,
  type AgendaItem,
  type AtRiskStudent,
  type CommonMistakes,
  type CourseHealth,
  type DashboardCourse,
  type FinalResult,
  type SkillSummary,
} from '../services/teacherDashboardInsightsService'
import type { Course } from '../types'
import { greeting } from '../utils/teacherOverview'
import '../styles/charts.css'
import '../styles/admin-dashboard.css'
import '../styles/teacher-overview.css'

const AT_RISK_LIMIT = 8
const FINALS_LIMIT = 6

type Panels = {
  summaries: TeacherCourseSummary[]
  skills: SkillSummary[]
  atRisk: AtRiskStudent[]
  agenda: Agenda | null
  health: CourseHealth[]
  finals: FinalResult[]
  mistakes: CommonMistakes | null
}

const EMPTY: Panels = { summaries: [], skills: [], atRisk: [], agenda: null, health: [], finals: [], mistakes: null }

export default function TeacherOverviewPage() {
  const navigate = useNavigate()
  const name = localStorage.getItem('english-app.fullName') || 'Giáo viên'
  const [courseId, setCourseId] = useState<DashboardCourse>('')
  const [courses, setCourses] = useState<Course[]>([])
  const [panels, setPanels] = useState<Panels>(EMPTY)
  const [unread, setUnread] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    // The filter is not in the overview's shared sections only: every panel reads the same course.
    Promise.allSettled([
      loadTeacherOverview({ days: 1, atRiskLimit: AT_RISK_LIMIT, feedLimit: 1, courseId }),
      teacherDashboardInsights.agenda(courseId),
      teacherDashboardInsights.courseHealth(courseId),
      teacherDashboardInsights.finalAssessments(FINALS_LIMIT, courseId),
      teacherDashboardInsights.commonMistakes(courseId),
    ]).then(([overview, agenda, health, finals, mistakes]) => {
      if (cancelled) return
      const value = <T,>(result: PromiseSettledResult<T>, fallback: T) => result.status === 'fulfilled' ? result.value : fallback
      const data = value(overview, null)
      setPanels({
        summaries: data?.courses ?? [],
        skills: data?.skills ?? [],
        atRisk: data?.atRisk ?? [],
        agenda: value(agenda, null),
        health: value(health, []),
        finals: value(finals, []),
        mistakes: value(mistakes, null),
      })
      if (data && courseId === '') setCourses(data.courses.map(item => item.course))
      const failed = [overview, agenda, health, finals, mistakes].some(result => result.status === 'rejected')
      if (failed || (data?.failedSections.length ?? 0) > 0) setError('Không tải được một số số liệu tổng quan.')
      setLoading(false)
    })
    return () => { cancelled = true }
  }, [courseId])

  useEffect(() => {
    let cancelled = false
    chatService.getTotalUnreadCount()
      .then(result => { if (!cancelled) setUnread(result.unreadCount) })
      .catch(() => { if (!cancelled) setUnread(null) })
    return () => { cancelled = true }
  }, [])

  const view = useMemo(() => {
    const { summaries } = panels
    const busiest = [...summaries].sort((a, b) => b.pendingGrading - a.pendingGrading)[0]
    return {
      openCourses: summaries.filter(item => item.course.isActive).length,
      students: summaries.reduce((sum, item) => sum + item.activeStudents, 0),
      gradingCourseId: courseId || (busiest && busiest.pendingGrading > 0 ? busiest.course.id : summaries[0]?.course.id),
      firstCourseId: courseId || summaries.find(item => item.course.isActive)?.course.id,
    }
  }, [panels, courseId])

  const courseName = courses.find(course => course.id === courseId)?.name
  const toCourse = (tab: string, id = courseId || view.firstCourseId) => navigate(id ? `/courses/${id}/${tab}` : '/my_courses')

  const openTile = (tile: AgendaTile) => {
    if (tile === 'chat') navigate('/chat')
    else if (tile === 'grading') toCourse('grading', view.gradingCourseId)
    else if (tile === 'extensions') toCourse('grading')
    else if (tile === 'reviews') toCourse('reviews')
    else {
      const next = panels.agenda?.liveToday[0]
      toCourse('syllabus', courseId || next?.courseId || view.firstCourseId)
    }
  }

  const openAgendaItem = (item: AgendaItem) => {
    if (item.type === 'DEADLINE') navigate(`/courses/${item.courseId}/grading?assignmentId=${item.refId}`)
    else navigate(`/courses/${item.courseId}/syllabus`)
  }

  const selectHealthRow = (row: CourseHealth) => {
    if (courseId === row.courseId) navigate(`/courses/${row.courseId}`)
    else setCourseId(row.courseId)
  }

  const todayText = new Intl.DateTimeFormat('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date())
  const scopeText = courseId ? courseName ?? 'Khóa học đang chọn' : 'Tất cả khóa học'

  return (
    <div className="ov-page">
      <MessageComponent type="error" message={error} onClose={() => setError('')} />

      <header className="ov-header">
        <div className="ov-header-main">
          <span className="ov-date">{todayText}</span>
          <h1>{greeting()}, {name}</h1>
          <p>{loading ? 'Đang tổng hợp dữ liệu khóa học…' : `${view.openCourses} khóa đang mở · ${view.students} học viên đang học`}</p>
        </div>
        <div className="tov-header-tools">
          <div className="tov-course-filter">
            <SelectMenu block label="Lọc theo khóa học" emptyOption="Tất cả khóa học" options={courses.map(course => ({ value: course.id, label: course.name }))}
              value={courseId} onChange={value => setCourseId(value)} />
          </div>
          <nav className="ov-header-actions" aria-label="Lối tắt">
            <button type="button" className="ov-btn ov-btn--primary"
              onClick={() => navigate(view.firstCourseId ? `/assignments?courseId=${view.firstCourseId}&new=1` : '/assignments')}>Giao bài tập</button>
            <button type="button" className="ov-btn" onClick={() => navigate('/resources?tab=materials')}>Tải tài liệu</button>
          </nav>
        </div>
      </header>

      <AgendaTiles agenda={panels.agenda} unread={unread} loading={loading} onOpen={openTile} />

      <div className="ov-grid">
        <section className="ov-panel ov-span-5">
          <PanelHead title="Lịch tuần này" note="Hạn nộp và buổi live · 7 ngày" />
          <WeekSchedule agenda={panels.agenda} loading={loading} onOpen={openAgendaItem} />
        </section>

        <section className="ov-panel ov-span-7">
          <PanelHead title="Học viên cần chú ý" actionLabel="Xem tất cả" onAction={() => navigate(courseId ? `/students?courseId=${courseId}` : '/students')} />
          <AtRiskStudentList students={panels.atRisk} loading={loading}
            onOpen={student => navigate(`/students/${student.courseId}/${student.studentId}`)}
            onMessage={student => navigate(`/chat?studentId=${student.studentId}`)} />
        </section>

        <section className="ov-panel ov-span-12">
          <PanelHead title="Tình hình từng khóa học" note={courseId ? 'Bấm lần nữa để mở khóa học' : 'Bấm một khóa học để lọc cả trang'} />
          <CourseHealthTable rows={panels.health} loading={loading} onSelect={selectHealthRow} />
        </section>

        <section className="ov-panel ov-span-7">
          <PanelHead title="Nộp bài đúng hạn" note={`Theo bài đã hết hạn · ${scopeText}`} />
          <OnTimeByAssignment summaries={panels.summaries} loading={loading} />
        </section>

        <section className="ov-panel ov-span-5">
          <PanelHead title="Kỹ năng theo điểm" note="Điểm TB 30 ngày · so với 30 ngày trước" />
          <SkillAverages skills={panels.skills} loading={loading} />
        </section>

        <section className="ov-panel ov-span-7">
          <PanelHead title="Lỗi sai phổ biến" note={scopeText} />
          <CommonMistakesPanel mistakes={panels.mistakes} loading={loading} />
        </section>

        <section className="ov-panel ov-span-5">
          <PanelHead title="Kết quả cuối khóa" note="CEFR đầu khóa → cuối khóa" />
          <FinalResultsPanel results={panels.finals} loading={loading}
            onOpen={result => navigate(`/students/${result.courseId}/${result.studentId}`)} />
        </section>

        <ScoreDistributionCard className="ov-panel ov-span-12" courseId={courseId} courseName={courseName} />
      </div>
    </div>
  )
}
