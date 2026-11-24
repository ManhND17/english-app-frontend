import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertTriangle, Crown, GraduationCap, Megaphone, UserPlus } from 'lucide-react'
import AreaTrendChart, { type AreaTrendDatum } from '../components/charts/AreaTrendChart'
import DonutChart, { type DonutSegment } from '../components/charts/DonutChart'
import AnimatedNumber from '../components/common/AnimatedNumber'
import EmptyIllustration from '../components/common/EmptyIllustration'
import PeriodStatsPanel from '../components/dashboard/PeriodStatsPanel'
import MessageComponent from '../components/MessageComponent'
import {
  adminDashboardService, loadRecentActivity, type RecentActivity, type SystemEventType, type SystemFeedEvent,
} from '../services/adminDashboardService'
import type { AdminAlertCode, AdminDashboardOverview, AdminDashboardStats } from '../types'
import { addDays, todayKey } from '../utils/dateRange'
import { formatNumber } from '../utils/format'
import '../styles/charts.css'
import '../styles/admin-dashboard.css'

export interface AdminOverviewPageProps {
  onNavigate?: (page: string) => void
}

const FEED_LIMIT = 6
const LIST_LIMIT = 4
const TREND_DAYS = 14

const FEED_TYPES: Record<SystemEventType, { icon: JSX.Element; label: string }> = {
  USER_JOINED: { icon: <UserPlus size={15} />, label: 'Tài khoản mới' },
  SUBSCRIPTION_ACTIVE: { icon: <Crown size={15} />, label: 'Gói cước' },
  COURSE_CREATED: { icon: <GraduationCap size={15} />, label: 'Khóa học' },
  ANNOUNCEMENT_SENT: { icon: <Megaphone size={15} />, label: 'Thông báo' },
}

/** page null: nothing to do in the admin console (a stuck background job is for the developers). */
const ALERT_ACTIONS: Record<AdminAlertCode, { label: string; page: string | null }> = {
  BACKGROUND_JOBS_STUCK: { label: 'Báo đội kỹ thuật', page: null },
  EXERCISES_LOW_SCORE: { label: 'Rà soát bài luyện', page: 'skill-exercises' },
  COURSE_TEACHER_UNAVAILABLE: { label: 'Đổi giáo viên', page: 'courses' },
  COURSE_UNSCHEDULED: { label: 'Cập nhật lịch', page: 'courses' },
  ENROLLMENT_REQUESTS_OVERDUE: { label: 'Duyệt yêu cầu', page: 'enrollment-requests' },
  SUBSCRIPTION_PAYMENT_ISSUE: { label: 'Xem thuê bao', page: 'subscriptions' },
  SUBSCRIPTIONS_ENDING_SOON: { label: 'Quản lý thuê bao', page: 'subscriptions' },
  PLACEMENT_MATRIX_GAPS: { label: 'Bổ sung câu hỏi', page: 'questions' },
  TOPICS_WITHOUT_WORDS: { label: 'Quản lý chủ đề', page: 'topics' },
  EXERCISES_IN_DRAFT: { label: 'Duyệt xuất bản', page: 'skill-exercises' },
}

function greeting(hour = new Date().getHours()) {
  if (hour < 11) return 'Chào buổi sáng'
  if (hour < 14) return 'Chào buổi trưa'
  if (hour < 18) return 'Chào buổi chiều'
  return 'Chào buổi tối'
}

const parseLocalDate = (key: string) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d) }
const dayMonth = (key: string) => new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit' }).format(parseLocalDate(key))
const percentOf = (part: number, total: number) => (total > 0 ? Math.round((part / total) * 100) : 0)

const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate())
const clock = (iso: string) => new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit' }).format(new Date(iso))

function dayGroup(iso: string) {
  const diff = Math.round((startOfDay(new Date()).getTime() - startOfDay(new Date(iso)).getTime()) / 86_400_000)
  if (diff <= 0) return 'Hôm nay'
  if (diff === 1) return 'Hôm qua'
  return new Intl.DateTimeFormat('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit' }).format(new Date(iso))
}

