import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowDownRight, ArrowUpRight, BookOpenCheck, BookOpenText, CalendarDays, CheckCircle2, ChevronRight, ClipboardList, FileCheck, FileUp, GraduationCap, Headphones, Hourglass, Mic, RefreshCw, Sparkles, SpellCheck, TrendingUp, UploadCloud, UserPlus, Users, Volume2, Zap } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import ColumnChart, { type ColumnDatum } from '../components/charts/ColumnChart'
import AnimatedNumber from '../components/common/AnimatedNumber'
import KpiCard from '../components/common/KpiCard'
import { courseInitials, coursePhase } from '../components/courses/courseDisplay'
import ParticleField from '../components/login/ParticleField'
import MessageComponent from '../components/MessageComponent'
import {
  loadTeacherDashboard,
  type ActivityType,
  type AtRiskStudent,
  type RecentActivity,
  type SkillSummary,
  type SubmissionActivityDay,
  type TeacherCourseSummary,
} from '../services/teacherDashboardService'
import type { Assignment, Course, ModuleType, SyllabusItem } from '../types'
import { moduleTypeLabels } from '../utils/assignment'
import '../styles/kpi.css'
import '../styles/charts.css'
import '../styles/teacher-overview.css'
import '../styles/admin-aurora.css'

const DAY_MS = 24 * 60 * 60 * 1000
const WEEK_DAYS = 7
const LIST_LIMIT = 5
const WEEKDAY_SHORT = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']

type AssignmentRow = { assignment: Assignment; course: Course; pending: number; late: number }
type LessonRow = { lesson: SyllabusItem; course: Course; date: Date }
type InsightsState = {
  activity: SubmissionActivityDay[]
  skills: SkillSummary[]
  atRisk: AtRiskStudent[]
  feed: RecentActivity[]
}

const SKILL_ICONS: Record<ModuleType, JSX.Element> = {
  PRONUNCIATION: <Volume2 size={16} />,
  VOCABULARY: <BookOpenCheck size={16} />,
  SPEAKING: <Mic size={16} />,
  READING: <BookOpenText size={16} />,
  LISTENING: <Headphones size={16} />,
  GRAMMAR: <SpellCheck size={16} />,
}

const SKILL_TONES: Record<ModuleType, string> = {
  PRONUNCIATION: 'violet',
  VOCABULARY: 'emerald',
  SPEAKING: 'brand',
  READING: 'blue',
  LISTENING: 'cyan',
  GRAMMAR: 'amber',
}

const ACTIVITY_META: Record<ActivityType, { icon: JSX.Element; verb: string }> = {
  SUBMITTED: { icon: <FileUp size={14} />, verb: 'đã nộp' },
  GRADED: { icon: <CheckCircle2 size={14} />, verb: 'đã được chấm' },
  ENROLLED: { icon: <UserPlus size={14} />, verb: 'đã tham gia lớp' },
  MATERIAL_UPLOADED: { icon: <UploadCloud size={14} />, verb: 'tài liệu mới' },
}

const REASON_LABELS: Record<AtRiskStudent['reason'], string> = {
  INACTIVE: 'Ít hoạt động',
  LOW_SCORE: 'Điểm thấp',
  LATE_SUBMISSIONS: 'Thiếu bài',
}

const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate())

