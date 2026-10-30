import { Fragment, type PointerEvent, useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Activity, AlertTriangle, ChevronRight, CreditCard, Crown, Flame, GraduationCap, Layers, Megaphone, Plus, RefreshCw, Sparkles, TrendingUp, UserPlus, Users } from 'lucide-react'
import AreaTrendChart, { type AreaTrendDatum } from '../components/charts/AreaTrendChart'
import ColumnChart, { type ChartTone, type ColumnDatum } from '../components/charts/ColumnChart'
import DonutChart, { type DonutSegment } from '../components/charts/DonutChart'
import RadialGauge from '../components/charts/RadialGauge'
import AnimatedNumber from '../components/common/AnimatedNumber'
import KpiCard from '../components/common/KpiCard'
import { courseInitials } from '../components/courses/courseDisplay'
import HeroTelemetryStrip from '../components/dashboard/HeroTelemetryStrip'
import ParticleField from '../components/login/ParticleField'
import MessageComponent from '../components/MessageComponent'
import { CEFR_ORDER, loadAdminDashboard, type AdminDashboardData, type SystemEventType } from '../services/adminDashboardService'
import type { CefrLevel } from '../types'
import { formatNumber } from '../utils/format'
import '../styles/kpi.css'
import '../styles/charts.css'
import '../styles/admin-overview.css'
import '../styles/admin-aurora.css'

export interface AdminOverviewPageProps {
  onNavigate?: (page: string) => void
}

type AnalyticsTab = 'cefr' | 'subscriptions' | 'users'

interface ReadinessGauge {
  key: string
  label: string
  percent: number
  tone: ChartTone
  target: string
}

const WEEKDAY_SHORT = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']
const PLACEMENT_SKILL_COUNT = 5
const FEED_LIMIT = 5
const COURSE_LIMIT = 4

const ANALYTICS_TABS: Array<{ key: AnalyticsTab; label: string }> = [
  { key: 'cefr', label: 'Bậc CEFR' },
  { key: 'subscriptions', label: 'Thuê bao' },
  { key: 'users', label: 'Người dùng' },
]

const CEFR_TONES: Record<CefrLevel, ChartTone> = {
  A1: 'emerald',
  A2: 'cyan',
  B1: 'blue',
  B2: 'violet',
  C1: 'amber',
  C2: 'rose',
}

const FEED_ICONS: Record<SystemEventType, JSX.Element> = {
  USER_JOINED: <UserPlus size={14} />,
  SUBSCRIPTION_ACTIVE: <Crown size={14} />,
  COURSE_CREATED: <GraduationCap size={14} />,
  ANNOUNCEMENT_SENT: <Megaphone size={14} />,
}

function greetingByHour(hour = new Date().getHours()): string {
  if (hour < 11) return 'Chào buổi sáng'
  if (hour < 14) return 'Chào buổi trưa'
  if (hour < 18) return 'Chào buổi chiều'
  return 'Chào buổi tối'
}

function parseLocalDate(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number)
  return new Date(y, m - 1, d)
}

function formatShortDay(dateKey: string): string {
  const d = parseLocalDate(dateKey)
  return `${WEEKDAY_SHORT[d.getDay()]} ${d.getDate()}`
}

function formatDayMonth(dateKey: string): string {
  return new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit' }).format(parseLocalDate(dateKey))
}

function relativeTimeVi(iso: string): string {
  const diffMinutes = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60_000))
  if (diffMinutes < 60) return `${diffMinutes} phút trước`
  const diffHours = Math.round(diffMinutes / 60)
  if (diffHours < 24) return `${diffHours} giờ trước`
  const diffDays = Math.round(diffHours / 24)
  if (diffDays < 30) return `${diffDays} ngày trước`
  return new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit' }).format(new Date(iso))
}

function trackPanelGlow(event: PointerEvent<HTMLElement>) {
  const rect = event.currentTarget.getBoundingClientRect()
  event.currentTarget.style.setProperty('--panel-x', `${(event.clientX - rect.left).toFixed(0)}px`)
  event.currentTarget.style.setProperty('--panel-y', `${(event.clientY - rect.top).toFixed(0)}px`)
}