function ago(iso: string) {
  const minutes = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60_000))
  if (minutes < 60) return `${minutes} phút`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} giờ`
  const days = Math.round(hours / 24)
  return days < 30 ? `${days} ngày` : new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit' }).format(new Date(iso))
}

export default function AdminOverviewPage({ onNavigate }: AdminOverviewPageProps) {
  const navigate = useNavigate()
  const adminName = localStorage.getItem('english-app.fullName') || 'Quản trị viên'
  const [data, setData] = useState<AdminDashboardOverview | null>(null)
  const [activity, setActivity] = useState<RecentActivity | null>(null)
  const [trend, setTrend] = useState<AdminDashboardStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [partialFailure, setPartialFailure] = useState(false)
  const latestLoad = useRef(0)

  const go = useCallback((page: string) => {
    if (onNavigate) onNavigate(page)
    else navigate(`/${page}`)
  }, [navigate, onNavigate])

  const load = useCallback(async () => {
    const loadId = ++latestLoad.current
    setLoading(true)
    setError('')
    const today = todayKey()
    const [overview, recent, daily] = await Promise.allSettled([
      adminDashboardService.overview(),
      loadRecentActivity(),
      adminDashboardService.stats({ from: addDays(today, -(TREND_DAYS - 1)), to: today, granularity: 'DAY' }),
    ])
    if (loadId !== latestLoad.current) return
    if (overview.status === 'fulfilled') setData(overview.value)
    else setError(overview.reason instanceof Error ? overview.reason.message : 'Không thể tải dữ liệu tổng quan.')
    setActivity(recent.status === 'fulfilled' ? recent.value : { feed: [], latestCourses: [] })
    setTrend(daily.status === 'fulfilled' ? daily.value : null)
    setPartialFailure(overview.status === 'fulfilled' && daily.status === 'rejected')
    setLoading(false)
  }, [])

  useEffect(() => {
    void load()
    return () => { latestLoad.current += 1 }
  }, [load])

  const ready = !loading && data !== null

  const readiness = useMemo(() => {
    if (!data) return []
    const { content } = data
    const matrix = content.placementMatrix
    return [
      { key: 'questions', label: 'Ma trận câu hỏi đầu vào', percent: percentOf(matrix.cells - matrix.emptyCells, matrix.cells), detail: `${matrix.emptyCells} ô còn trống`, target: 'questions' },
      { key: 'skill-exercises', label: 'Bài luyện đã xuất bản', percent: percentOf(content.exercisesPublished, content.exercisesPublished + content.exercisesDraft), detail: `${formatNumber(content.exercisesDraft)} bài còn bản nháp`, target: 'skill-exercises' },
      { key: 'speaking', label: 'Kịch bản luyện nói đang mở', percent: percentOf(content.speakingActive, content.speakingTotal), detail: `${content.speakingActive}/${content.speakingTotal} kịch bản`, target: 'speaking' },
      { key: 'topics', label: 'Chủ đề có từ vựng đã xuất bản', percent: percentOf(content.topicsActive - content.topicsWithoutWords, content.topicsActive), detail: `${content.topicsWithoutWords} chủ đề chưa có từ`, target: 'topics' },
    ]
  }, [data])
  const readinessAverage = readiness.length ? Math.round(readiness.reduce((sum, row) => sum + row.percent, 0) / readiness.length) : 0

  const contentTotal = data
    ? data.content.vocabularyPublished + data.content.placementMatrix.activeQuestions + data.content.exercisesPublished
      + data.content.speakingActive + data.content.ipaPhonemes
    : 0

  const learnerTrend = useMemo(() => {
    const buckets = trend?.buckets ?? []
    const items: AreaTrendDatum[] = buckets.map(bucket => ({
      key: bucket.from,
      label: dayMonth(bucket.from),
      value: bucket.activeLearners,
      details: [`Ngày ${dayMonth(bucket.from)}`, `${formatNumber(bucket.signups)} tài khoản mới`],
    }))
    return { items }
  }, [trend])

  const paidLearners = data?.subscriptions.activeLearners ?? 0
  const premiumLearners = data?.subscriptions.activeByPlan.PREMIUM ?? 0
  const proMaxLearners = data?.subscriptions.activeByPlan.PRO_MAX ?? 0
  const planSegments = useMemo<DonutSegment[]>(() => [
    { key: 'PRO_MAX', label: 'Pro Max', value: proMaxLearners, tone: 'brand', hint: 'Không giới hạn AI' },
    { key: 'PREMIUM', label: 'Premium', value: premiumLearners, tone: 'amber', hint: 'Gói tiêu chuẩn' },
  ], [premiumLearners, proMaxLearners])

  const feedGroups = useMemo(() => {
    const groups: Array<{ label: string; items: SystemFeedEvent[] }> = []
    for (const event of (activity?.feed ?? []).slice(0, FEED_LIMIT)) {
      const label = dayGroup(event.occurredAt)
      const last = groups[groups.length - 1]
      if (last && last.label === label) last.items.push(event)
      else groups.push({ label, items: [event] })
    }
    return groups
  }, [activity])

  const todayText = new Intl.DateTimeFormat('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date())
  const syncText = data?.generatedAt ? new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit' }).format(new Date(data.generatedAt)) : null
  const alerts = data?.alerts ?? []
  const topAlert = alerts[0]
  const workloads = data?.courses.teacherWorkloads ?? []
  const maxCourses = Math.max(1, ...workloads.map(item => item.totalCourses))

  return (
    <div className="ov-page">
      <MessageComponent type="error" message={error} onClose={() => setError('')} />

      {partialFailure && !error && (
        <div className="ov-notice" role="status">
          <AlertTriangle size={16} />
          <span>Chưa tải được biểu đồ học viên có học; các số liệu khác vẫn đầy đủ.</span>
          <button type="button" className="cm-link-button" onClick={() => void load()}>Tải lại</button>
        </div>
      )}

      <header className="ov-header">
        <div className="ov-header-main">
          <span className="ov-date">{todayText}{syncText && <> · Cập nhật {syncText}</>}</span>
          <h1>{greeting()}, {adminName}</h1>
          <p>
            {ready
              ? `${formatNumber(data.users.total)} người dùng, ${formatNumber(data.courses.open)} khóa học đang mở, ${formatNumber(paidLearners)} học viên trả phí.${alerts.length > 0 ? ` Có ${alerts.length} việc cần xử lý.` : ''}`
              : 'Đang tổng hợp số liệu hệ thống…'}
          </p>
        </div>
        <nav className="ov-header-actions" aria-label="Lối tắt">
          <button type="button" className="ov-btn ov-btn--primary" onClick={() => go('courses')}>Khóa học</button>
          <button type="button" className="ov-btn" onClick={() => go('users')}>Người dùng</button>
          <button type="button" className="ov-btn" onClick={() => go('subscriptions')}>Gói cước</button>
          <button type="button" className="ov-btn" onClick={() => go('announcements')}>Thông báo</button>
        </nav>
      </header>

      {topAlert && (
        <div className={`ov-alert ov-alert--${topAlert.severity.toLowerCase()}`}>
          <p><b>Cần xử lý:</b> {topAlert.message}{topAlert.samples.length > 0 && `: ${topAlert.samples.join(', ')}`}
            {alerts.length > 1 && <span className="ov-alert-more"> (+{alerts.length - 1} việc khác)</span>}</p>
          {ALERT_ACTIONS[topAlert.code].page !== null ? (
            <button type="button" className="ov-btn ov-btn--primary" onClick={() => go(ALERT_ACTIONS[topAlert.code].page ?? 'dashboard')}>
              {ALERT_ACTIONS[topAlert.code].label}
            </button>
          ) : <span className="ov-alert-hint">{ALERT_ACTIONS[topAlert.code].label}</span>}
        </div>
      )}

      <div className="ov-kpis">
        <Kpi label="Người dùng" value={ready ? <AnimatedNumber value={data.users.total} /> : '…'}
          sub={ready ? `${formatNumber(data.users.students)} học viên · ${formatNumber(data.users.teachers)} giáo viên` : 'Đang tải…'} onClick={() => go('users')} />
        <Kpi label="Khóa học đang mở" value={ready ? `${formatNumber(data.courses.open)} / ${formatNumber(data.courses.total)}` : '…'}
          sub={ready ? `${data.courses.activeByStatus.IN_PROGRESS} đang dạy · ${data.courses.activeByStatus.ENROLLING} đang tuyển sinh` : 'Đang tải…'} onClick={() => go('courses')} />
        <Kpi dark label="Học viên trả phí" value={ready ? <AnimatedNumber value={paidLearners} /> : '…'}
          sub={ready ? `${formatNumber(premiumLearners)} Premium · ${formatNumber(proMaxLearners)} Pro Max · ${formatNumber(data.subscriptions.startedThisMonth)} mới tháng này` : 'Đang tải…'} onClick={() => go('subscriptions')} />
        <Kpi label="Học liệu" value={ready ? <AnimatedNumber value={contentTotal} /> : '…'}
          sub={ready ? `${formatNumber(data.content.vocabularyPublished)} từ · ${formatNumber(data.content.placementMatrix.activeQuestions)} câu hỏi · ${readinessAverage}% sẵn sàng` : 'Đang tải…'} onClick={() => go('vocabularies')} />
      </div>

      <div className="ov-grid">
        <PeriodStatsPanel />

        <section className="ov-panel ov-span-7">
          <PanelHead title="Học viên có học" note="Có ít nhất một buổi học; chỉ nhận XP thì không tính" />
          {ready && (
            <ul className="ov-learners" aria-label="Số học viên có học">
              <LearnerStat label="Hôm nay" value={data.learners.today} students={data.users.students} />
              <LearnerStat label="7 ngày qua" value={data.learners.last7Days} students={data.users.students} />
              <LearnerStat label="30 ngày qua" value={data.learners.last30Days} students={data.users.students} />
            </ul>
          )}
          {loading ? <Skeleton rows={1} tall /> : !trend ? <Empty text="Chưa tải được số liệu học viên có học." /> : (
            <AreaTrendChart data={learnerTrend.items} title={`Học viên có học ${TREND_DAYS} ngày gần nhất`} valueLabel="học viên" tone="brand" height={230} labelEvery={6} />
          )}
        </section>

        <section className="ov-panel ov-span-5">
          <PanelHead title="Gói trả phí" actionLabel="Chi tiết" onAction={() => go('subscriptions')} />
          {!ready ? <Skeleton rows={3} /> : (
            <>
              <DonutChart segments={planSegments} title="Học viên theo gói trả phí" centerLabel="trả phí" />
              <p className="ov-footnote">{formatNumber(Math.max(0, data.users.students - paidLearners))} học viên dùng gói Basic
                {data.subscriptions.endingSoon > 0 && <> · <b>{data.subscriptions.endingSoon}</b> gói hết hạn trong {data.subscriptions.endingSoonDays} ngày</>}</p>
            </>
          )}
        </section>

        <section className="ov-panel ov-span-5">
          <PanelHead title="Độ sẵn sàng học liệu" note={ready ? `Trung bình ${readinessAverage}%` : undefined} />
          {!ready ? <Skeleton rows={4} /> : (
            <ul className="ov-readiness">
              {readiness.map(row => (
                <li key={row.key}>
                  <button type="button" onClick={() => go(row.target)}>
                    <span className="ov-readiness-head"><strong>{row.label}</strong><b>{row.percent}%</b></span>
                    <span className="ov-meter"><i style={{ width: `${row.percent}%` }} /></span>
                    {row.percent < 100 && <small>{row.detail}</small>}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="ov-panel ov-span-7">
          <PanelHead title="Hoạt động gần đây" note="Toàn hệ thống" />
          {loading ? <Skeleton rows={5} /> : feedGroups.length === 0 ? <Empty text="Chưa có hoạt động mới." /> : (
            <div className="td-feed">
              {feedGroups.map(group => (
                <div key={group.label}>
                  <span className="td-feed-day">{group.label}</span>
                  <ol>
                    {group.items.map(event => (
                      <li key={event.id}>
                        <button type="button" className={`td-feed-item td-feed-item--${event.type.toLowerCase()}`} onClick={() => go(event.targetPage)}>
                          <span className="td-feed-icon" aria-hidden="true">{FEED_TYPES[event.type].icon}</span>
                          <span className="td-feed-body">
                            <span className="td-feed-text"><b>{event.actor}</b> {event.summary}</span>
                            <span className="td-feed-meta">
                              <span className="td-feed-tag">{FEED_TYPES[event.type].label}</span>
                              {event.meta && <span title={event.meta}>{event.meta}</span>}
                            </span>
                          </span>
                          <time dateTime={event.occurredAt} title={clock(event.occurredAt)}>{group.label === 'Hôm nay' ? `${ago(event.occurredAt)} trước` : clock(event.occurredAt)}</time>
                        </button>
                      </li>
                    ))}
                  </ol>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="ov-panel ov-span-7">
          <PanelHead title="Khóa học mới nhất" actionLabel="Tất cả" onAction={() => go('courses')} />
          {loading ? <Skeleton rows={4} /> : (activity?.latestCourses.length ?? 0) === 0 ? <Empty text="Chưa có khóa học nào." /> : (
            <ul className="ov-list">
              {activity?.latestCourses.slice(0, LIST_LIMIT).map(course => (
                <li key={course.id}>
                  <button type="button" className="ov-row" onClick={() => navigate(`/courses/${course.id}`, { state: { course } })}>
                    <span className="ov-row-main">
                      <strong title={course.name}>{course.name}</strong>
                      <small>{course.teacher?.fullName ?? 'Chưa phân công giáo viên'}</small>
                    </span>
                    {course.cefrTarget && <span className="ov-chip">{course.cefrTarget}</span>}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="ov-panel ov-span-5">
          <PanelHead title="Giáo viên phụ trách nhiều khóa học nhất" actionLabel="Người dùng" onAction={() => go('users')} />
          {!ready ? <Skeleton rows={4} /> : workloads.length === 0 ? <Empty text="Chưa có giáo viên nào được phân công." /> : (
            <ul className="ov-workloads">
              {workloads.slice(0, LIST_LIMIT).map(teacher => (
                <li key={teacher.teacherId}>
                  <span className="ov-readiness-head">
                    <strong>{teacher.fullName}</strong>
                    <small>{teacher.openCourses} đang mở / {teacher.totalCourses} khóa · {formatNumber(teacher.activeStudents)} học viên</small>
                  </span>
                  <span className="ov-meter"><i style={{ width: `${percentOf(teacher.totalCourses, maxCourses)}%` }} /></span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}

function Kpi({ label, value, sub, dark = false, onClick }: { label: string; value: ReactNode; sub: string; dark?: boolean; onClick: () => void }) {
  return (
    <button type="button" className={`ov-kpi${dark ? ' ov-kpi--dark' : ''}`} onClick={onClick}>
      <span className="ov-kpi-label">{label}</span>
      <span className="ov-kpi-value">{value}</span>
      <span className="ov-kpi-sub">{sub}</span>
    </button>
  )
}

function LearnerStat({ label, value, students }: { label: string; value: number; students: number }) {
  return (
    <li>
      <span className="ov-kpi-label">{label}</span>
      <b>{formatNumber(value)}</b>
      <small>/ {formatNumber(students)} học viên · {percentOf(value, students)}%</small>
    </li>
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
  return <div className="ov-empty"><EmptyIllustration /><p>{text}</p></div>
}

function Skeleton({ rows, tall = false }: { rows: number; tall?: boolean }) {
  return (
    <div className="ov-skeleton" aria-hidden="true">
      {Array.from({ length: rows }, (_, index) => <span key={index} className={tall ? 'is-tall' : ''} />)}
    </div>
  )
}