const parseLocalDate = (value: string) => {
  const [y, m, d] = value.split('-').map(Number)
  return new Date(y, m - 1, d)
}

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
  const [insights, setInsights] = useState<InsightsState | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedDay, setSelectedDay] = useState(() => startOfDay(new Date()).getTime())

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await loadTeacherDashboard()
      setSummaries(data.courses)
      setInsights({
        activity: data.activity,
        skills: data.skills,
        atRisk: data.atRisk,
        feed: data.feed,
      })
      if (data.failedCourses > 0) setError(`Không tải được dữ liệu của ${data.failedCourses} khóa học.`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải trang tổng quan.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const today = useMemo(() => startOfDay(new Date()), [])
  const view = useMemo(() => {
    const activeCourses = summaries.filter(item => item.course.isActive)
    const rows: AssignmentRow[] = summaries.flatMap(item =>
      item.assignments.map(assignment => ({
        assignment,
        course: item.course,
        pending: Math.max(0, (assignment.submissionStats?.submittedCount ?? 0) - (assignment.submissionStats?.gradedCount ?? 0)),
        late: assignment.submissionStats?.lateCount ?? 0,
      }))
    )
    const expected = rows.reduce((sum, row) => sum + (row.assignment.submissionStats?.activeStudents ?? 0), 0)
    const submitted = rows.reduce((sum, row) => sum + (row.assignment.submissionStats?.submittedCount ?? 0), 0)
    const lessons: LessonRow[] = summaries
      .flatMap(item =>
        item.lessons
          .filter(lesson => lesson.scheduledDate)
          .map(lesson => ({ lesson, course: item.course, date: parseLocalDate(lesson.scheduledDate as string) }))
      )
      .filter(row => row.date.getTime() >= today.getTime() && row.date.getTime() < today.getTime() + WEEK_DAYS * DAY_MS)
      .sort((a, b) => a.date.getTime() - b.date.getTime())

    return {
      activeCourses,
      activeStudents: summaries.reduce((sum, item) => sum + item.activeStudents, 0),
      pendingTotal: rows.reduce((sum, row) => sum + row.pending, 0),
      lateTotal: rows.reduce((sum, row) => sum + row.late, 0),
      submitRate: expected > 0 ? Math.round((submitted / expected) * 100) : null,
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
      const isToday = date.getTime() === todayKey
      return {
        key: day.date,
        label: `${WEEKDAY_SHORT[date.getDay()]} ${date.getDate()}`,
        value: day.submitted,
        tone: isToday ? 'brand' : 'blue',
        details: [`Đã chấm: ${day.graded}`, new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit' }).format(date)],
        highlight: isToday,
      }
    })
    const thisWeek = activity.slice(-WEEK_DAYS).reduce((sum, day) => sum + day.submitted, 0)
    const lastWeek = activity.slice(-WEEK_DAYS * 2, -WEEK_DAYS).reduce((sum, day) => sum + day.submitted, 0)
    const delta = lastWeek > 0 ? Math.round(((thisWeek - lastWeek) / lastWeek) * 100) : null
    return { data, thisWeek, delta }
  }, [insights, today])

  const weekStrip = useMemo(
    () =>
      Array.from({ length: WEEK_DAYS }, (_, index) => {
        const date = new Date(today.getTime() + index * DAY_MS)
        return { key: date.getTime(), date, count: view.lessons.filter(row => row.date.getTime() === date.getTime()).length }
      }),
    [today, view.lessons]
  )

  const dayLessons = view.lessons.filter(row => row.date.getTime() === selectedDay)
  const openGrading = (row: AssignmentRow) => navigate(`/submissions?courseId=${row.course.id}&assignmentId=${row.assignment.id}`)
  const todayText = new Intl.DateTimeFormat('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date())

  return (
    <div className="to-page">
      <MessageComponent type="error" message={error} onClose={() => setError('')} />

      <section className="to-hero">
        <ParticleField />
        <div className="to-hero-glow to-hero-glow--one" aria-hidden="true" />
        <div className="to-hero-glow to-hero-glow--two" aria-hidden="true" />

        <div className="to-hero-main">
          <div className="to-hero-chips">
            <span className="to-hero-pill to-hero-pill--live">
              <i aria-hidden="true" />
              <span>Teacher Studio · Live</span>
            </span>
            <span className="to-hero-pill">
              <Zap size={12} aria-hidden="true" />
              <span>{todayText}</span>
            </span>
          </div>
          <h1>{greeting()}, <span>{name}</span></h1>
          <p>
            {loading ? (
              'Đang tổng hợp dữ liệu lớp học theo thời gian thực…'
            ) : view.pendingTotal > 0 ? (
              <>
                Bạn có <b>{view.pendingTotal} bài nộp</b> đang chờ chấm
                {view.lessons.length ? <> và <b>{view.lessons.length} buổi học</b> trong tuần này</> : null}.
              </>
            ) : (
              'Mọi bài nộp đã được chấm điểm đầy đủ. Chúc bạn một ngày giảng dạy tràn đầy cảm hứng!'
            )}
          </p>
        </div>

        <div className="to-hero-actions">
          <button
            type="button"
            className="to-hero-btn to-hero-btn--primary"
            onClick={() => navigate(view.activeCourses[0] ? `/assignments?courseId=${view.activeCourses[0].course.id}&new=1` : '/assignments')}
          >
            <ClipboardList size={15} />
            <span>Giao bài tập</span>
          </button>
          <button type="button" className="to-hero-btn" onClick={() => navigate('/submissions')}>
            <FileCheck size={15} />
            <span>Chấm bài</span>
          </button>
          <button type="button" className="to-hero-btn" onClick={() => navigate('/resources?tab=materials')}>
            <UploadCloud size={15} />
            <span>Tải tài liệu</span>
          </button>
          <button
            type="button"
            className="to-hero-btn to-hero-btn--icon"
            title="Làm mới"
            aria-label="Làm mới"
            disabled={loading}
            onClick={() => void load()}
          >
            <RefreshCw size={15} className={loading ? 'cm-spin' : ''} />
          </button>
        </div>
      </section>

      <div className="sm-kpi-grid">
        <KpiCard
          variant="vivid"
          tone="blue"
          icon={<GraduationCap size={19} />}
          label="Khóa học phụ trách"
          value={loading ? '…' : <AnimatedNumber value={summaries.length} />}
          badge={!loading ? `${view.activeCourses.length} đang mở` : undefined}
          sub="Các lớp được phân công giảng dạy"
          onClick={() => navigate('/courses')}
        />
        <KpiCard
          variant="vivid"
          tone="cyan"
          icon={<Users size={19} />}
          label="Học viên đang học"
          value={loading ? '…' : <AnimatedNumber value={view.activeStudents} />}
          sub="Tổng sĩ số học viên active"
          onClick={() => navigate('/students')}
        />
        <KpiCard
          variant="vivid"
          tone="amber"
          icon={<Hourglass size={19} />}
          label="Bài cần chấm"
          value={loading ? '…' : <AnimatedNumber value={view.pendingTotal} />}
          badge={!loading && view.lateTotal > 0 ? `${view.lateTotal} nộp trễ` : undefined}
          badgeTone={view.lateTotal > 0 ? 'warn' : 'neutral'}
          sub={view.lateTotal > 0 ? `Ưu tiên xử lý ${view.lateTotal} bài trễ hạn` : 'Bài nộp đang chờ phản hồi'}
          onClick={() => navigate('/submissions')}
        />
        <KpiCard
          variant="vivid"
          tone="emerald"
          icon={<TrendingUp size={19} />}
          label="Tỷ lệ nộp bài"
          value={loading ? '…' : view.submitRate === null ? '—' : <AnimatedNumber value={view.submitRate} suffix="%" />}
          sub={view.expected > 0 ? `${view.submitted}/${view.expected} lượt hoàn thành` : 'Chưa giao bài tập'}
          progress={view.submitRate ?? undefined}
          onClick={() => navigate('/assignments')}
        />
      </div>

      <div className="to-grid">
        <section className="to-panel to-span-8">
          <PanelHead icon={<TrendingUp size={17} />} tone="blue" title="Hoạt động nộp bài thực tế" subtitle="14 ngày gần nhất từ các lớp phụ trách" />
          {loading || !insights ? (
            <PanelSkeleton rows={1} tall />
          ) : (
            <>
              <div className="to-chart-summary">
                <span className="to-chart-total">{chart.thisWeek}</span>
                <span className="to-chart-caption">bài nộp ghi nhận trong 7 ngày qua</span>
                {chart.delta !== null && (
                  <span className={`to-delta${chart.delta >= 0 ? ' to-delta--up' : ' to-delta--down'}`}>
                    {chart.delta >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                    {Math.abs(chart.delta)}% so với tuần trước
                  </span>
                )}
              </div>
              <ColumnChart data={chart.data} title="Số bài nộp theo ngày" valueLabel="bài nộp" labelEvery={2} tone="blue" />
            </>
          )}
        </section>

        <section className="to-panel to-span-4">
          <PanelHead icon={<Sparkles size={17} />} tone="violet" title="Năng lực theo kỹ năng" subtitle="Điểm trung bình các bài đã chấm" />
          {loading || !insights ? (
            <PanelSkeleton rows={3} />
          ) : insights.skills.length === 0 ? (
            <PanelEmpty text="Chưa có bài tập nào được giao trong các khóa học." />
          ) : (
            <ul className="to-skills">
              {insights.skills.map(skill => {
                const score = skill.averageScore ?? 0
                const tone = SKILL_TONES[skill.moduleType]
                return (
                  <li key={skill.moduleType} className={`to-skill-item to-skill-item--${tone}`}>
                    <div className="to-skill-head">
                      <span className="to-skill-icon" aria-hidden="true">{SKILL_ICONS[skill.moduleType]}</span>
                      <span className="to-skill-name">
                        <strong>{moduleTypeLabels[skill.moduleType]}</strong>
                        <small>{skill.assignmentCount} bài giao · {skill.attempts} lượt nộp</small>
                      </span>
                      <span className="to-skill-score">
                        {skill.averageScore !== null ? (
                          <>{skill.averageScore}<small>/100</small></>
                        ) : (
                          <small>Chưa chấm</small>
                        )}
                      </span>
                    </div>
                    <div className="to-meter" role="meter" aria-valuenow={score} aria-valuemin={0} aria-valuemax={100} aria-label={moduleTypeLabels[skill.moduleType]}>
                      <i style={{ width: `${score}%` }} />
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        <section className="to-panel to-span-4">
          <PanelHead icon={<FileCheck size={17} />} tone="brand" title="Chờ chấm điểm" actionLabel="Xem tất cả" onAction={() => navigate('/submissions')} />
          {loading ? (
            <PanelSkeleton rows={4} />
          ) : view.toGrade.length === 0 ? (
            <PanelEmpty icon={<CheckCircle2 size={22} />} text="Tuyệt vời! Không còn bài nào chờ chấm." />
          ) : (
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

        <section className="to-panel to-span-4">
          <PanelHead icon={<Users size={17} />} tone="rose" title="Học viên cần chú ý" actionLabel="Học viên" onAction={() => navigate('/students')} />
          {loading || !insights ? (
            <PanelSkeleton rows={4} />
          ) : insights.atRisk.length === 0 ? (
            <PanelEmpty icon={<CheckCircle2 size={22} />} text="Tất cả học viên đang theo kịp tiến độ." />
          ) : (
            <ul className="to-list">
              {insights.atRisk.map(student => (
                <li key={student.studentId}>
                  <button type="button" className="to-row" onClick={() => navigate(`/students/${student.courseId}/${student.studentId}`)}>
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

        <section className="to-panel to-span-4">
          <PanelHead icon={<CalendarDays size={17} />} tone="emerald" title="Lịch dạy tuần này" actionLabel="Lộ trình" onAction={() => navigate('/resources?tab=syllabus')} />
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
          {loading ? (
            <PanelSkeleton rows={2} />
          ) : dayLessons.length === 0 ? (
            <PanelEmpty text={`Không có buổi học ${dayLabel(new Date(selectedDay), today).toLowerCase()}.`} />
          ) : (
            <ul className="to-list">
              {dayLessons.map(row => (
                <li key={row.lesson.id}>
                  <button type="button" className="to-row" onClick={() => navigate(`/resources?courseId=${row.course.id}&tab=syllabus`)}>
                    <span className="rs-week">T{row.lesson.weekNumber}</span>
                    <span className="to-row-main">
                      <strong title={row.lesson.title}>{row.lesson.title}</strong>
                      <small>{row.course.name}</small>
                    </span>
                    <ChevronRight size={16} className="to-row-arrow" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="to-panel to-span-8">
          <PanelHead icon={<GraduationCap size={17} />} tone="blue" title="Lớp học của tôi" actionLabel="Tất cả khóa học" onAction={() => navigate('/courses')} />
          {loading ? (
            <PanelSkeleton rows={2} tall />
          ) : summaries.length === 0 ? (
            <PanelEmpty text="Bạn chưa được phân công phụ trách khóa học nào." />
          ) : (
            <div className="to-courses">
              {summaries.map(item => {
                const phase = coursePhase(item.course)
                return (
                  <button
                    key={item.course.id}
                    type="button"
                    className={`to-course${item.course.isActive ? '' : ' to-course--inactive'}`}
                    onClick={() => navigate(`/courses/${item.course.id}`, { state: { course: item.course } })}
                  >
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

        <section className="to-panel to-span-4">
          <PanelHead icon={<Sparkles size={17} />} tone="amber" title="Hoạt động gần đây" subtitle="Từ học viên và tài liệu lớp" />
          {loading || !insights ? (
            <PanelSkeleton rows={5} />
          ) : insights.feed.length === 0 ? (
            <PanelEmpty text="Chưa có hoạt động mới nào trong các lớp." />
          ) : (
            <ol className="to-feed">
              {insights.feed.map(item => (
                <li key={item.id}>
                  <span className={`to-feed-icon to-feed-icon--${item.type.toLowerCase()}`} aria-hidden="true">{ACTIVITY_META[item.type].icon}</span>
                  <span className="to-feed-text">
                    {item.type === 'MATERIAL_UPLOADED' ? (
                      <><b>{item.targetTitle}</b> được tải lên lớp {item.courseName}</>
                    ) : item.type === 'ENROLLED' ? (
                      <><b>{item.actorName}</b> {ACTIVITY_META[item.type].verb} {item.courseName}</>
                    ) : (
                      <><b>{item.actorName}</b> {ACTIVITY_META[item.type].verb} “{item.targetTitle}”</>
                    )}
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
  tone?: 'brand' | 'blue' | 'emerald' | 'violet' | 'amber' | 'rose'
  actionLabel?: string
  onAction?: () => void
}

function PanelHead({ icon, title, subtitle, tone = 'brand', actionLabel, onAction }: PanelHeadProps) {
  return (
    <div className="to-panel-head">
      <h2>
        <span className={`to-panel-icon to-panel-icon--${tone}`} aria-hidden="true">{icon}</span>
        <span className="to-panel-title">
          <span>{title}</span>
          {subtitle && <small>{subtitle}</small>}
        </span>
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
