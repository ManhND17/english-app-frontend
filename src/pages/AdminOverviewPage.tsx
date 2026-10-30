import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Activity, AlertTriangle, ArrowDownRight, ArrowUpRight, Award, BookMarked, BookOpen, CheckCircle2, ChevronRight, CircleHelp, CreditCard, Crown, Flame, GraduationCap, Headphones, Layers, Megaphone, MessageSquare, Mic, Plus, RefreshCw, ShieldCheck, Sparkles, SpellCheck, TrendingUp, UserCheck, UserPlus, Users, Volume2, Zap } from 'lucide-react'
import AreaTrendChart, { type AreaTrendDatum } from '../components/charts/AreaTrendChart'
import ColumnChart, { type ChartTone, type ColumnDatum } from '../components/charts/ColumnChart'
import DonutChart, { type DonutSegment } from '../components/charts/DonutChart'
import RadialGauge from '../components/charts/RadialGauge'
import AnimatedNumber from '../components/common/AnimatedNumber'
import Button from '../components/common/Button'
import KpiCard from '../components/common/KpiCard'
import { courseInitials, coursePhase, coursePlanLabel, teacherInitials } from '../components/courses/courseDisplay'
import MessageComponent from '../components/MessageComponent'
import { CEFR_ORDER, loadAdminDashboard, type AdminDashboardData, type SystemEventType } from '../services/adminDashboardService'
import type { CefrLevel, QuestionSkill } from '../types'
import { formatNumber } from '../utils/format'
import '../styles/kpi.css'
import '../styles/charts.css'
import '../styles/admin-overview.css'
import '../styles/admin-aurora.css'

export interface AdminOverviewPageProps {
  onNavigate?: (page: string) => void
}

type AnalyticsTab = 'cefr' | 'subscriptions' | 'users'
type DonutMode = 'paid' | 'plans' | 'sources'
type CoursePanelTab = 'featured' | 'teachers'

interface HealthBar {
  key: string
  label: string
  detail: string
  percent: number
  tone: ChartTone
  target: string
}

const FEED_LIMIT = 7
const WEEKDAY_SHORT = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']

const DONUT_SUBTITLES: Record<DonutMode, string> = {
  paid: 'Học viên đang dùng gói trả phí',
  plans: 'Phân bổ học viên theo hạng gói',
  sources: 'Tỷ trọng nguồn cấp thuê bao',
}

const CEFR_TONES: Record<CefrLevel, ChartTone> = {
  A1: 'emerald',
  A2: 'cyan',
  B1: 'blue',
  B2: 'violet',
  C1: 'amber',
  C2: 'rose',
}

const MATRIX_SKILLS: Array<{ key: QuestionSkill; label: string; icon: JSX.Element }> = [
  { key: 'VOCABULARY', label: 'Từ vựng', icon: <SpellCheck size={14} /> },
  { key: 'GRAMMAR', label: 'Ngữ pháp', icon: <BookOpen size={14} /> },
  { key: 'READING', label: 'Đọc hiểu', icon: <Layers size={14} /> },
  { key: 'LISTENING', label: 'Nghe hiểu', icon: <Headphones size={14} /> },
  { key: 'PRONUNCIATION', label: 'Phát âm', icon: <Mic size={14} /> },
]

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
  const d = parseLocalDate(dateKey)
  return new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit' }).format(d)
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

function dayGroupLabel(iso: string): string {
  const eventDay = new Date(iso)
  eventDay.setHours(0, 0, 0, 0)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const diffDays = Math.round((today.getTime() - eventDay.getTime()) / 86_400_000)
  if (diffDays <= 0) return 'Hôm nay'
  if (diffDays === 1) return 'Hôm qua'
  return new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(eventDay)
}

function heatClass(activeCount: number): string {
  if (activeCount <= 0) return 'ao-heat--0'
  if (activeCount < 5) return 'ao-heat--1'
  if (activeCount < 15) return 'ao-heat--2'
  if (activeCount < 30) return 'ao-heat--3'
  return 'ao-heat--4'
}

