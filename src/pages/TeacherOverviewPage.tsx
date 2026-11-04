import { type ReactNode, useCallback, useEffect, useMemo, useState } from 'react'
import { CheckCircle2, FileUp, UploadCloud, UserPlus } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import ColumnChart, { type ColumnDatum } from '../components/charts/ColumnChart'
import AnimatedNumber from '../components/common/AnimatedNumber'
import { coursePhase } from '../components/courses/courseDisplay'
import ScoreDistributionCard from '../components/assignments/ScoreDistributionCard'
import MessageComponent from '../components/MessageComponent'
import { loadTeacherDashboard, type TeacherCourseSummary } from '../services/teacherDashboardService'
import { teacherDashboardInsights, type ActivityDay, type ActivityType, type AtRiskStudent, type RecentActivity, type SkillSummary } from '../services/teacherDashboardInsightsService'
import type { Assignment, Course } from '../types'
import { moduleTypeLabels } from '../utils/assignment'
import '../styles/charts.css'
import '../styles/admin-dashboard.css'
import '../styles/teacher-overview.css'

const WEEK_DAYS = 7
const LIST_LIMIT = 4
const ACTIVITY_DAYS = 14
const FEED_LIMIT = 8
const DUE_SOON_DAYS = 3
const DAY_MS = 24 * 60 * 60 * 1000

type AssignmentRow = { assignment: Assignment; course: Course; pending: number; late: number }
type DueRow = { assignment: Assignment; course: Course; deadline: Date; submitted: number; expected: number }
type Insights = {
  activity: ActivityDay[]
  skills: SkillSummary[]
  atRisk: AtRiskStudent[]
  feed: RecentActivity[]
}
const EMPTY_INSIGHTS: Insights = { activity: [], skills: [], atRisk: [], feed: [] }

const FEED_TYPES: Record<ActivityType, { icon: JSX.Element; label: string }> = {
  SUBMITTED: { icon: <FileUp size={15} />, label: 'Nộp bài' },
  GRADED: { icon: <CheckCircle2 size={15} />, label: 'Đã chấm' },
  ENROLLED: { icon: <UserPlus size={15} />, label: 'Vào lớp' },
  MATERIAL_UPLOADED: { icon: <UploadCloud size={15} />, label: 'Tài liệu' },
}

/** "34 phút trước" today, "Hôm qua 14:20", else "28/10 14:20". */
function feedTime(iso: string, today: Date) {
  const day = startOfDay(new Date(iso))
  const diff = Math.round((today.getTime() - day.getTime()) / DAY_MS)
  if (diff <= 0) return `${ago(iso)} trước`
  if (diff === 1) return `Hôm qua ${clock(iso)}`
  return `${dayMonth(day)} ${clock(iso)}`
}

const clock = (iso: string) => new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit' }).format(new Date(iso))

const REASON_LABELS: Record<AtRiskStudent['reason'], string> = {
  NO_PLAN: 'Hết gói',
  INACTIVE: 'Ít hoạt động',
  LOW_SCORE: 'Điểm thấp',
  LATE_SUBMISSIONS: 'Nộp trễ',
}
const REASON_CHIPS: Record<AtRiskStudent['reason'], string> = { NO_PLAN: 'red', INACTIVE: 'amber', LOW_SCORE: 'red', LATE_SUBMISSIONS: 'red' }

function riskDetail(student: AtRiskStudent) {
  switch (student.reason) {
    case 'NO_PLAN': return 'Gói hiện tại không còn bao gồm lớp này'
    case 'INACTIVE': return `Không học ${student.value} ngày`
    case 'LATE_SUBMISSIONS': return `${student.value} bài nộp trễ hoặc chưa nộp (30 ngày)`
    case 'LOW_SCORE': return `Điểm TB ${student.value}/100 (30 ngày)`
  }
}

function dueText(deadline: Date) {
  const hours = Math.round((deadline.getTime() - Date.now()) / 3_600_000)
  if (hours < 24) return hours <= 1 ? 'còn dưới 1 giờ' : `còn ${hours} giờ`
  return `còn ${Math.round(hours / 24)} ngày`
}

