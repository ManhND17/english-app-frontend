import { type ReactNode, useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertTriangle, Crown, GraduationCap, Megaphone, UserPlus } from 'lucide-react'
import AreaTrendChart, { type AreaTrendDatum } from '../components/charts/AreaTrendChart'
import DonutChart, { type DonutSegment } from '../components/charts/DonutChart'
import AnimatedNumber from '../components/common/AnimatedNumber'
import EmptyIllustration from '../components/common/EmptyIllustration'
import PeriodStatsPanel from '../components/dashboard/PeriodStatsPanel'
import MessageComponent from '../components/MessageComponent'
import { CEFR_ORDER, loadAdminDashboard, type AdminDashboardData, type SystemEventType, type SystemFeedEvent } from '../services/adminDashboardService'
import { formatNumber } from '../utils/format'
import '../styles/charts.css'
import '../styles/admin-dashboard.css'

export interface AdminOverviewPageProps {
  onNavigate?: (page: string) => void
}

const PLACEMENT_SKILL_COUNT = 5
const FEED_LIMIT = 6

/** One tinted bubble and tag per kind of system event. */
const FEED_TYPES: Record<SystemEventType, { icon: JSX.Element; label: string }> = {
  USER_JOINED: { icon: <UserPlus size={15} />, label: 'Tài khoản mới' },
  SUBSCRIPTION_ACTIVE: { icon: <Crown size={15} />, label: 'Gói cước' },
  COURSE_CREATED: { icon: <GraduationCap size={15} />, label: 'Khóa học' },
  ANNOUNCEMENT_SENT: { icon: <Megaphone size={15} />, label: 'Thông báo' },
}
const LIST_LIMIT = 4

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

/** "Hôm nay", "Hôm qua", else the weekday and date: the feed is grouped by it. */
function dayGroup(iso: string) {
  const diff = Math.round((startOfDay(new Date()).getTime() - startOfDay(new Date(iso)).getTime()) / 86_400_000)
  if (diff <= 0) return 'Hôm nay'
  if (diff === 1) return 'Hôm qua'
  return new Intl.DateTimeFormat('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit' }).format(new Date(iso))
}