export default function AdminOverviewPage({ onNavigate }: AdminOverviewPageProps) {
  const navigate = useNavigate()
  const adminName = localStorage.getItem('english-app.fullName') || 'Quản trị viên'
  const [data, setData] = useState<AdminDashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [analyticsTab, setAnalyticsTab] = useState<AnalyticsTab>('cefr')
  const [donutMode, setDonutMode] = useState<DonutMode>('paid')
  const [courseTab, setCourseTab] = useState<CoursePanelTab>('featured')

  const go = useCallback((page: string) => {
    if (onNavigate) onNavigate(page)
    else navigate(`/${page}`)
  }, [navigate, onNavigate])

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const result = await loadAdminDashboard()
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải dữ liệu bảng điều khiển quản trị.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const activeAnalyticsTab: AnalyticsTab = analyticsTab

  const todayDisplay = useMemo(
    () => new Intl.DateTimeFormat('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date()),
    []
  )

  const syncTimeDisplay = useMemo(() => {
    if (!data?.fetchedAt) return 'Đang đồng bộ…'
    return new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit' }).format(new Date(data.fetchedAt))
  }, [data?.fetchedAt])

  const totalContentAssets = useMemo(() => {
    if (!data) return 0
    return (
      data.content.vocabularyTotal +
      data.content.questionsActive +
      data.content.exercisesPublished +
      data.content.speakingActive +
      data.content.ipaTotal
    )
  }, [data])

  const contentReadiness = useMemo(() => {
    if (!data) return 0
    const matrixSlots = CEFR_ORDER.length * MATRIX_SKILLS.length
    const matrixRate = matrixSlots > 0 ? ((matrixSlots - data.content.emptyMatrixCells) / matrixSlots) * 100 : 100
    const publishRate = data.content.exercisesTotal > 0 ? (data.content.exercisesPublished / data.content.exercisesTotal) * 100 : 100
    const topicRate = data.content.topicsActive > 0 ? ((data.content.topicsActive - data.content.emptyTopicsCount) / data.content.topicsActive) * 100 : 100
    const speakingRate = data.content.speakingTotal > 0 ? (data.content.speakingActive / data.content.speakingTotal) * 100 : 100
    return Math.round((matrixRate + publishRate + topicRate + speakingRate) / 4)
  }, [data])

  const paidLearnerRatio = useMemo(() => {
    if (!data || data.users.students <= 0) return 0
    return Math.min(100, Math.round((data.subscriptions.activePaidLearners / data.users.students) * 100))
  }, [data])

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
    const recent7 = series.slice(-7).reduce((sum, p) => sum + p.count, 0)
    const prev7 = series.slice(0, 7).reduce((sum, p) => sum + p.count, 0)
    const revenue14 = series.reduce((sum, p) => sum + p.secondaryValue, 0)
    const delta = prev7 > 0 ? Math.round(((recent7 - prev7) / prev7) * 100) : null
    return { items, total14: recent7 + prev7, revenue14, delta }
  }, [data?.subscriptions.dailySubscriptions])

  const userSignupChart = useMemo(() => {
    const series = data?.users.dailySignups ?? []
    const items: AreaTrendDatum[] = series.map(point => ({
      key: point.date,
      label: formatShortDay(point.date),
      value: point.count,
      details: [`Ngày ${formatDayMonth(point.date)}`],
    }))
    const recent7 = series.slice(-7).reduce((sum, p) => sum + p.count, 0)
    const prev7 = series.slice(0, 7).reduce((sum, p) => sum + p.count, 0)
    const delta = prev7 > 0 ? Math.round(((recent7 - prev7) / prev7) * 100) : null
    return { items, total14: recent7 + prev7, recent7, delta }
  }, [data?.users.dailySignups])

  const cefrColumnChart = useMemo(() => {
    const columns: ColumnDatum[] = CEFR_ORDER.map(level => {
      const questions = data?.content.questionBank?.byLevel?.[level] ?? 0
      const courses = data?.courses.byCefr[level] ?? 0
      const scenarios = data?.content.speakingByCefr[level] ?? 0
      return {
        key: level,
        label: `CEFR ${level}`,
        value: questions + courses + scenarios,
        tone: CEFR_TONES[level],
        details: [
          `Câu hỏi Placement: ${formatNumber(questions)}`,
          `Khóa đào tạo: ${formatNumber(courses)}`,
          `Kịch bản AI Speaking: ${formatNumber(scenarios)}`,
        ],
      }
    })
    const grandTotal = columns.reduce((sum, col) => sum + col.value, 0)
    return { columns, grandTotal }
  }, [data])

  const donutSegments = useMemo<DonutSegment[]>(() => {
    if (!data) return []
    if (donutMode === 'paid') {
      return [
        {
          key: 'PRO_MAX',
          label: 'Pro Max',
          value: data.subscriptions.proMaxLearners,
          tone: 'amber',
          hint: 'Gói cao cấp nhất · Không giới hạn AI',
        },
        {
          key: 'PREMIUM',
          label: 'Premium',
          value: data.subscriptions.premiumLearners,
          tone: 'violet',
          hint: 'Gói tiêu chuẩn trả phí',
        },
      ]
    }
    if (donutMode === 'plans') {
      return [
        {
          key: 'PRO_MAX',
          label: 'Pro Max',
          value: data.subscriptions.proMaxLearners,
          tone: 'amber',
          hint: 'Gói cao cấp nhất · Không giới hạn AI',
        },
        {
          key: 'PREMIUM',
          label: 'Premium',
          value: data.subscriptions.premiumLearners,
          tone: 'violet',
          hint: 'Gói tiêu chuẩn trả phí',
        },
        {
          key: 'BASIC',
          label: 'Basic (Miễn phí)',
          value: data.subscriptions.basicLearners,
          tone: 'blue',
          hint: 'Học viên tài khoản mặc định',
        },
      ]
    }
    return [
      {
        key: 'VNPAY',
        label: 'Cổng VNPay',
        value: data.subscriptions.bySource.VNPAY,
        tone: 'blue',
        hint: 'Thanh toán nội địa QR / ATM',
      },
      {
        key: 'GOOGLE_PLAY',
        label: 'Google Play',
        value: data.subscriptions.bySource.GOOGLE_PLAY,
        tone: 'emerald',
        hint: 'In-app purchase trên Android',
      },
      {
        key: 'ADMIN',
        label: 'Quản trị viên cấp',
        value: data.subscriptions.bySource.ADMIN,
        tone: 'brand',
        hint: 'Học bổng / Cấp thủ công',
      },
    ]
  }, [data, donutMode])

  const matrixLookup = useMemo(() => {
    const map = new Map<string, { active: number; inactive: number }>()
    for (const cell of data?.content.questionBank?.breakdown ?? []) {
      map.set(`${cell.cefrLevel}_${cell.skill}`, {
        active: cell.activeCount || 0,
        inactive: cell.inactiveCount || 0,
      })
    }
    return map
  }, [data?.content.questionBank])

  const healthBars = useMemo<HealthBar[]>(() => {
    if (!data) return []
    const totalMatrix = CEFR_ORDER.length * MATRIX_SKILLS.length
    const filledMatrix = totalMatrix - data.content.emptyMatrixCells
    const matrixPct = totalMatrix > 0 ? Math.round((filledMatrix / totalMatrix) * 100) : 0
    const publishPct = data.content.exercisesTotal > 0 ? Math.round((data.content.exercisesPublished / data.content.exercisesTotal) * 100) : 100
    const aiPct = data.content.speakingTotal > 0 ? Math.round((data.content.speakingActive / data.content.speakingTotal) * 100) : 100
    const topicFilled = Math.max(0, data.content.topicsActive - data.content.emptyTopicsCount)
    const topicPct = data.content.topicsActive > 0 ? Math.round((topicFilled / data.content.topicsActive) * 100) : 100

    return [
      {
        key: 'matrix',
        label: 'Độ phủ Ma trận Placement (CEFR × Kỹ năng)',
        detail: `${filledMatrix}/${totalMatrix} ô có câu hỏi active`,
        percent: matrixPct,
        tone: 'blue',
        target: 'questions',
      },
      {
        key: 'exercises',
        label: 'Bài luyện kỹ năng đã xuất bản',
        detail: `${formatNumber(data.content.exercisesPublished)}/${formatNumber(data.content.exercisesTotal)} bài sẵn sàng giao`,
        percent: publishPct,
        tone: 'violet',
        target: 'skill-exercises',
      },
      {
        key: 'speaking',
        label: 'Kịch bản hội thoại AI đang mở',
        detail: `${formatNumber(data.content.speakingActive)}/${formatNumber(data.content.speakingTotal)} kịch bản hoạt động`,
        percent: aiPct,
        tone: 'brand',
        target: 'speaking',
      },
      {
        key: 'topics',
        label: 'Chủ đề từ vựng đã nạp dữ liệu',
        detail: `${topicFilled}/${data.content.topicsActive} chủ đề đang mở có từ vựng`,
        percent: topicPct,
        tone: 'emerald',
        target: 'topics',
      },
    ]
  }, [data])

  const dashVal = (num: number | undefined, suffix = '') => (loading || num === undefined ? '…' : `${formatNumber(num)}${suffix}`)
  const animatedValue = (num: number | undefined) => (loading || num === undefined ? '…' : <AnimatedNumber value={num} />)

  const signupTrend = useMemo(() => (data?.users.dailySignups ?? []).map(point => point.count), [data?.users.dailySignups])
  const subscriptionTrend = useMemo(() => (data?.subscriptions.dailySubscriptions ?? []).map(point => point.count), [data?.subscriptions.dailySubscriptions])

  const feedGroups = useMemo(() => {
    const groups: Array<{ label: string; events: AdminDashboardData['feed'] }> = []
    for (const event of (data?.feed ?? []).slice(0, FEED_LIMIT)) {
      const label = dayGroupLabel(event.occurredAt)
      const lastGroup = groups[groups.length - 1]
      if (lastGroup && lastGroup.label === label) lastGroup.events.push(event)
      else groups.push({ label, events: [event] })
    }
    return groups
  }, [data?.feed])

  const healthChecks = useMemo(() => {
    if (!data) return []
    return [
      {
        key: 'modules',
        label: 'Phân hệ dữ liệu',
        value: `${data.connectedModules}/${data.totalModules} kết nối`,
        healthy: data.failedModules === 0,
      },
      {
        key: 'teachers',
        label: 'Lớp mở có giáo viên',
        value: `${data.courses.assignedRate}%`,
        healthy: data.courses.assignedRate >= 100,
      },
      {
        key: 'ai',
        label: 'Kịch bản AI đang mở',
        value: `${formatNumber(data.content.speakingActive)}/${formatNumber(data.content.speakingTotal)}`,
        healthy: data.content.speakingActive === data.content.speakingTotal,
      },
      {
        key: 'expiring',
        label: `Thuê bao hết hạn (${data.subscriptions.endingSoonDays} ngày)`,
        value: formatNumber(data.subscriptions.endingSoon),
        healthy: data.subscriptions.endingSoon === 0,
      },
    ]
  }, [data])

  return (
    <div className="ao-page">
      <MessageComponent type="error" message={error} onClose={() => setError('')} />

      {data && data.failedModules > 0 && !error && (
        <div className="ao-partial-banner" role="status">
          <AlertTriangle size={16} />
          <span>
            Đã kết nối <b>{data.connectedModules}/{data.totalModules}</b> nguồn dữ liệu. Một số phân hệ đang phản hồi chậm nên chỉ số tương ứng tạm thời hiển thị 0.
          </span>
          <button type="button" onClick={() => void load()}>Thử tải lại</button>
        </div>
      )}

      <section className="ao-hero">
        <div className="ao-hero-glow ao-hero-glow--one" aria-hidden="true" />
        <div className="ao-hero-glow ao-hero-glow--two" aria-hidden="true" />
        <div className="ao-hero-glow ao-hero-glow--three" aria-hidden="true" />

        <div className="ao-hero-content">
          <div className="ao-hero-main">
            <div className="ao-hero-chips">
              <span className="ao-status-pill ao-status-pill--live">
                <i aria-hidden="true" />
                <span>Production Live · {data ? `${data.connectedModules}/${data.totalModules} phân hệ` : 'Đang kết nối'}</span>
              </span>
              <span className="ao-status-pill">
                <Zap size={12} aria-hidden="true" />
                <span>AI & Azure TTS trực tuyến</span>
              </span>
              <span className="ao-status-pill">
                <span>{todayDisplay} · Đồng bộ {syncTimeDisplay}</span>
              </span>
            </div>

            <h1 className="ao-hero-title">
              {greetingByHour()}, <span>{adminName}</span>
            </h1>

            <p className="ao-hero-desc">
              {loading || !data ? (
                'Đang tổng hợp số liệu thời gian thực từ người dùng, khóa đào tạo, gói cước và kho học liệu AI…'
              ) : (
                <>
                  Hệ thống NexLingo đang phục vụ <b>{formatNumber(data.users.total)} tài khoản</b>, vận hành{' '}
                  <b>{formatNumber(data.courses.active)} khóa đào tạo đang mở</b> cùng{' '}
                  <b>{formatNumber(data.subscriptions.activePaidLearners)} thuê bao trả phí</b>.
                  {data.alerts.length > 0 ? (
                    <> Có <b>{data.alerts.length} hạng mục vận hành</b> cần lưu ý hôm nay.</>
                  ) : (
                    <> Tất cả chỉ số vận hành đều ổn định.</>
                  )}
                </>
              )}
            </p>
          </div>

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

        <aside className="ao-hero-pulse" aria-label="Nhịp hệ thống">
          <RadialGauge percent={contentReadiness} tone="amber" size={96} stroke={9} caption="Độ sẵn sàng nội dung" />
          <div className="ao-pulse-stats">
            <span className="ao-pulse-title">Độ sẵn sàng nội dung</span>
            <div className="ao-pulse-row">
              <UserPlus size={13} aria-hidden="true" />
              <b>{data ? formatNumber(userSignupChart.recent7) : '…'}</b>
              <span>tài khoản mới 7 ngày</span>
            </div>
            <div className="ao-pulse-row">
              <Crown size={13} aria-hidden="true" />
              <b>{data ? formatNumber(data.subscriptions.startedThisMonth) : '…'}</b>
              <span>thuê bao mới tháng này</span>
            </div>
            <div className="ao-pulse-row">
              <AlertTriangle size={13} aria-hidden="true" />
              <b>{data ? formatNumber(data.alerts.length) : '…'}</b>
              <span>hạng mục cần xử lý</span>
            </div>
          </div>
        </aside>
      </section>

      <div className="kpi-grid">
        <KpiCard
          tone="brand"
          icon={<Users size={19} />}
          label="Tổng người dùng hệ thống"
          value={animatedValue(data?.users.total)}
          badge={data ? `${formatNumber(data.users.students)} học viên` : undefined}
          badgeTone="neutral"
          progress={data?.users.activeRate}
          trend={signupTrend}
          sub={data ? `${formatNumber(data.users.teachers)} giáo viên · ${formatNumber(data.users.admins)} quản trị viên · ${data.users.activeRate}% kích hoạt` : 'Đang tải cơ cấu tài khoản…'}
          onClick={() => go('users')}
        />
        <KpiCard
          tone="blue"
          icon={<GraduationCap size={19} />}
          label="Khóa học đang hoạt động"
          value={loading || !data ? '…' : <><AnimatedNumber value={data.courses.active} /> / {formatNumber(data.courses.total)}</>}
          badge={data ? `${data.courses.byPhase.running} đang dạy` : undefined}
          badgeTone="neutral"
          progress={data?.courses.assignedRate}
          sub={data ? `${data.courses.assignedRate}% lớp mở đã có GV · ${data.courses.byPhase.upcoming} lớp sắp khai giảng` : 'Đang tải danh sách khóa học…'}
          onClick={() => go('courses')}
        />
        <KpiCard
          tone="emerald"
          icon={<Crown size={19} />}
          label="Thuê bao & Doanh thu"
          value={loading || !data ? '…' : <AnimatedNumber value={data.subscriptions.estimatedActiveRevenue} suffix=" ₫" />}
          badge={data && data.subscriptions.startedThisMonth > 0 ? `+${data.subscriptions.startedThisMonth} tháng này` : data ? `${data.subscriptions.activePaidLearners} VIP` : undefined}
          badgeTone={data && data.subscriptions.startedThisMonth > 0 ? 'up' : 'neutral'}
          progress={paidLearnerRatio}
          trend={subscriptionTrend}
          sub={data ? `${formatNumber(data.subscriptions.premiumLearners)} Premium · ${formatNumber(data.subscriptions.proMaxLearners)} Pro Max · ${paidLearnerRatio}% HV trả phí` : 'Đang tính toán gói cước…'}
          onClick={() => go('subscriptions')}
        />
        <KpiCard
          tone="violet"
          icon={<Sparkles size={19} />}
          label="Kho học liệu & Kịch bản AI"
          value={loading || !data ? '…' : <AnimatedNumber value={totalContentAssets} />}
          badge={data ? `${contentReadiness}% sẵn sàng` : undefined}
          badgeTone={contentReadiness >= 80 ? 'up' : 'warn'}
          progress={contentReadiness}
          sub={data ? `${formatNumber(data.content.vocabularyTotal)} từ · ${formatNumber(data.content.questionsActive)} câu hỏi · ${formatNumber(data.content.speakingActive)} AI` : 'Đang kiểm kê kho học liệu…'}
          onClick={() => go('vocabularies')}
        />
      </div>

      <section className="ao-ribbon" aria-label="Chỉ số nhanh toàn hệ thống">
        <button type="button" className="ao-ribbon-card ao-ribbon-card--blue" onClick={() => go('students')}>
          <span className="ao-ribbon-icon"><UserCheck size={17} /></span>
          <span className="ao-ribbon-body">
            <small>Học viên toàn hệ thống</small>
            <strong>{dashVal(data?.users.students)}</strong>
            <span>{data ? `${formatNumber(data.subscriptions.activePaidLearners)} dùng gói VIP` : '…'}</span>
          </span>
        </button>

        <button type="button" className="ao-ribbon-card ao-ribbon-card--cyan" onClick={() => go('users')}>
          <span className="ao-ribbon-icon"><Award size={17} /></span>
          <span className="ao-ribbon-body">
            <small>Đội ngũ Giáo viên</small>
            <strong>{dashVal(data?.users.teachers)}</strong>
            <span>{data ? `Phụ trách ${formatNumber(data.courses.active)} lớp mở` : '…'}</span>
          </span>
        </button>

        <button type="button" className="ao-ribbon-card ao-ribbon-card--emerald" onClick={() => go('vocabularies')}>
          <span className="ao-ribbon-icon"><BookMarked size={17} /></span>
          <span className="ao-ribbon-body">
            <small>Từ vựng & Chủ đề</small>
            <strong>{dashVal(data?.content.vocabularyTotal)}</strong>
            <span>{data ? `${data.content.topicsActive}/${data.content.topicsTotal} chủ đề mở` : '…'}</span>
          </span>
        </button>

        <button type="button" className="ao-ribbon-card ao-ribbon-card--violet" onClick={() => go('questions')}>
          <span className="ao-ribbon-icon"><CircleHelp size={17} /></span>
          <span className="ao-ribbon-body">
            <small>Câu hỏi Placement</small>
            <strong>{dashVal(data?.content.questionsActive)}</strong>
            <span>{data ? `Trên tổng ${formatNumber(data.content.questionsTotal)} câu` : '…'}</span>
          </span>
        </button>

        <button type="button" className="ao-ribbon-card ao-ribbon-card--amber" onClick={() => go('skill-exercises')}>
          <span className="ao-ribbon-icon"><BookOpen size={17} /></span>
          <span className="ao-ribbon-body">
            <small>Bài luyện 3 kỹ năng</small>
            <strong>{dashVal(data?.content.exercisesPublished)}</strong>
            <span>{data ? `${data.content.exercisesDraft} bài đang nháp` : '…'}</span>
          </span>
        </button>

        <button type="button" className="ao-ribbon-card ao-ribbon-card--rose" onClick={() => go('speaking')}>
          <span className="ao-ribbon-icon"><MessageSquare size={17} /></span>
          <span className="ao-ribbon-body">
            <small>Luyện nói AI & IPA</small>
            <strong>{dashVal(data?.content.speakingActive)}</strong>
            <span>{data ? `Kịch bản · ${data.content.ipaTotal} âm IPA` : '…'}</span>
          </span>
        </button>
      </section>

      <div className="ao-bento">
        <section className="ao-panel ao-span-8">
          <div className="ao-panel-head ao-panel-head--wrap">
            <div className="ao-panel-title-group">
              <span className="ao-panel-icon ao-panel-icon--emerald"><TrendingUp size={17} /></span>
              <div>
                <h2>Phân tích Tăng trưởng & Độ phủ Đào tạo</h2>
                <small>Dữ liệu trực tiếp từ hệ thống đăng ký, người dùng và học liệu CEFR</small>
              </div>
            </div>

            <div className="ao-seg-tabs" role="tablist" aria-label="Chế độ biểu đồ phân tích">
              <button
                type="button"
                role="tab"
                aria-selected={activeAnalyticsTab === 'cefr'}
                className={`ao-seg-tab${activeAnalyticsTab === 'cefr' ? ' is-active' : ''}`}
                onClick={() => setAnalyticsTab('cefr')}
              >
                Phân bố CEFR
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeAnalyticsTab === 'subscriptions'}
                className={`ao-seg-tab${activeAnalyticsTab === 'subscriptions' ? ' is-active' : ''}`}
                onClick={() => setAnalyticsTab('subscriptions')}
              >
                Thuê bao 14 ngày
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeAnalyticsTab === 'users'}
                className={`ao-seg-tab${activeAnalyticsTab === 'users' ? ' is-active' : ''}`}
                onClick={() => setAnalyticsTab('users')}
              >
                Tài khoản mới
              </button>
            </div>
          </div>

          {loading || !data ? (
            <PanelSkeleton rows={1} tall />
          ) : activeAnalyticsTab === 'subscriptions' ? (
            <>
              <div className="ao-chart-kpis">
                <div className="ao-chart-kpi">
                  <strong>{formatNumber(subscriptionChart.total14)}</strong>
                  <span>lượt đăng ký gói trong 14 ngày</span>
                </div>
                <div className="ao-chart-kpi">
                  <strong>{formatNumber(subscriptionChart.revenue14)} ₫</strong>
                  <span>giá trị gói phát sinh 14 ngày</span>
                </div>
                {subscriptionChart.delta !== null && (
                  <span className={`ao-delta-pill${subscriptionChart.delta >= 0 ? ' is-up' : ' is-down'}`}>
                    {subscriptionChart.delta >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                    {Math.abs(subscriptionChart.delta)}% so với 7 ngày trước
                  </span>
                )}
              </div>
              <AreaTrendChart
                data={subscriptionChart.items}
                title="Lượt đăng ký gói cước 14 ngày gần nhất"
                valueLabel="lượt đăng ký"
                height={300}
                tone="emerald"
              />
            </>
          ) : activeAnalyticsTab === 'users' ? (
            <>
              <div className="ao-chart-kpis">
                <div className="ao-chart-kpi">
                  <strong>{formatNumber(userSignupChart.total14)}</strong>
                  <span>tài khoản mới trong 14 ngày gần nhất</span>
                </div>
                <div className="ao-chart-kpi">
                  <strong>{formatNumber(userSignupChart.recent7)}</strong>
                  <span>tài khoản trong 7 ngày qua</span>
                </div>
                {userSignupChart.delta !== null && (
                  <span className={`ao-delta-pill${userSignupChart.delta >= 0 ? ' is-up' : ' is-down'}`}>
                    {userSignupChart.delta >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                    {Math.abs(userSignupChart.delta)}% so với tuần trước
                  </span>
                )}
              </div>
              <AreaTrendChart
                data={userSignupChart.items}
                title="Tài khoản đăng ký mới 14 ngày gần nhất"
                valueLabel="tài khoản"
                height={300}
                tone="blue"
              />
            </>
          ) : (
            <>
              <div className="ao-chart-kpis">
                <div className="ao-chart-kpi">
                  <strong>{formatNumber(cefrColumnChart.grandTotal)}</strong>
                  <span>tài nguyên phân tầng theo chuẩn CEFR (A1 → C2)</span>
                </div>
                <div className="ao-cefr-pills">
                  {CEFR_ORDER.map(lvl => (
                    <span key={lvl} className={`ao-cefr-chip ao-cefr-chip--${lvl.toLowerCase()}`}>
                      {lvl}: {formatNumber((data.content.questionBank?.byLevel?.[lvl] ?? 0) + (data.courses.byCefr[lvl] ?? 0) + (data.content.speakingByCefr[lvl] ?? 0))}
                    </span>
                  ))}
                </div>
              </div>
              <ColumnChart
                data={cefrColumnChart.columns}
                title="Tổng hợp câu hỏi, khóa học và kịch bản AI theo bậc CEFR"
                valueLabel="học liệu & lớp"
                height={300}
              />
            </>
          )}
        </section>

        <section className="ao-panel ao-span-4">
          <div className="ao-panel-head">
            <div className="ao-panel-title-group">
              <span className="ao-panel-icon ao-panel-icon--amber"><Crown size={17} /></span>
              <div>
                <h2>Cơ cấu Gói cước</h2>
                <small>{DONUT_SUBTITLES[donutMode]}</small>
              </div>
            </div>

            <div className="ao-seg-tabs ao-seg-tabs--sm" role="tablist" aria-label="Chế độ biểu đồ tròn">
              <button
                type="button"
                role="tab"
                aria-selected={donutMode === 'paid'}
                className={`ao-seg-tab${donutMode === 'paid' ? ' is-active' : ''}`}
                onClick={() => setDonutMode('paid')}
              >
                Trả phí
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={donutMode === 'plans'}
                className={`ao-seg-tab${donutMode === 'plans' ? ' is-active' : ''}`}
                onClick={() => setDonutMode('plans')}
              >
                Tất cả
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={donutMode === 'sources'}
                className={`ao-seg-tab${donutMode === 'sources' ? ' is-active' : ''}`}
                onClick={() => setDonutMode('sources')}
              >
                Kênh
              </button>
            </div>
          </div>

          {loading || !data ? (
            <PanelSkeleton rows={3} />
          ) : (
            <>
              <DonutChart
                segments={donutSegments}
                title={DONUT_SUBTITLES[donutMode]}
                centerLabel={donutMode === 'sources' ? 'Lượt đăng ký' : donutMode === 'paid' ? 'Học viên trả phí' : 'Tổng học viên'}
              />
              <div className="ao-sub-foot">
                <div className="ao-sub-stat">
                  <span>Mới tháng này</span>
                  <strong className="is-emerald">+{formatNumber(data.subscriptions.startedThisMonth)}</strong>
                </div>
                <div className="ao-sub-stat">
                  <span>Sắp hết hạn ({data.subscriptions.endingSoonDays} ngày)</span>
                  <strong className={data.subscriptions.endingSoon > 0 ? 'is-amber' : ''}>{formatNumber(data.subscriptions.endingSoon)}</strong>
                </div>
              </div>
            </>
          )}
        </section>

        <section className="ao-panel ao-span-7">
          <div className="ao-panel-head">
            <div className="ao-panel-title-group">
              <span className="ao-panel-icon ao-panel-icon--violet"><Layers size={17} /></span>
              <div>
                <h2>Bản đồ Nhiệt Ngân hàng Câu hỏi (CEFR × Kỹ năng)</h2>
                <small>Mật độ câu hỏi Placement đang kích hoạt trên từng bậc năng lực</small>
              </div>
            </div>
            <button type="button" className="ao-link-btn" onClick={() => go('questions')}>
              <span>Mở ngân hàng</span>
              <ChevronRight size={14} />
            </button>
          </div>

          {loading || !data ? (
            <PanelSkeleton rows={4} />
          ) : (
            <>
              <div className="ao-heatmap-wrap">
                <table className="ao-heatmap">
                  <thead>
                    <tr>
                      <th>Kỹ năng</th>
                      {CEFR_ORDER.map(lvl => (
                        <th key={lvl}>
                          <span className={`ao-cefr-chip ao-cefr-chip--${lvl.toLowerCase()}`}>{lvl}</span>
                        </th>
                      ))}
                      <th>Tổng</th>
                    </tr>
                  </thead>
                  <tbody>
                    {MATRIX_SKILLS.map(skill => {
                      let rowActive = 0
                      return (
                        <tr key={skill.key}>
                          <td className="ao-heatmap-skill">
                            <span className="ao-heatmap-skill-icon">{skill.icon}</span>
                            <span>{skill.label}</span>
                          </td>
                          {CEFR_ORDER.map(lvl => {
                            const cell = matrixLookup.get(`${lvl}_${skill.key}`) ?? { active: 0, inactive: 0 }
                            rowActive += cell.active
                            return (
                              <td key={lvl}>
                                <button
                                  type="button"
                                  className={`ao-heat-cell ${heatClass(cell.active)}`}
                                  onClick={() => go('questions')}
                                  title={`${skill.label} · CEFR ${lvl}: ${cell.active} câu active${cell.inactive > 0 ? `, ${cell.inactive} tạm ẩn` : ''}`}
                                >
                                  <strong>{cell.active}</strong>
                                </button>
                              </td>
                            )
                          })}
                          <td className="ao-heatmap-total">{formatNumber(rowActive)}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              <div className="ao-heatmap-legend">
                <span>Mật độ câu hỏi:</span>
                <span className="ao-heat-swatch ao-heat--0">0 (Cần bổ sung)</span>
                <span className="ao-heat-swatch ao-heat--1">1–4</span>
                <span className="ao-heat-swatch ao-heat--2">5–14</span>
                <span className="ao-heat-swatch ao-heat--3">15–29</span>
                <span className="ao-heat-swatch ao-heat--4">30+ (Dồi dào)</span>
              </div>
            </>
          )}
        </section>

        <section className="ao-panel ao-span-5">
          <div className="ao-panel-head">
            <div className="ao-panel-title-group">
              <span className="ao-panel-icon ao-panel-icon--brand"><Flame size={17} /></span>
              <div>
                <h2>Chỉ số Sẵn sàng Học liệu & Chủ đề</h2>
                <small>Chất lượng xuất bản nội dung học tập và phát âm</small>
              </div>
            </div>
            <button type="button" className="ao-link-btn" onClick={() => go('topics')}>
              <span>Kho chủ đề</span>
              <ChevronRight size={14} />
            </button>
          </div>

          {loading || !data ? (
            <PanelSkeleton rows={4} />
          ) : (
            <div className="ao-health-stack">
              <div className="ao-meters">
                {healthBars.map(bar => (
                  <button
                    key={bar.key}
                    type="button"
                    className={`ao-meter-card ao-meter-card--${bar.tone}`}
                    onClick={() => go(bar.target)}
                  >
                    <RadialGauge percent={bar.percent} tone={bar.tone} size={58} stroke={7} caption={bar.label} />
                    <div className="ao-meter-text">
                      <strong>{bar.label}</strong>
                      <small>{bar.detail}</small>
                    </div>
                  </button>
                ))}
              </div>

              <div className="ao-ipa-strip">
                <div className="ao-ipa-badge">
                  <Volume2 size={16} />
                  <span>Chuẩn ngữ âm IPA ({data.content.ipaTotal} âm vị)</span>
                </div>
                <div className="ao-ipa-pills">
                  <span>{data.content.ipaBreakdown.monophthongs} nguyên âm đơn</span>
                  <span>{data.content.ipaBreakdown.diphthongs} nguyên âm đôi</span>
                  <span>{data.content.ipaBreakdown.consonants} phụ âm</span>
                </div>
              </div>

              {data.content.topTopics.length > 0 && (
                <div className="ao-top-topics">
                  <span className="ao-section-eyebrow">Chủ đề giàu từ vựng nhất</span>
                  <div className="ao-topic-chips">
                    {data.content.topTopics.map((topic, idx) => (
                      <button
                        key={topic.id}
                        type="button"
                        className="ao-topic-chip"
                        onClick={() => go('vocabularies')}
                        title={`${topic.nameVi} (${topic.nameEn})`}
                      >
                        <span className={`ao-rank ao-rank--${idx + 1}`}>#{idx + 1}</span>
                        <span className="ao-topic-name">{topic.nameVi || topic.nameEn}</span>
                        <b>{formatNumber(topic.vocabularyCount ?? 0)} từ</b>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        <section className="ao-panel ao-span-4">
          <div className="ao-panel-head">
            <div className="ao-panel-title-group">
              <span className="ao-panel-icon ao-panel-icon--rose"><ShieldCheck size={17} /></span>
              <div>
                <h2>Cần xử lý & Cảnh báo</h2>
                <small>{data ? `${data.alerts.length} hạng mục phát hiện tự động` : 'Kiểm tra vận hành'}</small>
              </div>
            </div>
          </div>

          {loading || !data ? (
            <PanelSkeleton rows={3} />
          ) : data.alerts.length === 0 ? (
            <div className="ao-all-clear">
              <div className="ao-all-clear-icon"><CheckCircle2 size={28} /></div>
              <strong>Vận hành hoàn hảo 100%!</strong>
              <p>Tất cả khóa học đã có giáo viên phụ trách, không có giao dịch treo và kho học liệu đạt độ phủ tốt.</p>
            </div>
          ) : (
            <div className="ao-alert-list">
              {data.alerts.slice(0, 4).map(alert => (
                <div key={alert.id} className={`ao-alert-card ao-alert-card--${alert.severity}`}>
                  <div className="ao-alert-top">
                    <span className="ao-alert-badge">{alert.badge}</span>
                    <span className="ao-alert-dot" aria-hidden="true" />
                  </div>
                  <h3>{alert.title}</h3>
                  <p>{alert.description}</p>
                  <Button
                    variant="outline"
                    size="sm"
                    rightIcon={<ChevronRight size={14} />}
                    onClick={() => go(alert.targetPage)}
                  >
                    {alert.actionLabel}
                  </Button>
                </div>
              ))}
            </div>
          )}

          {data && (
            <ul className="ao-health-check" aria-label="Kiểm tra sức khỏe hệ thống">
              {healthChecks.map(check => (
                <li key={check.key} className={check.healthy ? 'is-ok' : 'is-warn'}>
                  {check.healthy ? <CheckCircle2 size={14} aria-hidden="true" /> : <AlertTriangle size={14} aria-hidden="true" />}
                  <span>{check.label}</span>
                  <b>{check.value}</b>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="ao-panel ao-span-4">
          <div className="ao-panel-head">
            <div className="ao-panel-title-group">
              <span className="ao-panel-icon ao-panel-icon--blue"><GraduationCap size={17} /></span>
              <div>
                <h2>Đào tạo & Giảng viên</h2>
                <small>{courseTab === 'featured' ? 'Tiến độ các khóa đào tạo' : 'Phân bổ lớp theo giáo viên'}</small>
              </div>
            </div>

            <div className="ao-seg-tabs ao-seg-tabs--sm" role="tablist" aria-label="Chế độ danh sách đào tạo">
              <button
                type="button"
                role="tab"
                aria-selected={courseTab === 'featured'}
                className={`ao-seg-tab${courseTab === 'featured' ? ' is-active' : ''}`}
                onClick={() => setCourseTab('featured')}
              >
                Khóa học
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={courseTab === 'teachers'}
                className={`ao-seg-tab${courseTab === 'teachers' ? ' is-active' : ''}`}
                onClick={() => setCourseTab('teachers')}
              >
                Giáo viên
              </button>
            </div>
          </div>

          {loading || !data ? (
            <PanelSkeleton rows={4} />
          ) : courseTab === 'featured' ? (
            data.courses.featured.length === 0 ? (
              <div className="ao-empty-box">Chưa có khóa đào tạo nào trong hệ thống.</div>
            ) : (
              <ul className="ao-course-list">
                {data.courses.featured.map((course, idx) => {
                  const phase = coursePhase(course)
                  return (
                    <li key={course.id}>
                      <button
                        type="button"
                        className="ao-course-row"
                        onClick={() => navigate(`/courses/${course.id}`, { state: { course } })}
                      >
                        <span className={`ao-course-avatar ao-course-avatar--${idx % 5}`} aria-hidden="true">
                          {courseInitials(course)}
                        </span>
                        <span className="ao-course-info">
                          <strong title={course.name}>{course.name}</strong>
                          <small>
                            {course.teacher?.fullName ? `GV: ${course.teacher.fullName}` : 'Chưa phân công GV'}
                            {' · '}
                            {coursePlanLabel(course.requiredPlan)}
                          </small>
                          <span className="ao-course-bar">
                            <i style={{ width: `${phase.percent}%` }} />
                          </span>
                        </span>
                        <span className="ao-course-meta">
                          {course.cefrTarget && (
                            <span className={`ao-cefr-chip ao-cefr-chip--${course.cefrTarget.toLowerCase()}`}>
                              {course.cefrTarget}
                            </span>
                          )}
                          <small>{phase.label}</small>
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            )
          ) : data.courses.teacherWorkloads.length === 0 ? (
            <div className="ao-empty-box">Chưa có dữ liệu phân công giảng viên.</div>
          ) : (
            <ul className="ao-course-list">
              {data.courses.teacherWorkloads.map((teacher, idx) => (
                <li key={teacher.teacherId}>
                  <button type="button" className="ao-course-row" onClick={() => go('courses')}>
                    <span className={`ao-course-avatar ao-course-avatar--${(idx + 2) % 5}`} aria-hidden="true">
                      {teacherInitials(teacher.fullName)}
                    </span>
                    <span className="ao-course-info">
                      <strong>{teacher.fullName}</strong>
                      <small>{teacher.email}</small>
                    </span>
                    <span className="ao-teacher-load">
                      <b>{teacher.activeCourses} lớp mở</b>
                      <small>Tổng {teacher.totalCourses} khóa</small>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="ao-panel ao-span-4">
          <div className="ao-panel-head">
            <div className="ao-panel-title-group">
              <span className="ao-panel-icon ao-panel-icon--cyan"><Activity size={17} /></span>
              <div>
                <h2>Dòng sự kiện Hệ thống</h2>
                <small>Hoạt động thực tế mới nhất trên toàn nền tảng</small>
              </div>
            </div>
          </div>

          {loading || !data ? (
            <PanelSkeleton rows={5} />
          ) : data.feed.length === 0 ? (
            <div className="ao-empty-box">Chưa ghi nhận hoạt động mới nào.</div>
          ) : (
            <ol className="ao-feed">
              {feedGroups.map(group => (
                <li key={group.label} className="ao-feed-group">
                  <span className="ao-feed-day">{group.label}</span>
                  <ol className="ao-feed-items">
                    {group.events.map(event => (
                      <li key={event.id}>
                        <button type="button" className="ao-feed-row" onClick={() => go(event.targetPage)}>
                          <span className={`ao-feed-badge ao-feed-badge--${event.type.toLowerCase()}`} aria-hidden="true">
                            {FEED_ICONS[event.type]}
                          </span>
                          <span className="ao-feed-body">
                            <span className="ao-feed-line">
                              <b>{event.actor}</b> {event.summary}
                            </span>
                            <small>{event.meta}</small>
                          </span>
                          <time className="ao-feed-time">{relativeTimeVi(event.occurredAt)}</time>
                        </button>
                      </li>
                    ))}
                  </ol>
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