const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate())
const parseLocalDate = (value: string) => { const [y, m, d] = value.split('-').map(Number); return new Date(y, m - 1, d) }
const dayMonth = (date: Date) => new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit' }).format(date)
const initials = (name: string) => {
  const parts = name.trim().split(/\s+/)
  return (parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : name.slice(0, 2)).toUpperCase()
}

function greeting(hour = new Date().getHours()) {
  if (hour < 11) return 'Chào buổi sáng'
  if (hour < 14) return 'Chào buổi trưa'
  if (hour < 18) return 'Chào buổi chiều'
  return 'Chào buổi tối'
}

function ago(iso: string) {
  const minutes = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60_000))
  if (minutes < 60) return `${minutes} phút`
  const hours = Math.round(minutes / 60)
  return hours < 24 ? `${hours} giờ` : `${Math.round(hours / 24)} ngày`
}

export default function TeacherOverviewPage() {
  const navigate = useNavigate()
  const name = localStorage.getItem('english-app.fullName') || 'Giáo viên'
  const [summaries, setSummaries] = useState<TeacherCourseSummary[]>([])
  const [insights, setInsights] = useState<Insights | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  const load = useCallback(async () => {
    setRefreshKey(key => key + 1)
    setLoading(true)
    setError('')
    try {
      const [dataResult, activityResult, skillsResult, atRiskResult, feedResult] = await Promise.allSettled([
        loadTeacherDashboard(),
        teacherDashboardInsights.submissionActivity(ACTIVITY_DAYS),
        teacherDashboardInsights.skillSummary(),
        teacherDashboardInsights.atRiskStudents(LIST_LIMIT),
        teacherDashboardInsights.recentActivity(FEED_LIMIT),
      ])

      if (dataResult.status === 'fulfilled') {
        setSummaries(dataResult.value.courses)
        if (dataResult.value.failedCourses > 0) setError(`Không tải được dữ liệu của ${dataResult.value.failedCourses} khóa học.`)
      } else {
        setError('Không tải được dữ liệu khóa học.')
      }

      const value = <T,>(result: PromiseSettledResult<T>, fallback: T) => (result.status === 'fulfilled' ? result.value : fallback)
      setInsights({
        activity: value(activityResult, EMPTY_INSIGHTS.activity),
        skills: value(skillsResult, EMPTY_INSIGHTS.skills),
        atRisk: value(atRiskResult, EMPTY_INSIGHTS.atRisk),
        feed: value(feedResult, EMPTY_INSIGHTS.feed),
      })
      if ([activityResult, skillsResult, atRiskResult, feedResult].some(result => result.status === 'rejected')) setError('Không tải được một số số liệu tổng quan.')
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
    const now = Date.now()
    const dueSoon: DueRow[] = rows
      .filter(row => row.course.isActive && row.assignment.deadlineAt)
      .map(row => ({
        assignment: row.assignment,
        course: row.course,
        deadline: new Date(row.assignment.deadlineAt as string),
        submitted: row.assignment.submissionStats?.submittedCount ?? 0,
        expected: row.assignment.submissionStats?.activeStudents ?? 0,
      }))
      .filter(row => row.deadline.getTime() > now && row.deadline.getTime() <= now + DUE_SOON_DAYS * DAY_MS)
      .sort((a, b) => a.deadline.getTime() - b.deadline.getTime())
      .slice(0, LIST_LIMIT)
    return {
      activeCourses,
      activeStudents: summaries.reduce((sum, item) => sum + item.activeStudents, 0),
      pendingTotal: rows.reduce((sum, row) => sum + row.pending, 0),
      lateTotal: rows.reduce((sum, row) => sum + row.late, 0),
      submitRate: expected > 0 ? Math.round((submitted / expected) * 100) : null,
      submitted,
      expected,
      dueSoon,
    }
  }, [summaries])

  const chart = useMemo(() => {
    const activity = insights?.activity ?? []
    const data: ColumnDatum[] = activity.map(day => {
      const date = parseLocalDate(day.date)
      const isToday = date.getTime() === today.getTime()
      return {
        key: day.date,
        label: dayMonth(date),
        value: day.submitted,
        details: [`Đã chấm: ${day.graded}`, `Học viên tự học: ${day.activeLearners} · ${day.studyMinutes} phút`, dayMonth(date)],
        highlight: isToday,
      }
    })
    const thisWeek = activity.slice(-WEEK_DAYS).reduce((sum, day) => sum + day.submitted, 0)
    const lastWeek = activity.slice(-WEEK_DAYS * 2, -WEEK_DAYS).reduce((sum, day) => sum + day.submitted, 0)
    const delta = lastWeek > 0 ? Math.round(((thisWeek - lastWeek) / lastWeek) * 100) : null
    return { data, thisWeek, delta }
  }, [insights, today])

  const skills = useMemo(() => {
    const all = insights?.skills ?? []
    return {
      scored: all.filter(skill => skill.averageScore !== null).sort((a, b) => (b.averageScore ?? 0) - (a.averageScore ?? 0)),
      empty: all.filter(skill => skill.averageScore === null).map(skill => moduleTypeLabels[skill.moduleType]),
    }
  }, [insights])

  const openFeedItem = (item: RecentActivity) => {
    if (item.type === 'ENROLLED') navigate(`/students?courseId=${item.courseId}`)
    else if (item.type === 'MATERIAL_UPLOADED') navigate(`/resources?courseId=${item.courseId}&tab=materials`)
    else navigate(`/submissions?courseId=${item.courseId}`)
  }

  const todayText = new Intl.DateTimeFormat('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date())
  const atRiskCount = insights?.atRisk.length ?? 0
  const summary = loading
    ? 'Đang tổng hợp dữ liệu lớp học…'
    : `${view.pendingTotal > 0 ? `Có ${view.pendingTotal} bài nộp đang chờ chấm.` : 'Không có bài nào chờ chấm.'}`
      + (view.dueSoon.length || atRiskCount
        ? ` Hôm nay tập trung vào ${[view.dueSoon.length ? `${view.dueSoon.length} hạn nộp` : '', atRiskCount ? `${atRiskCount} học viên cần chú ý` : ''].filter(Boolean).join(' và ')}.`
        : '')

  return (
    <div className="ov-page">
      <MessageComponent type="error" message={error} onClose={() => setError('')} />

      {/* ── Header ── */}
      <header className="ov-header">
        <div className="ov-header-main">
          <span className="ov-date">{todayText}</span>
          <h1>{greeting()}, {name}</h1>
          <p>{summary}</p>
        </div>
        <nav className="ov-header-actions" aria-label="Lối tắt">
          <button type="button" className="ov-btn ov-btn--primary"
            onClick={() => navigate(view.activeCourses[0] ? `/assignments?courseId=${view.activeCourses[0].course.id}&new=1` : '/assignments')}>Giao bài tập</button>
          <button type="button" className="ov-btn" onClick={() => navigate('/submissions')}>Chấm bài</button>
          <button type="button" className="ov-btn" onClick={() => navigate('/resources?tab=materials')}>Tải tài liệu</button>
        </nav>
      </header>

      {/* ── Figures ── */}
      <div className="ov-kpis">
        <Kpi label="Khóa học phụ trách" value={loading ? '…' : <AnimatedNumber value={summaries.length} />}
          sub={`${view.activeCourses.length} khóa đang mở`} onClick={() => navigate('/courses')} />
        <Kpi label="Học viên đang học" value={loading ? '…' : <AnimatedNumber value={view.activeStudents} />}
          sub="Tổng các lớp phụ trách" onClick={() => navigate('/students')} />
        <Kpi label="Bài cần chấm" value={loading ? '…' : <AnimatedNumber value={view.pendingTotal} />}
          sub={view.lateTotal > 0 ? `${view.lateTotal} bài nộp trễ` : 'Bài nộp chưa có điểm'} onClick={() => navigate('/submissions')} />
        <Kpi label="Tỷ lệ nộp bài" value={loading ? '…' : view.submitRate === null ? '—' : <AnimatedNumber value={view.submitRate} suffix="%" />}
          progress={view.submitRate ?? undefined}
          sub={view.expected > 0 ? `${view.submitted}/${view.expected} lượt nộp` : 'Chưa giao bài tập'} onClick={() => navigate('/assignments')} />
      </div>

      <div className="ov-grid">
        {/* ── Submissions per day ── */}
        <section className="ov-panel ov-span-7">
          <PanelHead title="Hoạt động nộp bài" note={`${ACTIVITY_DAYS} ngày gần nhất`} />
          {loading || !insights ? <Skeleton rows={1} tall /> : (
            <>
              <p className="td-chart-summary">
                <b>{chart.thisWeek}</b>
                <span>bài nộp trong 7 ngày qua</span>
                {chart.delta !== null && <span className={chart.delta >= 0 ? 'td-up' : 'td-down'}>· {chart.delta >= 0 ? '+' : ''}{chart.delta}% so với tuần trước</span>}
              </p>
              <div className="td-activity-chart">
                <ColumnChart data={chart.data} title="Số bài nộp theo ngày" valueLabel="bài nộp" labelEvery={7} tone="brand" height={190} />
              </div>
            </>
          )}
        </section>

        {/* ── Skill averages ── */}
        <section className="ov-panel ov-span-5">
          <PanelHead title="Năng lực học viên" note="Điểm TB · 30 ngày" />
          {loading || !insights ? <Skeleton rows={4} /> : skills.scored.length === 0 ? <Empty text="Chưa có bài nào được chấm trong 30 ngày." /> : (
            <>
              <ul className="td-skills">
                {skills.scored.map(skill => (
                  <li key={skill.moduleType} title={`${skill.attempts} lượt chấm`}>
                    <span className="td-skill-main">
                      <strong>{moduleTypeLabels[skill.moduleType]}</strong>
                      <span className="ov-meter"><i style={{ width: `${skill.averageScore}%` }} /></span>
                    </span>
                    <b>{skill.averageScore}</b>
                  </li>
                ))}
              </ul>
              {skills.empty.length > 0 && <p className="td-footnote">{skills.empty.join(' và ')}: chưa có dữ liệu</p>}
            </>
          )}
        </section>

        {/* ── Score distribution, with its own class and day filters ── */}
        <ScoreDistributionCard className="ov-panel ov-span-12" courses={summaries.map(item => item.course)} refreshKey={refreshKey} />

        {/* ── My classes ── */}
        <section className="ov-panel ov-span-12">
          <PanelHead title="Lớp học của tôi" actionLabel="Tất cả khóa học" onAction={() => navigate('/courses')} />
          {loading ? <Skeleton rows={2} /> : summaries.length === 0 ? <Empty text="Bạn chưa được phân công phụ trách khóa học nào." /> : (
            <div className="td-courses">
              {summaries.map(item => {
                const phase = coursePhase(item.course)
                const tone = phase.phase === 'running' ? 'green' : 'amber'
                return (
                  <button key={item.course.id} type="button" className="td-course"
                    onClick={() => navigate(`/courses/${item.course.id}`, { state: { course: item.course } })}>
                    <strong title={item.course.name}>{item.course.name}</strong>
                    <small>{[item.course.cefrTarget ? `CEFR ${item.course.cefrTarget}` : null, `${item.activeStudents} học viên`, item.assignments.length ? `${item.assignments.length} bài tập` : null].filter(Boolean).join(' · ')}</small>
                    <span className="ov-meter"><i style={{ width: `${phase.percent}%` }} /></span>
                    <span className={`ov-chip ov-chip--${tone}`}>{phase.label}</span>
                  </button>
                )
              })}
            </div>
          )}
        </section>

        {/* ── Due soon ── */}
        <section className="ov-panel ov-span-6">
          <PanelHead title="Sắp đến hạn" actionLabel="Bài tập" onAction={() => navigate('/assignments')} />
          {loading ? <Skeleton rows={3} /> : view.dueSoon.length === 0 ? <Empty text={`Không có bài nào hết hạn trong ${DUE_SOON_DAYS} ngày tới.`} /> : (
            <ul className="ov-list">
              {view.dueSoon.map(row => (
                <li key={row.assignment.id}>
                  <button type="button" className="ov-row" onClick={() => navigate(`/submissions?courseId=${row.course.id}&assignmentId=${row.assignment.id}`)}>
                    <span className="ov-row-main">
                      <strong title={row.assignment.title}>{row.assignment.title}</strong>
                      <small>{row.course.name} · {dueText(row.deadline)}</small>
                    </span>
                    <span className="ov-chip">{row.submitted}/{row.expected} nộp</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* ── Students needing attention ── */}
        <section className="ov-panel ov-span-6">
          <PanelHead title="Học viên cần chú ý" actionLabel="Xem tất cả" onAction={() => navigate('/students')} />
          {loading || !insights ? <Skeleton rows={4} /> : insights.atRisk.length === 0 ? <Empty text="Tất cả học viên đang theo kịp tiến độ." /> : (
            <ul className="ov-list">
              {insights.atRisk.map(student => (
                <li key={student.studentId}>
                  <button type="button" className="ov-row" title={`${student.courseName} · ${riskDetail(student)}`}
                    onClick={() => navigate(`/students/${student.courseId}/${student.studentId}`)}>
                    <span className="td-avatar" aria-hidden="true">{initials(student.fullName)}</span>
                    <span className="ov-row-main"><strong>{student.fullName}</strong></span>
                    <span className={`ov-chip ov-chip--${REASON_CHIPS[student.reason]}`}>{REASON_LABELS[student.reason]}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* ── Recent activity: full width, events side by side ── */}
        <section className="ov-panel ov-span-12">
          <PanelHead title="Hoạt động gần đây" actionLabel="Xem nhật ký học tập" onAction={() => navigate('/learning-log')} />
          {loading || !insights ? <Skeleton rows={2} /> : insights.feed.length === 0 ? <Empty text="Chưa có hoạt động nào." /> : (
            <ol className="td-feed-grid">
              {insights.feed.map((item, index) => (
                <li key={`${item.type}-${item.occurredAt}-${index}`}>
                  <button type="button" className={`td-feed-card td-feed-item--${item.type.toLowerCase()}`} onClick={() => openFeedItem(item)}>
                    <span className="td-feed-card-top">
                      <span className="td-feed-icon" aria-hidden="true">{FEED_TYPES[item.type].icon}</span>
                      <span className="td-feed-tag">{FEED_TYPES[item.type].label}</span>
                      <time dateTime={item.occurredAt} title={clock(item.occurredAt)}>{feedTime(item.occurredAt, today)}</time>
                    </span>
                    <span className="td-feed-text">
                      {item.type === 'SUBMITTED' && <><b>{item.actorName}</b> đã nộp <em>{item.title}</em></>}
                      {item.type === 'GRADED' && <>Đã chấm bài <em>{item.title}</em> của <b>{item.actorName}</b></>}
                      {item.type === 'ENROLLED' && <><b>{item.actorName}</b> vừa tham gia lớp</>}
                      {item.type === 'MATERIAL_UPLOADED' && <>Tài liệu <em>{item.title}</em> được tải lên</>}
                    </span>
                    <span className="td-feed-course" title={item.courseName}>{item.courseName}</span>
                  </button>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  )
}

function Kpi({ label, value, sub, progress, onClick }: { label: string; value: ReactNode; sub: string; progress?: number; onClick: () => void }) {
  return (
    <button type="button" className="ov-kpi" onClick={onClick}>
      <span className="ov-kpi-label">{label}</span>
      <span className="ov-kpi-value">{value}</span>
      {progress !== undefined && <span className="ov-meter td-kpi-meter"><i style={{ width: `${Math.min(100, progress)}%` }} /></span>}
      <span className="ov-kpi-sub">{sub}</span>
    </button>
  )
}

function PanelHead({ title, note, actionLabel, onAction }: { title: string; note?: string; actionLabel?: string; onAction?: () => void }) {
  return (
    <div className="ov-panel-head">
      <h2>{title}</h2>
      {actionLabel && onAction
        ? <button type="button" className="ov-link" onClick={onAction}>{actionLabel}</button>
        : note && <span className="ov-note">{note}</span>}
    </div>
  )
}

function Empty({ text }: { text: string }) {
  return <p className="ov-empty">{text}</p>
}

function Skeleton({ rows, tall = false }: { rows: number; tall?: boolean }) {
  return (
    <div className="ov-skeleton" aria-hidden="true">
      {Array.from({ length: rows }, (_, index) => <span key={index} className={tall ? 'is-tall' : ''} />)}
    </div>
  )
}