const percentOf = (part: number, total: number) => (total > 0 ? Math.round((part / total) * 100) : 100)

export default function AdminOverviewPage({ onNavigate }: AdminOverviewPageProps) {
  const navigate = useNavigate()
  const adminName = localStorage.getItem('english-app.fullName') || 'Quản trị viên'
  const [data, setData] = useState<AdminDashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [analyticsTab, setAnalyticsTab] = useState<AnalyticsTab>('cefr')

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
      setError(err instanceof Error ? err.message : 'Không thể tải dữ liệu bảng điều khiển quản trị.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const syncTimeDisplay = useMemo(() => {
    if (!data?.fetchedAt) return '…'
    return new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit' }).format(new Date(data.fetchedAt))
  }, [data?.fetchedAt])

  const greetingWords = useMemo(() => `${greetingByHour()},`.split(' '), [])

  const readinessGauges = useMemo<ReadinessGauge[]>(() => {
    if (!data) return []
    const { content } = data
    const matrixSlots = CEFR_ORDER.length * PLACEMENT_SKILL_COUNT
    const topicFilled = Math.max(0, content.topicsActive - content.emptyTopicsCount)
    return [
      { key: 'matrix', label: 'Ma trận câu hỏi', percent: percentOf(matrixSlots - content.emptyMatrixCells, matrixSlots), tone: 'blue', target: 'questions' },
      { key: 'exercises', label: 'Bài luyện xuất bản', percent: percentOf(content.exercisesPublished, content.exercisesTotal), tone: 'violet', target: 'skill-exercises' },
      { key: 'speaking', label: 'Kịch bản AI mở', percent: percentOf(content.speakingActive, content.speakingTotal), tone: 'brand', target: 'speaking' },
      { key: 'topics', label: 'Chủ đề từ vựng', percent: percentOf(topicFilled, content.topicsActive), tone: 'emerald', target: 'topics' },
    ]
  }, [data])

  const contentReadiness = useMemo(() => {
    if (readinessGauges.length === 0) return 0
    return Math.round(readinessGauges.reduce((sum, gauge) => sum + gauge.percent, 0) / readinessGauges.length)
  }, [readinessGauges])

  const totalContentAssets = useMemo(() => {
    if (!data) return 0
    const { content } = data
    return content.vocabularyTotal + content.questionsActive + content.exercisesPublished + content.speakingActive + content.ipaTotal
  }, [data])

  const paidLearnerRatio = useMemo(() => {
    if (!data || data.users.students <= 0) return 0
    return Math.min(100, Math.round((data.subscriptions.activePaidLearners / data.users.students) * 100))
  }, [data])

  const recentSignups = useMemo(
    () => (data?.users.dailySignups ?? []).slice(-7).reduce((sum, point) => sum + point.count, 0),
    [data?.users.dailySignups]
  )

  const heroMorphItems = useMemo(() => {
    if (!data) return ['học liệu chuẩn CEFR', 'lớp đào tạo trực tuyến', 'hội thoại AI thông minh', 'lộ trình cá nhân hóa']
    return [
      `${formatNumber(data.users.total)} tài khoản hoạt động`,
      `${formatNumber(data.courses.active)} khóa đào tạo đang mở`,
      `${formatNumber(totalContentAssets)} học liệu chuẩn AI`,
      `${formatNumber(data.subscriptions.activePaidLearners)} thuê bao VIP trả phí`,
    ]
  }, [data, totalContentAssets])

  const telemetryLines = useMemo(() => {
    if (!data) return ['đang kết nối trung tâm dữ liệu NexLingo…']
    return [
      `${data.connectedModules}/${data.totalModules} phân hệ trực tuyến  →  AI & Azure TTS sẵn sàng`,
      `+${formatNumber(recentSignups)} học viên tuần này  →  +${formatNumber(data.subscriptions.startedThisMonth)} thuê bao mới`,
      `${formatNumber(data.content.vocabularyTotal)} từ vựng · ${formatNumber(data.content.ipaTotal)} âm IPA  →  ${contentReadiness}% sẵn sàng`,
    ]
  }, [contentReadiness, data, recentSignups])

  const subscriptionChart = useMemo(() => {
    const series = data?.subscriptions.dailySubscriptions ?? []
    const items: AreaTrendDatum[] = series.map(point => ({
      key: point.date,
      label: formatShortDay(point.date),
      value: point.count,
      details: [
        `Ngày ${formatDayMonth(point.date)}`,
        point.secondaryValue > 0 ? `Giá trị: ${formatNumber(point.secondaryValue)} ₫` : 'Chưa phát sinh doanh thu',
      ],
    }))
    return { items, total: series.reduce((sum, point) => sum + point.count, 0) }
  }, [data?.subscriptions.dailySubscriptions])

  const userSignupChart = useMemo(() => {
    const series = data?.users.dailySignups ?? []
    const items: AreaTrendDatum[] = series.map(point => ({
      key: point.date,
      label: formatShortDay(point.date),
      value: point.count,
      details: [`Ngày ${formatDayMonth(point.date)}`],
    }))
    return { items, total: series.reduce((sum, point) => sum + point.count, 0) }
  }, [data?.users.dailySignups])

  const cefrColumnChart = useMemo(() => {
    const columns: ColumnDatum[] = CEFR_ORDER.map(level => {
      const questions = data?.content.questionBank?.byLevel?.[level] ?? 0
      const courses = data?.courses.byCefr[level] ?? 0
      const scenarios = data?.content.speakingByCefr[level] ?? 0
      return {
        key: level,
        label: level,
        value: questions + courses + scenarios,
        tone: CEFR_TONES[level],
        details: [
          `Câu hỏi Placement: ${formatNumber(questions)}`,
          `Khóa đào tạo: ${formatNumber(courses)}`,
          `Kịch bản AI Speaking: ${formatNumber(scenarios)}`,
        ],
      }
    })
    return { columns, total: columns.reduce((sum, col) => sum + col.value, 0) }
  }, [data])

  const planSegments = useMemo<DonutSegment[]>(() => {
    if (!data) return []
    return [
      { key: 'PRO_MAX', label: 'Pro Max', value: data.subscriptions.proMaxLearners, tone: 'amber', hint: 'Không giới hạn AI' },
      { key: 'PREMIUM', label: 'Premium', value: data.subscriptions.premiumLearners, tone: 'violet', hint: 'Gói tiêu chuẩn VIP' },
    ]
  }, [data])

  const chartSubtitle: Record<AnalyticsTab, string> = {
    cefr: `${formatNumber(cefrColumnChart.total)} tài nguyên phân theo bậc A1 → C2`,
    subscriptions: `${formatNumber(subscriptionChart.total)} lượt đăng ký gói trong 14 ngày`,
    users: `${formatNumber(userSignupChart.total)} tài khoản mới trong 14 ngày`,
  }

  const topAlert = data?.alerts[0]
  const extraAlerts = (data?.alerts.length ?? 0) - 1
  const featuredCourses = data?.courses.featured.slice(0, COURSE_LIMIT) ?? []
  const feedEvents = data?.feed.slice(0, FEED_LIMIT) ?? []
  const ready = !loading && data !== null

  return (
    <div className="ao-page">
      <MessageComponent type="error" message={error} onClose={() => setError('')} />

      {data && data.failedModules > 0 && !error && (
        <div className="ao-notice ao-notice--warn" role="status">
          <AlertTriangle size={16} />
          <span>Đã kết nối <b>{data.connectedModules}/{data.totalModules}</b> nguồn dữ liệu, số liệu của phân hệ chậm tạm hiển thị 0.</span>
          <button type="button" onClick={() => void load()}>Thử tải lại</button>
        </div>
      )}

      <section className="ao-hero">
        <ParticleField />
        <div className="ao-hero-aurora" aria-hidden="true"><i /><i /><i /></div>
        <div className="ao-hero-grid" aria-hidden="true" />

        <div className="ao-hero-content">
          <div className="ao-hero-badges">
            <span className="ao-live-pill">
              <i aria-hidden="true" />
              Production Live · {data ? `${data.connectedModules}/${data.totalModules} phân hệ` : 'Đang kết nối'}
            </span>
            <span className="ao-sync-pill">Đồng bộ {syncTimeDisplay}</span>
          </div>

          <h1 className="ao-hero-title">
            {greetingWords.map((word, index) => (
              <Fragment key={`${word}-${index}`}>
                <span className="ao-word" style={{ animationDelay: `${index * 65}ms` }}>{word}</span>{' '}
              </Fragment>
            ))}
            <span className="ao-hero-admin">{adminName}</span>
          </h1>

          <p className="ao-hero-tagline">
            <span>Hệ sinh thái NexLingo đang vận hành </span>
            <span className="ao-morph" aria-hidden="true">
              {heroMorphItems.map(phrase => <b key={phrase}>{phrase}</b>)}
            </span>
            <span className="visually-hidden">{heroMorphItems.join(', ')}</span>
          </p>

          <div className="ao-hero-actions">
            <button type="button" className="ao-hero-btn ao-hero-btn--primary" onClick={() => go('courses')}>
              <Plus size={16} />
              <span>Quản lý khóa học</span>
            </button>
            <button type="button" className="ao-hero-btn" onClick={() => go('users')}>
              <Users size={15} />
              <span>Người dùng</span>
            </button>
            <button type="button" className="ao-hero-btn" onClick={() => go('subscriptions')}>
              <CreditCard size={15} />
              <span>Gói cước</span>
            </button>
            <button type="button" className="ao-hero-btn" onClick={() => go('announcements')}>
              <Megaphone size={15} />
              <span>Thông báo</span>
            </button>
            <button
              type="button"
              className="ao-hero-btn ao-hero-btn--icon"
              title="Làm mới dữ liệu"
              aria-label="Làm mới dữ liệu"
              disabled={loading}
              onClick={() => void load()}
            >
              <RefreshCw size={15} className={loading ? 'ao-spin' : ''} />
            </button>
          </div>
        </div>

        <aside className="ao-hero-pulse" aria-label="Nhịp hệ thống AI">
          <div className="ao-pulse-top">
            <RadialGauge percent={contentReadiness} tone="amber" size={92} stroke={9} caption="Độ sẵn sàng nội dung" />
            <div className="ao-pulse-stats">
              <span className="ao-pulse-eyebrow"><i aria-hidden="true" /> Nhịp hệ thống AI</span>
              <div className="ao-pulse-row">
                <b>{ready ? `+${formatNumber(recentSignups)}` : '…'}</b>
                <span>học viên mới / 7 ngày</span>
              </div>
              <div className="ao-pulse-row">
                <b>{ready ? `+${formatNumber(data.subscriptions.startedThisMonth)}` : '…'}</b>
                <span>thuê bao VIP / tháng</span>
              </div>
            </div>
          </div>
          <HeroTelemetryStrip lines={telemetryLines} />
        </aside>
      </section>

      {topAlert && (
        <button type="button" className={`ao-alert-strip ao-alert-strip--${topAlert.severity}`} onClick={() => go(topAlert.targetPage)}>
          <span className="ao-alert-pill">{topAlert.badge}</span>
          <span className="ao-alert-text">{topAlert.title}</span>
          {extraAlerts > 0 && <span className="ao-alert-more">+{extraAlerts} mục khác</span>}
          <span className="ao-alert-action">{topAlert.actionLabel}<ChevronRight size={14} /></span>
        </button>
      )}

      <div className="kpi-grid">
        <KpiCard
          variant="vivid"
          tone="brand"
          icon={<Users size={20} />}
          label="Người dùng"
          value={ready ? <AnimatedNumber value={data.users.total} /> : '…'}
          badge={ready ? `${formatNumber(data.users.students)} học viên` : undefined}
          progress={data?.users.activeRate}
          sub={ready ? `${formatNumber(data.users.teachers)} giáo viên · ${data.users.activeRate}% kích hoạt` : 'Đang tải…'}
          onClick={() => go('users')}
        />
        <KpiCard
          variant="vivid"
          tone="blue"
          icon={<GraduationCap size={20} />}
          label="Khóa học đang mở"
          value={ready ? <><AnimatedNumber value={data.courses.active} /> / {formatNumber(data.courses.total)}</> : '…'}
          badge={ready ? `${data.courses.byPhase.running} đang dạy` : undefined}
          progress={data?.courses.assignedRate}
          sub={ready ? `${data.courses.assignedRate}% lớp đã phân công GV` : 'Đang tải…'}
          onClick={() => go('courses')}
        />
        <KpiCard
          variant="vivid"
          tone="emerald"
          icon={<Crown size={20} />}
          label="Doanh thu thuê bao"
          value={ready ? <AnimatedNumber value={data.subscriptions.estimatedActiveRevenue} suffix=" ₫" /> : '…'}
          badge={ready && data.subscriptions.startedThisMonth > 0 ? `+${data.subscriptions.startedThisMonth} tháng này` : undefined}
          progress={Math.max(12, paidLearnerRatio)}
          sub={ready ? `${formatNumber(data.subscriptions.activePaidLearners)} học viên gói VIP` : 'Đang tải…'}
          onClick={() => go('subscriptions')}
        />
        <KpiCard
          variant="vivid"
          tone="violet"
          icon={<Sparkles size={20} />}
          label="Kho học liệu & AI"
          value={ready ? <AnimatedNumber value={totalContentAssets} /> : '…'}
          badge={ready ? `${contentReadiness}% sẵn sàng` : undefined}
          progress={contentReadiness}
          sub={ready ? `${formatNumber(data.content.vocabularyTotal)} từ · ${formatNumber(data.content.questionsActive)} câu · ${formatNumber(data.content.speakingActive)} AI` : 'Đang tải…'}
          onClick={() => go('vocabularies')}
        />
      </div>

      <div className="ao-bento">
        <section className="ao-panel ao-panel--prism ao-span-8" onPointerMove={trackPanelGlow}>
          <div className="ao-panel-head">
            <div className="ao-panel-title-group">
              <span className="ao-panel-icon ao-panel-icon--emerald"><TrendingUp size={18} /></span>
              <div>
                <h2>Tăng trưởng & Độ phủ</h2>
                <small>{chartSubtitle[analyticsTab]}</small>
              </div>
            </div>
            <div className="ao-seg-tabs" role="tablist" aria-label="Chế độ biểu đồ">
              {ANALYTICS_TABS.map(tab => (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={analyticsTab === tab.key}
                  className={`ao-seg-tab${analyticsTab === tab.key ? ' is-active' : ''}`}
                  onClick={() => setAnalyticsTab(tab.key)}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {!ready ? (
            <PanelSkeleton rows={1} tall />
          ) : analyticsTab === 'subscriptions' ? (
            <AreaTrendChart key="subs" data={subscriptionChart.items} title="Lượt đăng ký gói cước 14 ngày gần nhất" valueLabel="lượt đăng ký" tone="emerald" height={284} />
          ) : analyticsTab === 'users' ? (
            <AreaTrendChart key="users" data={userSignupChart.items} title="Tài khoản đăng ký mới 14 ngày gần nhất" valueLabel="tài khoản" tone="blue" height={284} />
          ) : (
            <ColumnChart key="cefr" data={cefrColumnChart.columns} title="Học liệu và khóa học theo bậc CEFR" valueLabel="học liệu & lớp" height={284} />
          )}
        </section>

        <section className="ao-panel ao-panel--dark ao-span-4">
          <div className="ao-panel-head">
            <div className="ao-panel-title-group">
              <span className="ao-panel-icon ao-panel-icon--gold"><Crown size={18} /></span>
              <div>
                <h2>Gói trả phí VIP</h2>
                <small>{ready ? `Cộng thêm ${formatNumber(data.subscriptions.basicLearners)} HV gói Basic` : 'Cơ cấu học viên VIP'}</small>
              </div>
            </div>
            <button type="button" className="ao-link-btn ao-link-btn--dark" onClick={() => go('subscriptions')}>
              Chi tiết <ChevronRight size={14} />
            </button>
          </div>
          {!ready ? (
            <PanelSkeleton rows={3} />
          ) : (
            <DonutChart segments={planSegments} title="Cơ cấu học viên theo gói trả phí" centerLabel="Thuê bao VIP" surface="dark" />
          )}
        </section>

        <section className="ao-panel ao-span-4" onPointerMove={trackPanelGlow}>
          <div className="ao-panel-head">
            <div className="ao-panel-title-group">
              <span className="ao-panel-icon ao-panel-icon--brand"><Flame size={18} /></span>
              <div>
                <h2>Chất lượng học liệu</h2>
                <small>Độ phủ nội dung sẵn sàng</small>
              </div>
            </div>
          </div>
          {!ready ? (
            <PanelSkeleton rows={2} />
          ) : (
            <div className="ao-gauges">
              {readinessGauges.map(gauge => (
                <button key={gauge.key} type="button" className={`ao-gauge-card ao-gauge-card--${gauge.tone}`} onClick={() => go(gauge.target)}>
                  <RadialGauge percent={gauge.percent} tone={gauge.tone} size={84} stroke={9} caption={gauge.label} />
                  <span>{gauge.label}</span>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="ao-panel ao-span-4" onPointerMove={trackPanelGlow}>
          <div className="ao-panel-head">
            <div className="ao-panel-title-group">
              <span className="ao-panel-icon ao-panel-icon--blue"><Layers size={18} /></span>
              <div>
                <h2>Khóa đào tạo</h2>
                <small>Các lớp nổi bật đang vận hành</small>
              </div>
            </div>
            <button type="button" className="ao-link-btn" onClick={() => go('courses')}>
              Tất cả <ChevronRight size={14} />
            </button>
          </div>
          {!ready ? (
            <PanelSkeleton rows={4} />
          ) : featuredCourses.length === 0 ? (
            <div className="ao-empty-box">Chưa có khóa đào tạo nào.</div>
          ) : (
            <ul className="ao-course-list">
              {featuredCourses.map((course, idx) => {
                const cefrMod = course.cefrTarget ? ` ao-course-row--${course.cefrTarget.toLowerCase()}` : ''
                return (
                  <li key={course.id}>
                    <button type="button" className={`ao-course-row${cefrMod}`} onClick={() => navigate(`/courses/${course.id}`, { state: { course } })}>
                      <span className={`ao-course-avatar ao-course-avatar--${idx % 5}`} aria-hidden="true">{courseInitials(course)}</span>
                      <span className="ao-course-info">
                        <strong title={course.name}>{course.name}</strong>
                        <small>{course.teacher?.fullName ?? 'Chưa phân công GV'}</small>
                      </span>
                      {course.cefrTarget && (
                        <span className={`ao-cefr-chip ao-cefr-chip--${course.cefrTarget.toLowerCase()}`}>{course.cefrTarget}</span>
                      )}
                      <ChevronRight size={15} className="ao-row-arrow" aria-hidden="true" />
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        <section className="ao-panel ao-span-4" onPointerMove={trackPanelGlow}>
          <div className="ao-panel-head">
            <div className="ao-panel-title-group">
              <span className="ao-panel-icon ao-panel-icon--cyan"><Activity size={18} /></span>
              <div>
                <h2>Hoạt động trực tiếp</h2>
                <small>Sự kiện mới nhất toàn nền tảng</small>
              </div>
            </div>
          </div>
          {!ready ? (
            <PanelSkeleton rows={4} />
          ) : feedEvents.length === 0 ? (
            <div className="ao-empty-box">Chưa có hoạt động mới.</div>
          ) : (
            <ol className="ao-feed">
              {feedEvents.map((event, idx) => (
                <li key={event.id}>
                  <button type="button" className={`ao-feed-row${idx === 0 ? ' is-latest' : ''}`} onClick={() => go(event.targetPage)}>
                    <span className={`ao-feed-badge ao-feed-badge--${event.type.toLowerCase()}`} aria-hidden="true">{FEED_ICONS[event.type]}</span>
                    <span className="ao-feed-line"><b>{event.actor}</b> {event.summary}</span>
                    <time className="ao-feed-time">{relativeTimeVi(event.occurredAt)}</time>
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

function PanelSkeleton({ rows, tall = false }: { rows: number; tall?: boolean }) {
  return (
    <div className="ao-skeleton" aria-hidden="true">
      {Array.from({ length: rows }, (_, idx) => (
        <span key={idx} className={tall ? 'is-tall' : ''} />
      ))}
    </div>
  )
}
