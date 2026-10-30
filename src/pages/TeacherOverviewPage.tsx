import { useCallback, useEffect, useMemo, useState } from 'react'
import { AlarmClock, ArrowDownRight, ArrowRight, ArrowUpRight, Award, BookOpenCheck, BookOpenText, CheckCircle2, ChevronRight, ClipboardList, FileCheck, FileUp, GraduationCap, Headphones, Hourglass, Mic, RefreshCw, Sparkles, SpellCheck, Target, TrendingUp, UploadCloud, UserPlus, Users, Volume2 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import Button from '../components/common/Button'
import KpiCard from '../components/common/KpiCard'
import MessageComponent from '../components/MessageComponent'
import ColumnChart, { type ColumnDatum } from '../components/charts/ColumnChart'
import { courseInitials, coursePhase } from '../components/courses/courseDisplay'
import { loadTeacherDashboard, type TeacherCourseSummary } from '../services/teacherDashboardService'
import { teacherDashboardInsights, type ActivityDay, type ActivityType, type AtRiskStudent, type CommonMistakes, type FinalResult, type RecentActivity, type SkillSummary } from '../services/teacherDashboardInsightsService'
import { optimizedImageUrl } from '../utils/image'
import type { Assignment, Course, ModuleType } from '../types'
import { moduleTypeLabels } from '../utils/assignment'

const WEEK_DAYS = 7
const LIST_LIMIT = 5
const ACTIVITY_DAYS = 14
const FEED_LIMIT = 6
/** Assignments whose deadline is within this many days show in "Sắp đến hạn". */
const DUE_SOON_DAYS = 3
const DAY_MS = 24 * 60 * 60 * 1000
const WEEKDAY_SHORT = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']

type AssignmentRow = { assignment: Assignment; course: Course; pending: number; late: number }
type DueRow = { assignment: Assignment; course: Course; deadline: Date; submitted: number; expected: number }
type Insights = { activity: ActivityDay[]; skills: SkillSummary[]; atRisk: AtRiskStudent[]; feed: RecentActivity[]; finals: FinalResult[]; mistakes: CommonMistakes }
const EMPTY_INSIGHTS: Insights = { activity: [], skills: [], atRisk: [], feed: [], finals: [], mistakes: { words: [], phonemes: [] } }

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

const REASON_LABELS: Record<AtRiskStudent['reason'], string> = { NO_PLAN: 'Hết gói', INACTIVE: 'Ít hoạt động', LOW_SCORE: 'Điểm thấp', LATE_SUBMISSIONS: 'Nộp trễ' }

/** The number behind a flag, in words. */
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

export default function TeacherOverviewPage() {
  const navigate = useNavigate()
  const name = localStorage.getItem('english-app.fullName') || 'Giáo viên'
  const [summaries, setSummaries] = useState<TeacherCourseSummary[]>([])
  const [insights, setInsights] = useState<Insights | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await loadTeacherDashboard()
      setSummaries(data.courses)
      if (data.failedCourses > 0) setError(`Không tải được dữ liệu của ${data.failedCourses} khóa học.`)
      // Each panel has its own request: one failing leaves its panel empty, not the whole page.
      const results = await Promise.allSettled([
        teacherDashboardInsights.submissionActivity(ACTIVITY_DAYS),
        teacherDashboardInsights.skillSummary(),
        teacherDashboardInsights.atRiskStudents(LIST_LIMIT),
        teacherDashboardInsights.recentActivity(FEED_LIMIT),
        teacherDashboardInsights.finalAssessments(LIST_LIMIT),
        teacherDashboardInsights.commonMistakes(),
      ] as const)
      const value = <T,>(result: PromiseSettledResult<T>, fallback: T) => (result.status === 'fulfilled' ? result.value : fallback)
      setInsights({
        activity: value(results[0], EMPTY_INSIGHTS.activity),
        skills: value(results[1], EMPTY_INSIGHTS.skills),
        atRisk: value(results[2], EMPTY_INSIGHTS.atRisk),
        feed: value(results[3], EMPTY_INSIGHTS.feed),
        finals: value(results[4], EMPTY_INSIGHTS.finals),
        mistakes: value(results[5], EMPTY_INSIGHTS.mistakes),
      })
      if (results.some(result => result.status === 'rejected')) setError('Không tải được một số số liệu tổng quan.')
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
      submitRate: expected > 0 ? Math.round(submitted / expected * 100) : null,
      submitted,
      expected,
      toGrade: rows.filter(row => row.pending > 0).sort((a, b) => b.late - a.late || b.pending - a.pending).slice(0, LIST_LIMIT),
      dueSoon,
    }
  }, [summaries])

  const chart = useMemo(() => {
    const activity = insights?.activity ?? []
    const todayKey = today.getTime()
    const data: ColumnDatum[] = activity.map(day => {
      const date = parseLocalDate(day.date)
      return {
        key: day.date,
        label: `${WEEKDAY_SHORT[date.getDay()]} ${date.getDate()}`,
        value: day.submitted,
        details: [
          `Đã chấm: ${day.graded}`,
          `Học viên tự học: ${day.activeLearners} · ${day.studyMinutes} phút`,
          new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit' }).format(date),
        ],
        highlight: date.getTime() === todayKey,
      }
    })
    const thisWeek = activity.slice(-WEEK_DAYS).reduce((sum, day) => sum + day.submitted, 0)
    const lastWeek = activity.slice(-WEEK_DAYS * 2, -WEEK_DAYS).reduce((sum, day) => sum + day.submitted, 0)
    const delta = lastWeek > 0 ? Math.round((thisWeek - lastWeek) / lastWeek * 100) : null
    const studyMinutes = activity.slice(-WEEK_DAYS).reduce((sum, day) => sum + day.studyMinutes, 0)
    return { data, thisWeek, delta, studyMinutes }
  }, [insights, today])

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
              : view.pendingTotal > 0 ? <>Bạn có <b>{view.pendingTotal} bài nộp</b> đang chờ chấm.</>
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
          <PanelHead icon={<TrendingUp size={17} />} title="Hoạt động nộp bài" subtitle={`${ACTIVITY_DAYS} ngày gần nhất`} />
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
                <span className="to-chart-caption to-chart-study">· học viên tự học {chart.studyMinutes} phút</span>
              </div>
              <ColumnChart data={chart.data} title="Số bài nộp theo ngày" valueLabel="bài nộp" labelEvery={2} />
            </>
          )}
        </section>

        {/* ── Skill averages (mock) ── */}
        <section className="to-panel to-span-4">
          <PanelHead icon={<Sparkles size={17} />} title="Năng lực học viên" subtitle="Điểm TB bài đã chấm, 30 ngày" />
          {loading || !insights ? <PanelSkeleton rows={3} /> : insights.skills.every(skill => skill.averageScore === null) ? <PanelEmpty text="Chưa có bài nào được chấm trong 30 ngày." /> : (
            <ul className="to-skills">
              {[...insights.skills].sort((a, b) => b.attempts - a.attempts).map(skill => {
                const score = skill.averageScore
                const delta = score !== null && skill.previousAverage !== null ? score - skill.previousAverage : null
                return (
                  <li key={skill.moduleType} className={score === null ? 'to-skill--empty' : undefined}>
                    <div className="to-skill-head">
                      <span className="to-skill-icon" aria-hidden="true">{SKILL_ICONS[skill.moduleType]}</span>
                      <span className="to-skill-name"><strong>{moduleTypeLabels[skill.moduleType]}</strong><small>{score === null ? 'Chưa có dữ liệu' : `${skill.attempts} lượt chấm`}</small></span>
                      {score !== null && <span className="to-skill-score">{score}<small>/100</small></span>}
                    </div>
                    {score !== null && (
                      <div className="to-meter" role="meter" aria-valuenow={score} aria-valuemin={0} aria-valuemax={100} aria-label={moduleTypeLabels[skill.moduleType]}>
                        <i style={{ width: `${score}%` }} />
                      </div>
                    )}
                    {delta !== null && (
                      <span className={`to-delta${delta >= 0 ? ' to-delta--up' : ' to-delta--down'}`}>
                        {delta >= 0 ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}{delta >= 0 ? '+' : ''}{delta} điểm so với 30 ngày trước
                      </span>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        {/* ── Waiting for grading ── */}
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

        {/* ── Due soon (from the assignments already loaded) ── */}
        <section className="to-panel to-span-4">
          <PanelHead icon={<AlarmClock size={17} />} title="Sắp đến hạn" subtitle={`${DUE_SOON_DAYS} ngày tới`} actionLabel="Bài tập" onAction={() => navigate('/assignments')} />
          {loading ? <PanelSkeleton rows={4} /> : view.dueSoon.length === 0 ? <PanelEmpty text={`Không có bài nào hết hạn trong ${DUE_SOON_DAYS} ngày tới.`} /> : (
            <ul className="to-list">
              {view.dueSoon.map(row => {
                const rate = row.expected > 0 ? Math.round(row.submitted / row.expected * 100) : 0
                return (
                  <li key={row.assignment.id}>
                    <button type="button" className="to-row" onClick={() => navigate(`/submissions?courseId=${row.course.id}&assignmentId=${row.assignment.id}`)}>
                      <span className="to-row-main">
                        <strong title={row.assignment.title}>{row.assignment.title}</strong>
                        <small>{row.course.name} · {dueText(row.deadline)}</small>
                        <span className="sm-progress to-due-progress"><span className="sm-progress-track"><i style={{ width: `${rate}%` }} /></span></span>
                      </span>
                      <span className={`to-tag${rate < 50 ? ' to-tag--warn' : ' to-tag--ok'}`}>{row.submitted}/{row.expected} nộp</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        {/* ── Students needing attention ── */}
        <section className="to-panel to-span-4">
          <PanelHead icon={<Users size={17} />} title="Học viên cần chú ý" actionLabel="Học viên" onAction={() => navigate('/students')} />
          {loading || !insights ? <PanelSkeleton rows={4} /> : insights.atRisk.length === 0 ? <PanelEmpty icon={<CheckCircle2 size={22} />} text="Tất cả học viên đang theo kịp tiến độ." /> : (
            <ul className="to-list">
              {insights.atRisk.map(student => (
                <li key={student.studentId}>
                  <button type="button" className="to-row" onClick={() => navigate(`/students/${student.courseId}/${student.studentId}`)}>
                    <Avatar name={student.fullName} url={student.avatarUrl} />
                    <span className="to-row-main">
                      <strong>{student.fullName}</strong>
                      <small title={riskDetail(student)}>{student.courseName} · {riskDetail(student)}</small>
                    </span>
                    <span className={`to-tag to-tag--${student.reason.toLowerCase()}`}>{REASON_LABELS[student.reason]}</span>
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

        {/* ── Recent final assessments ── */}
        <section className="to-panel to-span-4">
          <PanelHead icon={<Award size={17} />} title="Kết quả cuối khóa" subtitle="Mới nhất" />
          {loading || !insights ? <PanelSkeleton rows={4} /> : insights.finals.length === 0 ? <PanelEmpty text="Chưa có học viên nào làm bài kiểm tra cuối khóa." /> : (
            <ul className="to-list">
              {insights.finals.map(result => (
                <li key={result.assessmentId}>
                  <button type="button" className="to-row" onClick={() => navigate(`/students/${result.courseId}/${result.studentId}`)}>
                    <Avatar name={result.fullName} url={result.avatarUrl} />
                    <span className="to-row-main">
                      <strong>{result.fullName}</strong>
                      <small>{result.courseName} · {relativeTime(result.completedAt)}</small>
                    </span>
                    {result.skipped ? <span className="to-tag to-tag--inactive">Bỏ qua</span> : (
                      <span className="to-cefr">
                        {result.cefrBefore && <><span>{result.cefrBefore}</span><ArrowRight size={12} aria-hidden="true" /></>}
                        <b className={result.cefrBefore && result.cefrAfter > result.cefrBefore ? 'to-cefr--up' : undefined}>{result.cefrAfter}</b>
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* ── What the class gets wrong ── */}
        <section className="to-panel to-span-8">
          <PanelHead icon={<Target size={17} />} title="Lỗi phổ biến của lớp" subtitle="Gợi ý nội dung cần ôn lại" />
          {loading || !insights ? <PanelSkeleton rows={3} /> : (
            <div className="to-mistakes">
              <div>
                <h3>Từ vựng hay sai</h3>
                {insights.mistakes.words.length === 0 ? <p className="to-mistakes-empty">Chưa có dữ liệu.</p> : (
                  <ol className="to-mistake-list">
                    {insights.mistakes.words.map(word => {
                      const total = word.incorrect + word.correct
                      return (
                        <li key={word.vocabularyId}>
                          <span className="to-row-main">
                            <strong>{word.word}</strong>
                            <small title={word.definitionVi}>{word.definitionVi}</small>
                          </span>
                          <span className="to-mistake-stat">
                            <b>{word.incorrect} lần sai</b>
                            <small>{word.students} học viên{total > 0 ? ` · đúng ${Math.round(word.correct / total * 100)}%` : ''}</small>
                          </span>
                        </li>
                      )
                    })}
                  </ol>
                )}
              </div>
              <div>
                <h3>Âm phát âm yếu (30 ngày)</h3>
                {insights.mistakes.phonemes.length === 0 ? <p className="to-mistakes-empty">Chưa có dữ liệu.</p> : (
                  <ol className="to-mistake-list">
                    {insights.mistakes.phonemes.map(phoneme => (
                      <li key={phoneme.symbol}>
                        <span className="to-phoneme">/{phoneme.symbol}/</span>
                        <span className="to-row-main">
                          <span className="sm-progress"><span className="sm-progress-track"><i style={{ width: `${phoneme.averageScore}%` }} /></span></span>
                          <small>{phoneme.practiceCount} lượt luyện</small>
                        </span>
                        <span className="to-mistake-stat"><b>{phoneme.averageScore}/100</b></span>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </div>
          )}
        </section>

        {/* ── Recent activity ── */}
        <section className="to-panel to-span-4">
          <PanelHead icon={<Sparkles size={17} />} title="Hoạt động gần đây" />
          {loading || !insights ? <PanelSkeleton rows={5} /> : insights.feed.length === 0 ? <PanelEmpty text="Chưa có hoạt động nào." /> : (
            <ol className="to-feed">
              {insights.feed.map((item, index) => (
                <li key={`${item.type}-${item.occurredAt}-${index}`}>
                  <span className={`to-feed-icon to-feed-icon--${item.type.toLowerCase()}`} aria-hidden="true">{ACTIVITY_META[item.type].icon}</span>
                  <span className="to-feed-text">
                    {item.type === 'MATERIAL_UPLOADED'
                      ? <><b>{item.title}</b> được tải lên lớp {item.courseName}</>
                      : item.type === 'ENROLLED'
                        ? <><b>{item.actorName}</b> {ACTIVITY_META[item.type].verb} {item.courseName}</>
                        : <><b>{item.actorName}</b> {ACTIVITY_META[item.type].verb} “{item.title}”</>}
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
  actionLabel?: string
  onAction?: () => void
}

function PanelHead({ icon, title, subtitle, actionLabel, onAction }: PanelHeadProps) {
  return (
    <div className="to-panel-head">
      <h2>
        <span className="to-panel-icon" aria-hidden="true">{icon}</span>
        <span className="to-panel-title"><span>{title}</span>{subtitle && <small>{subtitle}</small>}</span>
      </h2>
      {actionLabel && onAction && <button type="button" className="cm-link-button" onClick={onAction}>{actionLabel}</button>}
    </div>
  )
}

function Avatar({ name, url }: { name: string; url?: string | null }) {
  return url
    ? <img className="sm-avatar user-avatar-img" src={optimizedImageUrl(url, 'thumb')} alt="" loading="lazy" decoding="async" />
    : <span className="sm-avatar" aria-hidden="true">{initials(name)}</span>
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
