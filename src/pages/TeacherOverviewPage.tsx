import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowDownRight, ArrowUpRight, BookOpenCheck, BookOpenText, CalendarDays, CheckCircle2, ChevronRight, ClipboardList, FileCheck, FileUp, GraduationCap, Headphones, Hourglass, Mic, RefreshCw, Sparkles, SpellCheck, TrendingUp, UploadCloud, UserPlus, Users, Volume2 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import Button from '../components/common/Button'
import KpiCard from '../components/common/KpiCard'
import MessageComponent from '../components/MessageComponent'
import ColumnChart, { type ColumnDatum } from '../components/charts/ColumnChart'
import { courseInitials, coursePhase } from '../components/courses/courseDisplay'
import { loadTeacherDashboard, type TeacherCourseSummary } from '../services/teacherDashboardService'
import { fetchAtRiskStudents, fetchRecentActivity, fetchSkillSummary, fetchSubmissionActivity, type ActivityType, type AtRiskStudent, type RecentActivity, type SkillSummary, type SubmissionActivityDay } from '../services/teacherInsightsMock'
import type { Assignment, Course, ModuleType, SyllabusItem } from '../types'
import { moduleTypeLabels } from '../utils/assignment'

const DAY_MS = 24 * 60 * 60 * 1000
const WEEK_DAYS = 7
const LIST_LIMIT = 5
const ACTIVITY_DAYS = 14
const FEED_LIMIT = 5
const WEEKDAY_SHORT = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']

type AssignmentRow = { assignment: Assignment; course: Course; pending: number; late: number }
type LessonRow = { lesson: SyllabusItem; course: Course; date: Date }
type Insights = { activity: SubmissionActivityDay[]; skills: SkillSummary[]; atRisk: AtRiskStudent[]; feed: RecentActivity[] }

const SKILL_ICONS: Record<ModuleType, JSX.Element> = {
  PRONUNCIATION: <Volume2 size={16} />,
  VOCABULARY: <BookOpenCheck size={16} />,
  SPEAKING: <Mic size={16} />,
  READING: <BookOpenText size={16} />,
  LISTENING: <Headphones size={16} />,
  GRAMMAR: <SpellCheck size={16} />,
}

const ACTIVITY_META: Record<ActivityType, { icon: JSX.Element; verb: string }> = {
  SUBMITTED: { icon: <FileUp size={14} />, verb: 'đã nộp' },
  GRADED: { icon: <CheckCircle2 size={14} />, verb: 'đã được chấm' },
  ENROLLED: { icon: <UserPlus size={14} />, verb: 'đã tham gia lớp' },
  MATERIAL_UPLOADED: { icon: <UploadCloud size={14} />, verb: 'tài liệu mới' },
}

const REASON_LABELS: Record<AtRiskStudent['reason'], string> = { INACTIVE: 'Ít hoạt động', LOW_SCORE: 'Điểm thấp', LATE_SUBMISSIONS: 'Nộp trễ' }

const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate())
/** 'YYYY-MM-DD' as a local date (no timezone shift). */
const parseLocalDate = (value: string) => { const [y, m, d] = value.split('-').map(Number); return new Date(y, m - 1, d) }
const initials = (name: string) => { const parts = name.trim().split(/\s+/); return (parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : name.slice(0, 2)).toUpperCase() }

function greeting(hour = new Date().getHours()) {
  if (hour < 11) return 'Chào buổi sáng'
  if (hour < 14) return 'Chào buổi trưa'
  if (hour < 18) return 'Chào buổi chiều'
  return 'Chào buổi tối'
}

function relativeTime(iso: string) {
  const minutes = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60_000))
  if (minutes < 60) return `${minutes} phút trước`
  const hours = Math.round(minutes / 60)
  return hours < 24 ? `${hours} giờ trước` : `${Math.round(hours / 24)} ngày trước`
}

function dayLabel(date: Date, today: Date) {
  const diff = Math.round((startOfDay(date).getTime() - today.getTime()) / DAY_MS)
  if (diff === 0) return 'Hôm nay'
  if (diff === 1) return 'Ngày mai'
  return new Intl.DateTimeFormat('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit' }).format(date)
}