/** "34 phút", "4 giờ", "2 ngày"; older than a month as a date. */
function ago(iso: string) {
  const minutes = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60_000))
  if (minutes < 60) return `${minutes} phút`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} giờ`
  const days = Math.round(hours / 24)
  return days < 30 ? `${days} ngày` : new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit' }).format(new Date(iso))
}

/** The admin overview: header with the day's summary, the most urgent task, four figures, then six panels. */
export default function AdminOverviewPage({ onNavigate }: AdminOverviewPageProps) {
  const navigate = useNavigate()
  const adminName = localStorage.getItem('english-app.fullName') || 'Quản trị viên'
  const [data, setData] = useState<AdminDashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const go = useCallback((page: string) => {
    if (onNavigate) onNavigate(page)
    else navigate(`/${page}`)
  }, [navigate, onNavigate])

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setData(await loadAdminDashboard())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải dữ liệu tổng quan.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void load() }, [load])

  const ready = !loading && data !== null

  const readiness = useMemo(() => {
    if (!data) return []
    const { content } = data
    const matrixSlots = CEFR_ORDER.length * PLACEMENT_SKILL_COUNT
    return [
      { key: 'questions', label: 'Ma trận câu hỏi đầu vào', percent: percentOf(matrixSlots - content.emptyMatrixCells, matrixSlots), detail: `${content.emptyMatrixCells} ô còn trống`, target: 'questions' },
      { key: 'skill-exercises', label: 'Bài luyện đã xuất bản', percent: percentOf(content.exercisesPublished, content.exercisesTotal), detail: `${formatNumber(content.exercisesPublished)}/${formatNumber(content.exercisesTotal)} bài`, target: 'skill-exercises' },
      { key: 'speaking', label: 'Kịch bản luyện nói đang mở', percent: percentOf(content.speakingActive, content.speakingTotal), detail: `${content.speakingActive}/${content.speakingTotal} kịch bản`, target: 'speaking' },
      { key: 'topics', label: 'Chủ đề có từ vựng', percent: percentOf(Math.max(0, content.topicsActive - content.emptyTopicsCount), content.topicsActive), detail: `${content.emptyTopicsCount} chủ đề chưa có từ`, target: 'topics' },
    ]
  }, [data])
  const readinessAverage = readiness.length ? Math.round(readiness.reduce((sum, row) => sum + row.percent, 0) / readiness.length) : 0

  const contentTotal = data
    ? data.content.vocabularyTotal + data.content.questionsActive + data.content.exercisesPublished + data.content.speakingActive + data.content.ipaTotal
    : 0

  const signups = useMemo(() => {
    const points = data?.users.dailySignups ?? []
    const items: AreaTrendDatum[] = points.map(point => ({
      key: point.date, label: dayMonth(point.date), value: point.count, details: [`Ngày ${dayMonth(point.date)}`],
    }))
    return { items, total: points.reduce((sum, point) => sum + point.count, 0) }
  }, [data])

  const planSegments = useMemo<DonutSegment[]>(() => (data ? [
    { key: 'PRO_MAX', label: 'Pro Max', value: data.subscriptions.proMaxLearners, tone: 'brand', hint: 'Không giới hạn AI' },
    { key: 'PREMIUM', label: 'Premium', value: data.subscriptions.premiumLearners, tone: 'amber', hint: 'Gói tiêu chuẩn' },
  ] : []), [data])

  const feedGroups = useMemo(() => {
    const groups: Array<{ label: string; items: SystemFeedEvent[] }> = []
    for (const event of (data?.feed ?? []).slice(0, FEED_LIMIT)) {
      const label = dayGroup(event.occurredAt)
      const last = groups[groups.length - 1]
      if (last && last.label === label) last.items.push(event)
      else groups.push({ label, items: [event] })
    }
    return groups
  }, [data])

  const todayText = new Intl.DateTimeFormat('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date())
  const syncText = data?.fetchedAt ? new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit' }).format(new Date(data.fetchedAt)) : null
  const alerts = data?.alerts ?? []
  const topAlert = alerts[0]
  const maxCourses = Math.max(1, ...(data?.courses.teacherWorkloads ?? []).map(item => item.totalCourses))

  return (
    <div className="ov-page">
      <MessageComponent type="error" message={error} onClose={() => setError('')} />

      {data && data.failedModules > 0 && !error && (
        <div className="ov-notice" role="status">
          <AlertTriangle size={16} />
          <span>Tải được <b>{data.connectedModules}/{data.totalModules}</b> nguồn dữ liệu; phần chưa tải tạm hiển thị 0.</span>
          <button type="button" className="cm-link-button" onClick={() => void load()}>Tải lại</button>
        </div>
      )}

      {/* ── Header ── */}
      <header className="ov-header">
        <div className="ov-header-main">
          <span className="ov-date">{todayText}{syncText && <> · Cập nhật {syncText}</>}</span>
          <h1>{greeting()}, {adminName}</h1>
          <p>
            {ready
              ? `${formatNumber(data.users.total)} người dùng, ${formatNumber(data.courses.active)} khóa học đang mở, ${formatNumber(data.subscriptions.activePaidLearners)} học viên trả phí.${alerts.length > 0 ? ` Có ${alerts.length} việc cần xử lý.` : ''}`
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

      {/* ── Most urgent task ── */}
      {topAlert && (
        <div className={`ov-alert ov-alert--${topAlert.severity}`}>
          <p><b>Cần xử lý:</b> {topAlert.title}{topAlert.description ? ` ${topAlert.description}` : ''}
            {alerts.length > 1 && <span className="ov-alert-more"> (+{alerts.length - 1} việc khác)</span>}</p>
          <button type="button" className="ov-btn ov-btn--primary" onClick={() => go(topAlert.targetPage)}>{topAlert.actionLabel}</button>
        </div>
      )}

      {/* ── Figures ── */}
      <div className="ov-kpis">
        <Kpi label="Người dùng" value={ready ? <AnimatedNumber value={data.users.total} /> : '…'}
          sub={ready ? `${formatNumber(data.users.students)} học viên · ${formatNumber(data.users.teachers)} giáo viên` : 'Đang tải…'} onClick={() => go('users')} />
        <Kpi label="Khóa học đang mở" value={ready ? `${formatNumber(data.courses.active)} / ${formatNumber(data.courses.total)}` : '…'}
          sub={ready ? `${data.courses.byPhase.running} đang dạy · ${data.courses.assignedRate}% có giáo viên` : 'Đang tải…'} onClick={() => go('courses')} />
        <Kpi dark label="Giá trị gói đang hiệu lực" value={ready ? <AnimatedNumber value={data.subscriptions.estimatedActiveRevenue} suffix=" đ" /> : '…'}
          sub={ready ? `Hiện tại · ${formatNumber(data.subscriptions.activePaidLearners)} học viên trả phí (không theo khoảng thời gian)` : 'Đang tải…'} onClick={() => go('subscriptions')} />
        <Kpi label="Học liệu" value={ready ? <AnimatedNumber value={contentTotal} /> : '…'}
          sub={ready ? `${formatNumber(data.content.vocabularyTotal)} từ · ${formatNumber(data.content.questionsActive)} câu hỏi · ${readinessAverage}% sẵn sàng` : 'Đang tải…'} onClick={() => go('vocabularies')} />
      </div>

      <div className="ov-grid">
        {/* ── Figures of the period the admin picks ── */}
        <PeriodStatsPanel />

        {/* ── New users ── */}
        <section className="ov-panel ov-span-7">
          <PanelHead title="Tăng trưởng người dùng mới" note={ready ? `${formatNumber(signups.total)} tài khoản mới trong 14 ngày` : undefined} />
          {!ready ? <Skeleton rows={1} tall /> : (
            <AreaTrendChart data={signups.items} title="Tài khoản mới 14 ngày gần nhất" valueLabel="tài khoản" tone="brand" height={230} labelEvery={6} />
          )}
        </section>

        {/* ── Paid plans ── */}
        <section className="ov-panel ov-span-5">
          <PanelHead title="Gói trả phí" actionLabel="Chi tiết" onAction={() => go('subscriptions')} />
          {!ready ? <Skeleton rows={3} /> : (
            <>
              <DonutChart segments={planSegments} title="Học viên theo gói trả phí" centerLabel="trả phí" />
              <p className="ov-footnote">{formatNumber(data.subscriptions.basicLearners)} học viên dùng gói Basic
                {data.subscriptions.endingSoon > 0 && <> · <b>{data.subscriptions.endingSoon}</b> gói hết hạn trong {data.subscriptions.endingSoonDays} ngày</>}</p>
            </>
          )}
        </section>

        {/* ── Content readiness ── */}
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

        {/* ── Recent events ── */}
        <section className="ov-panel ov-span-7">
          <PanelHead title="Hoạt động gần đây" note="Toàn hệ thống" />
          {!ready ? <Skeleton rows={5} /> : data.feed.length === 0 ? <Empty text="Chưa có hoạt động mới." /> : (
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

        {/* ── Featured courses ── */}
        <section className="ov-panel ov-span-7">
          <PanelHead title="Khóa học nổi bật" actionLabel="Tất cả" onAction={() => go('courses')} />
          {!ready ? <Skeleton rows={4} /> : data.courses.featured.length === 0 ? <Empty text="Chưa có khóa học nào." /> : (
            <ul className="ov-list">
              {data.courses.featured.slice(0, LIST_LIMIT).map(course => (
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

        {/* ── Teacher workload ── */}
        <section className="ov-panel ov-span-5">
          <PanelHead title="Giáo viên phụ trách nhiều khóa học nhất" actionLabel="Người dùng" onAction={() => go('users')} />
          {!ready ? <Skeleton rows={4} /> : data.courses.teacherWorkloads.length === 0 ? <Empty text="Chưa có giáo viên nào được phân công." /> : (
            <ul className="ov-workloads">
              {data.courses.teacherWorkloads.slice(0, LIST_LIMIT).map(teacher => (
                <li key={teacher.teacherId}>
                  <span className="ov-readiness-head">
                    <strong>{teacher.fullName}</strong>
                    <small>{teacher.activeCourses} đang mở / {teacher.totalCourses} khóa học</small>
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