export default function TeacherOverviewPage() {
  const navigate = useNavigate()
  const name = localStorage.getItem('english-app.fullName') || 'Giáo viên'
  const [summaries, setSummaries] = useState<TeacherCourseSummary[]>([])
  const [insights, setInsights] = useState<Insights | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedDay, setSelectedDay] = useState(() => startOfDay(new Date()).getTime())

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await loadTeacherDashboard()
      setSummaries(data.courses)
      if (data.failedCourses > 0) setError(`Không tải được dữ liệu của ${data.failedCourses} khóa học.`)
      const refs = data.courses.map(item => ({ id: item.course.id, name: item.course.name }))
      const [activity, skills, atRisk, feed] = await Promise.all([fetchSubmissionActivity(ACTIVITY_DAYS), fetchSkillSummary(), fetchAtRiskStudents(refs), fetchRecentActivity(refs, FEED_LIMIT)])
      setInsights({ activity, skills, atRisk, feed })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải trang tổng quan.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void load() }, [load])

  const today = useMemo(() => startOfDay(new Date()), [])
  const view = useMemo(() => {
    const activeCourses = summaries.filter(item => item.course.isActive)
    const rows: AssignmentRow[] = summaries.flatMap(item => item.assignments.map(assignment => ({
      assignment,
      course: item.course,
      pending: Math.max(0, (assignment.submissionStats?.submittedCount ?? 0) - (assignment.submissionStats?.gradedCount ?? 0)),
      late: assignment.submissionStats?.lateCount ?? 0,
    })))
    const expected = rows.reduce((sum, row) => sum + (row.assignment.submissionStats?.activeStudents ?? 0), 0)
    const submitted = rows.reduce((sum, row) => sum + (row.assignment.submissionStats?.submittedCount ?? 0), 0)
    const lessons: LessonRow[] = summaries
      .flatMap(item => item.lessons.filter(lesson => lesson.scheduledDate).map(lesson => ({ lesson, course: item.course, date: parseLocalDate(lesson.scheduledDate as string) })))
      .filter(row => row.date.getTime() >= today.getTime() && row.date.getTime() < today.getTime() + WEEK_DAYS * DAY_MS)
      .sort((a, b) => a.date.getTime() - b.date.getTime())
    return {
      activeCourses,
      activeStudents: summaries.reduce((sum, item) => sum + item.activeStudents, 0),
      pendingTotal: rows.reduce((sum, row) => sum + row.pending, 0),
      lateTotal: rows.reduce((sum, row) => sum + row.late, 0),
      submitRate: expected > 0 ? Math.round(submitted / expected * 100) : null,
      submitted,
      expected,
      toGrade: rows.filter(row => row.pending > 0).sort((a, b) => b.late - a.late || b.pending - a.pending).slice(0, LIST_LIMIT),
      lessons,
    }
  }, [summaries, today])

  const chart = useMemo(() => {
    const activity = insights?.activity ?? []
    const todayKey = today.getTime()
    const data: ColumnDatum[] = activity.map(day => {
      const date = parseLocalDate(day.date)
      return {
        key: day.date,
        label: `${WEEKDAY_SHORT[date.getDay()]} ${date.getDate()}`,
        value: day.submitted,
        details: [`Đã chấm: ${day.graded}`, new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit' }).format(date)],
        highlight: date.getTime() === todayKey,
      }
    })
    const thisWeek = activity.slice(-WEEK_DAYS).reduce((sum, day) => sum + day.submitted, 0)
    const lastWeek = activity.slice(-WEEK_DAYS * 2, -WEEK_DAYS).reduce((sum, day) => sum + day.submitted, 0)
    const delta = lastWeek > 0 ? Math.round((thisWeek - lastWeek) / lastWeek * 100) : null
    return { data, thisWeek, delta }
  }, [insights, today])

  const weekStrip = useMemo(() => Array.from({ length: WEEK_DAYS }, (_, index) => {
    const date = new Date(today.getTime() + index * DAY_MS)
    return { key: date.getTime(), date, count: view.lessons.filter(row => row.date.getTime() === date.getTime()).length }
  }), [today, view.lessons])
  const dayLessons = view.lessons.filter(row => row.date.getTime() === selectedDay)

  const openGrading = (row: AssignmentRow) => navigate(`/submissions?courseId=${row.course.id}&assignmentId=${row.assignment.id}`)
  const todayText = new Intl.DateTimeFormat('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date())
  const dash = (value: number | string) => (loading ? '…' : String(value))

  return (
    <div className="to-page">
      <MessageComponent type="error" message={error} onClose={() => setError('')} />

      {/* ── Greeting ── */}
      <section className="to-hero">
        <div className="to-hero-main">
          <span className="to-hero-date">{todayText}</span>
          <h1>{greeting()}, {name} <span aria-hidden="true">👋</span></h1>
          <p>
            {loading ? 'Đang tổng hợp dữ liệu lớp học…'
              : view.pendingTotal > 0 ? <>Bạn có <b>{view.pendingTotal} bài nộp</b> đang chờ chấm{view.lessons.length ? <> và <b>{view.lessons.length} buổi học</b> trong tuần này</> : null}.</>
              : 'Mọi bài nộp đã được chấm. Chúc bạn một ngày dạy học hiệu quả!'}
          </p>
        </div>
        <div className="to-hero-actions">
          <Button variant="primary" icon={<ClipboardList size={16} />} onClick={() => navigate(view.activeCourses[0] ? `/assignments?courseId=${view.activeCourses[0].course.id}&new=1` : '/assignments')}>Giao bài tập</Button>
          <Button variant="outline" icon={<FileCheck size={16} />} onClick={() => navigate('/submissions')}>Chấm bài</Button>
          <Button variant="outline" icon={<UploadCloud size={16} />} onClick={() => navigate('/resources?tab=materials')}>Tải tài liệu</Button>
          <Button variant="ghost" size="icon" title="Làm mới" aria-label="Làm mới" disabled={loading} onClick={() => void load()}><RefreshCw size={15} className={loading ? 'cm-spin' : ''} /></Button>
        </div>
      </section>

      {/* ── KPIs (real data) ── */}
      <div className="sm-kpi-grid">
        <KpiCard icon={<GraduationCap size={18} />} label="Khóa học phụ trách" value={dash(summaries.length)} sub={`${view.activeCourses.length} khóa đang mở`} />
        <KpiCard icon={<Users size={18} />} label="Học viên đang học" value={dash(view.activeStudents)} sub="Tổng các lớp phụ trách" />
        <KpiCard icon={<Hourglass size={18} />} label="Bài cần chấm" value={dash(view.pendingTotal)} sub={view.lateTotal > 0 ? `Trong đó ${view.lateTotal} bài nộp trễ` : 'Bài nộp chưa có điểm'} />
        <KpiCard icon={<TrendingUp size={18} />} label="Tỷ lệ nộp bài" value={loading ? '…' : view.submitRate === null ? '—' : `${view.submitRate}%`} sub={view.expected > 0 ? `${view.submitted}/${view.expected} lượt nộp` : 'Chưa giao bài tập'} progress={view.submitRate ?? undefined} />
      </div>

      <div className="to-grid">
        {/* ── Submission activity (mock) ── */}
        <section className="to-panel to-span-8">
          <PanelHead icon={<TrendingUp size={17} />} title="Hoạt động nộp bài" subtitle={`${ACTIVITY_DAYS} ngày gần nhất`} mock />
          {loading || !insights ? <PanelSkeleton rows={1} tall /> : (
            <>
              <div className="to-chart-summary">
                <span className="to-chart-total">{chart.thisWeek}</span>
                <span className="to-chart-caption">bài nộp trong 7 ngày qua</span>
                {chart.delta !== null && (
                  <span className={`to-delta${chart.delta >= 0 ? ' to-delta--up' : ' to-delta--down'}`}>
                    {chart.delta >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}{Math.abs(chart.delta)}% so với tuần trước
                  </span>
                )}
              </div>
              <ColumnChart data={chart.data} title="Số bài nộp theo ngày" valueLabel="bài nộp" labelEvery={2} />
            </>
          )}
        </section>

        {/* ── Skill averages (mock) ── */}
        <section className="to-panel to-span-4">
          <PanelHead icon={<Sparkles size={17} />} title="Năng lực học viên" subtitle="Điểm TB 30 ngày" mock />
          {loading || !insights ? <PanelSkeleton rows={3} /> : (
            <ul className="to-skills">
              {insights.skills.map(skill => {
                const delta = skill.averageScore - skill.previousAverage
                return (
                  <li key={skill.moduleType}>
                    <div className="to-skill-head">
                      <span className="to-skill-icon" aria-hidden="true">{SKILL_ICONS[skill.moduleType]}</span>
                      <span className="to-skill-name"><strong>{moduleTypeLabels[skill.moduleType]}</strong><small>{skill.attempts} lượt làm bài</small></span>
                      <span className="to-skill-score">{skill.averageScore}<small>/100</small></span>
                    </div>
                    <div className="to-meter" role="meter" aria-valuenow={skill.averageScore} aria-valuemin={0} aria-valuemax={100} aria-label={moduleTypeLabels[skill.moduleType]}>
                      <i style={{ width: `${skill.averageScore}%` }} />
                    </div>
                    <span className={`to-delta${delta >= 0 ? ' to-delta--up' : ' to-delta--down'}`}>
                      {delta >= 0 ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}{delta >= 0 ? '+' : ''}{delta} điểm so với 30 ngày trước
                    </span>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        {/* ── Waiting for grading (real) ── */}
        <section className="to-panel to-span-4">
          <PanelHead icon={<FileCheck size={17} />} title="Chờ chấm điểm" actionLabel="Xem tất cả" onAction={() => navigate('/submissions')} />
          {loading ? <PanelSkeleton rows={4} /> : view.toGrade.length === 0 ? <PanelEmpty icon={<CheckCircle2 size={22} />} text="Tuyệt vời! Không còn bài nào chờ chấm." /> : (
            <ul className="to-list">
              {view.toGrade.map(row => (
                <li key={row.assignment.id}>
                  <button type="button" className="to-row" onClick={() => openGrading(row)}>
                    <span className="to-count">{row.pending}</span>
                    <span className="to-row-main">
                      <strong title={row.assignment.title}>{row.assignment.title}</strong>
                      <small>{row.course.name}</small>
                    </span>
                    {row.late > 0 && <span className="to-tag to-tag--warn">{row.late} trễ</span>}
                    <ChevronRight size={16} className="to-row-arrow" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* ── Students needing attention (mock) ── */}
        <section className="to-panel to-span-4">
          <PanelHead icon={<Users size={17} />} title="Học viên cần chú ý" mock actionLabel="Học viên" onAction={() => navigate('/students')} />
          {loading || !insights ? <PanelSkeleton rows={4} /> : insights.atRisk.length === 0 ? <PanelEmpty icon={<CheckCircle2 size={22} />} text="Tất cả học viên đang theo kịp tiến độ." /> : (
            <ul className="to-list">
              {insights.atRisk.map(student => (
                <li key={student.studentId}>
                  <button type="button" className="to-row" onClick={() => navigate(`/students?courseId=${student.courseId}`)}>
                    <span className="sm-avatar" aria-hidden="true">{initials(student.fullName)}</span>
                    <span className="to-row-main">
                      <strong>{student.fullName}</strong>
                      <small>{student.courseName} · {student.detail}</small>
                    </span>
                    <span className={`to-tag to-tag--${student.reason.toLowerCase()}`}>{REASON_LABELS[student.reason]}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* ── This week's teaching schedule (real) ── */}
        <section className="to-panel to-span-4">
          <PanelHead icon={<CalendarDays size={17} />} title="Lịch dạy tuần này" actionLabel="Lộ trình" onAction={() => navigate('/resources?tab=syllabus')} />
          <div className="to-week" role="tablist" aria-label="Chọn ngày">
            {weekStrip.map(day => (
              <button
                key={day.key}
                type="button"
                role="tab"
                aria-selected={selectedDay === day.key}
                className={`to-week-day${selectedDay === day.key ? ' to-week-day--active' : ''}${day.key === today.getTime() ? ' to-week-day--today' : ''}`}
                onClick={() => setSelectedDay(day.key)}
              >
                <small>{WEEKDAY_SHORT[day.date.getDay()]}</small>
                <strong>{day.date.getDate()}</strong>
                <i className={day.count > 0 ? 'has-lessons' : ''} aria-label={day.count > 0 ? `${day.count} buổi học` : undefined} />
              </button>
            ))}
          </div>
          {loading ? <PanelSkeleton rows={2} /> : dayLessons.length === 0 ? <PanelEmpty text={`Không có buổi học ${dayLabel(new Date(selectedDay), today).toLowerCase()}.`} /> : (
            <ul className="to-list">
              {dayLessons.map(row => (
                <li key={row.lesson.id}>
                  <button type="button" className="to-row" onClick={() => navigate(`/resources?courseId=${row.course.id}&tab=syllabus`)}>
                    <span className="rs-week">T{row.lesson.weekNumber}</span>
                    <span className="to-row-main"><strong title={row.lesson.title}>{row.lesson.title}</strong><small>{row.course.name}</small></span>
                    <ChevronRight size={16} className="to-row-arrow" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* ── My classes (real) ── */}
        <section className="to-panel to-span-8">
          <PanelHead icon={<GraduationCap size={17} />} title="Lớp học của tôi" actionLabel="Tất cả khóa học" onAction={() => navigate('/courses')} />
          {loading ? <PanelSkeleton rows={2} tall /> : summaries.length === 0 ? <PanelEmpty text="Bạn chưa được phân công phụ trách khóa học nào." /> : (
            <div className="to-courses">
              {summaries.map(item => {
                const phase = coursePhase(item.course)
                return (
                  <button key={item.course.id} type="button" className={`to-course${item.course.isActive ? '' : ' to-course--inactive'}`} onClick={() => navigate(`/courses/${item.course.id}`, { state: { course: item.course } })}>
                    <span className="to-course-top">
                      <span className="cm-course-tile" aria-hidden="true">{courseInitials(item.course)}</span>
                      <span className="to-course-name">
                        <strong title={item.course.name}>{item.course.name}</strong>
                        <small>{item.course.cefrTarget ? `CEFR ${item.course.cefrTarget}` : 'Chưa đặt trình độ'} · {item.course.isActive ? 'Đang mở' : 'Tạm ngưng'}</small>
                      </span>
                    </span>
                    <span className="to-course-stats">
                      <span><b>{item.activeStudents}</b>học viên</span>
                      <span><b>{item.assignments.length}</b>bài tập</span>
                      <span className={item.pendingGrading > 0 ? 'to-course-pending' : ''}><b>{item.pendingGrading}</b>chờ chấm</span>
                    </span>
                    <span className="to-course-phase">
                      <span className="sm-progress"><span className="sm-progress-track"><i style={{ width: `${phase.percent}%` }} /></span></span>
                      <small className={`cm-phase cm-phase--${phase.phase}`}>{phase.label}</small>
                    </span>
                  </button>
                )
              })}
            </div>
          )}
        </section>

        {/* ── Recent activity (mock) ── */}
        <section className="to-panel to-span-4">
          <PanelHead icon={<Sparkles size={17} />} title="Hoạt động gần đây" mock />
          {loading || !insights ? <PanelSkeleton rows={5} /> : insights.feed.length === 0 ? <PanelEmpty text="Chưa có hoạt động nào." /> : (
            <ol className="to-feed">
              {insights.feed.map(item => (
                <li key={item.id}>
                  <span className={`to-feed-icon to-feed-icon--${item.type.toLowerCase()}`} aria-hidden="true">{ACTIVITY_META[item.type].icon}</span>
                  <span className="to-feed-text">
                    {item.type === 'MATERIAL_UPLOADED'
                      ? <><b>{item.targetTitle}</b> được tải lên lớp {item.courseName}</>
                      : item.type === 'ENROLLED'
                        ? <><b>{item.actorName}</b> {ACTIVITY_META[item.type].verb} {item.courseName}</>
                        : <><b>{item.actorName}</b> {ACTIVITY_META[item.type].verb} “{item.targetTitle}”</>}
                  </span>
                  <small className="to-feed-time">{relativeTime(item.occurredAt)}</small>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  )
}

interface PanelHeadProps {
  icon: JSX.Element
  title: string
  subtitle?: string
  /** Marks panels whose numbers come from teacherInsightsMock (no backend API yet). */
  mock?: boolean
  actionLabel?: string
  onAction?: () => void
}

function PanelHead({ icon, title, subtitle, mock = false, actionLabel, onAction }: PanelHeadProps) {
  return (
    <div className="to-panel-head">
      <h2>
        <span className="to-panel-icon" aria-hidden="true">{icon}</span>
        <span className="to-panel-title"><span>{title}</span>{subtitle && <small>{subtitle}</small>}</span>
        {mock && <span className="to-mock" title="Chưa có API — đang hiển thị dữ liệu mẫu">Dữ liệu mẫu</span>}
      </h2>
      {actionLabel && onAction && <button type="button" className="cm-link-button" onClick={onAction}>{actionLabel}</button>}
    </div>
  )
}

function PanelEmpty({ text, icon }: { text: string; icon?: JSX.Element }) {
  return <p className="to-empty">{icon}{text}</p>
}

function PanelSkeleton({ rows, tall = false }: { rows: number; tall?: boolean }) {
  return (
    <div className="to-skeleton" aria-hidden="true">
      {Array.from({ length: rows }, (_, index) => <span key={index} className={tall ? 'is-tall' : ''} />)}
    </div>
  )
}
