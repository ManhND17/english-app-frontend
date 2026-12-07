import { type FormEvent, type ReactNode, useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BarChart3, Check, CreditCard, Crown, Gem, Gift, Layers, Pencil, RefreshCw, Search, Sparkles, Users, X } from 'lucide-react'
import Button from '../components/common/Button'
import Pagination from '../components/common/Pagination'
import ScrollArea from '../components/common/ScrollArea'
import MessageComponent from '../components/MessageComponent'
import PeriodPicker, { usePeriod } from '../components/dashboard/PeriodPicker'
import ActionTiles from '../components/subscriptions/ActionTiles'
import CohortTable from '../components/subscriptions/CohortTable'
import FreeLimitCard from '../components/subscriptions/FreeLimitCard'
import GrantsCard from '../components/subscriptions/GrantsCard'
import InsightKpis from '../components/subscriptions/InsightKpis'
import PaidMovementChart from '../components/subscriptions/PaidMovementChart'
import PlanComparisonTable from '../components/subscriptions/PlanComparisonTable'
import PanelHead from '../components/teacher-overview/PanelHead'
import PanelSkeleton from '../components/teacher-overview/PanelSkeleton'
import '../styles/charts.css'
import '../styles/admin-dashboard.css'
import '../styles/teacher-overview.css'
import '../styles/subscription-insights.css'
import { coursePlanLabel, formatPlanPrice } from '../components/courses/courseDisplay'
import { toast } from '../lib/toast'
import { adminService } from '../services/adminService'
import { adminSubscriptionService, subscriptionPlanService } from '../services/subscriptionPlanService'
import type {
  AdminSubscription,
  PlanName,
  StoreOrderOfferType,
  StoreSubscriptionState,
  SubscriptionFlag,
  SubscriptionInsights,
  SubscriptionPlan,
  SubscriptionSource,
  SubscriptionState,
  UserProfile,
} from '../types'
import { type DateRange, formatDay } from '../utils/dateRange'
import { formatDate, formatNumber } from '../utils/format'
import { usePagination } from '../hooks/usePagination'

type Tab = 'subscriptions' | 'plans' | 'analytics'

const PAID_PLANS: PlanName[] = ['PREMIUM', 'PRO_MAX']
const STATE_LABELS: Record<SubscriptionState, string> = {
  ACTIVE: 'Hiệu lực',
  EXPIRED: 'Hết hạn',
  CANCELLED: 'Đã hủy',
  PENDING_PAYMENT: 'Chờ thanh toán',
}
const SOURCE_LABELS: Record<SubscriptionSource, string> = {
  GOOGLE_PLAY: 'Google Play',
  APPLE: 'App Store',
  VNPAY: 'VNPay',
  ADMIN: 'Cấp tay',
}
// Store purchases can only be cancelled by the buyer in the store itself.
const STORE_SOURCES: ReadonlySet<SubscriptionSource> = new Set(['GOOGLE_PLAY', 'APPLE'])
const STORE_STATE_BADGES: Partial<Record<StoreSubscriptionState, string>> = {
  IN_GRACE_PERIOD: 'Gia hạn lỗi',
  ON_HOLD: 'Tạm giữ',
  PAUSED: 'Tạm dừng',
  REVOKED: 'Hoàn tiền',
  REPLACED: 'Đã đổi gói',
}
const OFFER_TYPE_BADGES: Partial<Record<StoreOrderOfferType, { label: string; tone: string }>> = {
  PROMO_CODE: { label: 'Mã khuyến mãi', tone: 'ov-chip--amber' },
  FREE_TRIAL: { label: 'Dùng thử', tone: 'ov-chip--gray' },
  DISCOUNT_OFFER: { label: 'Giảm giá', tone: 'ov-chip--green' },
}
const PLAN_ICONS: Record<PlanName, JSX.Element> = {
  BASIC: <Users size={15} />,
  PREMIUM: <Gem size={15} />,
  PRO_MAX: <Crown size={15} />,
}

// coursePlanLabel names the type of a course, which has no Basic and shows it as Premium; here Basic is the free plan.
const planLabel = (plan: PlanName) => (plan === 'BASIC' ? 'Basic' : coursePlanLabel(plan))

export default function SubscriptionManagementPage() {
  const period = usePeriod('30d')
  const range = period.selection.range
  const [includeSandbox, setIncludeSandbox] = useState(false)
  const [insights, setInsights] = useState<SubscriptionInsights | null>(null)
  const [loading, setLoading] = useState(true)
  const [reload, setReload] = useState(0)
  const [tab, setTab] = useState<Tab>('subscriptions')
  const [flag, setFlag] = useState<SubscriptionFlag | ''>('')
  const [plans, setPlans] = useState<SubscriptionPlan[]>([])
  const [error, setError] = useState('')
  const [granting, setGranting] = useState(false)
  const [lastGranted, setLastGranted] = useState<AdminSubscription | null>(null)

  const loadPlans = useCallback(() => {
    subscriptionPlanService.list()
      .then(list => setPlans([...list].sort((a, b) => a.price - b.price)))
      .catch(err => setError(err instanceof Error ? err.message : 'Không tải được danh sách gói cước.'))
  }, [])

  useEffect(() => { loadPlans() }, [loadPlans])

  useEffect(() => {
    if (!range) return
    let cancelled = false
    setLoading(true)
    adminSubscriptionService.insights(range, includeSandbox)
      .then(result => { if (!cancelled) setInsights(result) })
      .catch(err => { if (!cancelled) setError(err instanceof Error ? err.message : 'Không tải được số liệu gói cước.') })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [range?.from, range?.to, includeSandbox, reload])

  const selectFlag = (next: SubscriptionFlag) => {
    setFlag(current => (current === next ? '' : next))
  }

  return (
    <div className="sm-page sb-page si-page">
      <MessageComponent type="error" message={error} onClose={() => setError('')} />

      <div className="sb-topbar">
        <div className="sb-tabs" role="tablist" aria-label="Mục quản lý gói cước">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'subscriptions'}
            className={`sb-tab${tab === 'subscriptions' ? ' is-active' : ''}`}
            onClick={() => setTab('subscriptions')}
          >
            <CreditCard size={15} aria-hidden="true" />
            <span>Lượt đăng ký</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'plans'}
            className={`sb-tab${tab === 'plans' ? ' is-active' : ''}`}
            onClick={() => setTab('plans')}
          >
            <Layers size={15} aria-hidden="true" />
            <span>Gói cước</span>
            {plans.length > 0 && <span className="sb-tab-badge">{plans.length}</span>}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'analytics'}
            className={`sb-tab${tab === 'analytics' ? ' is-active' : ''}`}
            onClick={() => setTab('analytics')}
          >
            <BarChart3 size={15} aria-hidden="true" />
            <span>Thống kê</span>
          </button>
        </div>

        <Button variant="primary" icon={<Gift size={15} />} onClick={() => setGranting(true)}>
          Cấp gói
        </Button>
      </div>

      {tab === 'subscriptions' && (
        <>
          {insights ? <InsightKpis insights={insights} compact /> : <PanelSkeleton rows={1} />}
          <SubscriptionList
            actions={insights?.actions ?? null}
            flag={flag}
            onFlagChange={setFlag}
            onSelectFlag={selectFlag}
            range={range}
            includeSandbox={includeSandbox}
            lastGranted={lastGranted}
            onDismissGranted={() => setLastGranted(null)}
            reloadKey={reload}
            onChanged={() => setReload(value => value + 1)}
          />
        </>
      )}

      {tab === 'plans' && (
        <div className="sb-plans-view">
          <PlanList plans={plans} onSaved={loadPlans} />
          <section className="ov-panel">
            <PanelHead title="Hiệu quả theo gói" />
            {insights ? <PlanComparisonTable plans={insights.plans} /> : <PanelSkeleton rows={2} />}
          </section>
        </div>
      )}

      {tab === 'analytics' && (
        <>
          <div className="si-toolbar">
            <PeriodPicker period={period} showGranularity={false} />
            <label className="si-sandbox" title="Bao gồm giao dịch của tài khoản license tester">
              <input type="checkbox" checked={includeSandbox} onChange={event => setIncludeSandbox(event.target.checked)} />
              <span>Giao dịch thử</span>
            </label>
          </div>
          {period.selection.error && <p className="si-range-error" role="alert">{period.selection.error}</p>}

          {insights ? <InsightKpis insights={insights} /> : <PanelSkeleton rows={1} tall />}

          <div className="ov-grid">
            <section className="ov-panel ov-span-7">
              <PanelHead title="Biến động trả phí" note="12 tháng" />
              {insights ? <PaidMovementChart months={insights.months} /> : <PanelSkeleton rows={4} tall />}
            </section>
            <section className="ov-panel ov-span-5">
              <PanelHead title="Giữ chân theo tháng" />
              {insights ? <CohortTable cohorts={insights.cohorts} /> : <PanelSkeleton rows={6} />}
            </section>
            <section className="ov-panel ov-span-5">
              <PanelHead title="Gói cấp tay" />
              {insights ? <GrantsCard grants={insights.grants} /> : <PanelSkeleton rows={2} />}
            </section>
            <section className="ov-panel ov-span-7">
              <PanelHead title="Giới hạn AI gói Free" />
              {insights ? <FreeLimitCard limit={insights.freeLimit} /> : <PanelSkeleton rows={3} />}
            </section>
          </div>
          {loading && insights && <span className="si-refreshing" role="status">Đang cập nhật…</span>}
        </>
      )}

      {granting && (
        <GrantModal
          plans={plans}
          onClose={() => setGranting(false)}
          onGranted={granted => {
            setGranting(false)
            setLastGranted(granted)
            setTab('subscriptions')
            toast.success(`Đã cấp gói ${planLabel(granted.plan)} cho ${granted.user.fullName} đến ${formatDate(granted.endDate)}.`)
            setReload(value => value + 1)
          }}
        />
      )}
    </div>
  )
}

const lastActiveText = (day?: string | null) => {
  if (!day) return 'Chưa học'
  const days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(`${day}T00:00:00`).getTime()) / 86_400_000)
  return days <= 0 ? 'Hôm nay' : days === 1 ? 'Hôm qua' : `${days} ngày trước`
}

interface SubscriptionListProps {
  actions: SubscriptionInsights['actions'] | null
  flag: SubscriptionFlag | ''
  onFlagChange: (flag: SubscriptionFlag | '') => void
  onSelectFlag: (flag: SubscriptionFlag) => void
  range: DateRange | null
  includeSandbox: boolean
  lastGranted: AdminSubscription | null
  onDismissGranted: () => void
  reloadKey: number
  onChanged: () => void
}

function SubscriptionList({
  actions,
  flag,
  onFlagChange,
  onSelectFlag,
  range,
  includeSandbox,
  lastGranted,
  onDismissGranted,
  reloadKey,
  onChanged,
}: SubscriptionListProps) {
  const navigate = useNavigate()
  const [items, setItems] = useState<AdminSubscription[]>([])
  const [totalElements, setTotalElements] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [inRange, setInRange] = useState(false)
  const [keyword, setKeyword] = useState('')
  const [search, setSearch] = useState('')
  const [plan, setPlan] = useState<PlanName | ''>('')
  const [state, setState] = useState<SubscriptionState | ''>('')
  const { page, size, setPage, setSize } = usePagination({ defaultSize: 20 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [cancelling, setCancelling] = useState<AdminSubscription | null>(null)

  const from = inRange ? range?.from : undefined
  const to = inRange ? range?.to : undefined
  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const result = await adminSubscriptionService.list({ keyword: search, plan, state, flag, from, to, includeSandbox, page, size })
      setItems(result.content || [])
      setTotalElements(result.totalElements)
      setTotalPages(result.totalPages)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không tải được danh sách đăng ký.')
    } finally {
      setLoading(false)
    }
  }, [search, plan, state, flag, from, to, includeSandbox, page, size, reloadKey])

  useEffect(() => { void load() }, [load])
  useEffect(() => { setPage(0) }, [flag, from, to, includeSandbox])

  const refresh = () => { void load(); onChanged() }
  const rangeTooltip = range ? `Chỉ gói bắt đầu từ ${formatDay(range.from)} đến ${formatDay(range.to)}` : undefined

  return (
    <section className="sm-card sm-list-card sb-list-card">
      <MessageComponent type="error" message={error} onClose={() => setError('')} />

      <div className="sb-pills-row">
        <ActionTiles actions={actions} active={flag} onSelect={onSelectFlag} />
        {flag && (
          <button type="button" className="sb-clear-flag" onClick={() => onFlagChange('')}>
            <X size={13} />
            <span>Bỏ lọc ({formatNumber(totalElements)})</span>
          </button>
        )}
      </div>

      <div className="sm-list-toolbar sb-list-toolbar">
        <form className="sm-toolbar-filters" onSubmit={event => { event.preventDefault(); setSearch(keyword); setPage(0) }}>
          <label className="sb-search">
            <Search size={15} aria-hidden="true" />
            <input
              value={keyword}
              placeholder="Tìm tên hoặc email…"
              aria-label="Tìm học viên"
              onChange={event => setKeyword(event.target.value)}
              onBlur={() => { if (keyword !== search) { setSearch(keyword); setPage(0) } }}
            />
          </label>
          <select
            className="cm-select"
            value={plan}
            aria-label="Lọc theo gói"
            onChange={event => { setPlan(event.target.value as PlanName | ''); setPage(0) }}
          >
            <option value="">Mọi gói</option>
            {PAID_PLANS.map(name => <option key={name} value={name}>{planLabel(name)}</option>)}
          </select>
          <select
            className="cm-select"
            value={state}
            aria-label="Lọc theo trạng thái"
            onChange={event => { setState(event.target.value as SubscriptionState | ''); setPage(0) }}
          >
            <option value="">Mọi trạng thái</option>
            {(Object.keys(STATE_LABELS) as SubscriptionState[]).map(value => (
              <option key={value} value={value}>{STATE_LABELS[value]}</option>
            ))}
          </select>
          <label className="si-check" title={rangeTooltip}>
            <input type="checkbox" checked={inRange} disabled={!range} onChange={event => setInRange(event.target.checked)} />
            <span>Trong kỳ</span>
          </label>
        </form>
        <div className="sm-list-actions">
          <Button variant="outline" size="icon" title="Làm mới" aria-label="Làm mới" disabled={loading} onClick={refresh}>
            <RefreshCw size={15} className={loading ? 'cm-spin' : ''} />
          </Button>
        </div>
      </div>

      {lastGranted && (
        <div className="sb-grant-banner" role="status">
          <Sparkles size={15} aria-hidden="true" />
          <span>
            Đã cấp <strong>{planLabel(lastGranted.plan)}</strong> cho <strong>{lastGranted.user.fullName}</strong>.
          </span>
          <div className="sb-grant-banner-actions">
            <Button
              variant="primary"
              size="sm"
              onClick={() => navigate(`/enrollment-requests?tab=suggestions&studentId=${lastGranted.user.id}`)}
            >
              Khóa học gợi ý
            </Button>
            <button type="button" className="sm-banner-close" aria-label="Đóng" onClick={onDismissGranted}>
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      <ScrollArea direction="horizontal" className="sm-table-wrap">
        <table className="sm-table sm-student-table sb-table">
          <thead>
            <tr>
              <th>Học viên</th>
              <th>Gói</th>
              <th>Trạng thái</th>
              <th>Hiệu lực</th>
              <th>Gia hạn</th>
              <th>Học gần nhất</th>
              <th>Nguồn</th>
              <th aria-label="Thao tác" />
            </tr>
          </thead>
          <tbody>
            {loading && items.length === 0 ? (
              <tr><td colSpan={8}><span className="cm-muted">Đang tải…</span></td></tr>
            ) : items.length === 0 ? (
              <tr><td colSpan={8}>
                <div className="sm-empty">
                  <CreditCard size={28} />
                  <strong>Chưa có lượt đăng ký</strong>
                </div>
              </td></tr>
            ) : items.map(item => (
              <tr key={item.id} className="sm-row">
                <td className="sb-learner">
                  <strong title={item.user.fullName}>{item.user.fullName}</strong>
                  <span title={item.user.email}>{item.user.email}</span>
                </td>
                <td><span className="sb-plan">{PLAN_ICONS[item.plan]}{planLabel(item.plan)}</span></td>
                <td>
                  <span className="si-badges">
                    <span className={`sb-state sb-state--${item.state.toLowerCase()}`}>{STATE_LABELS[item.state]}</span>
                    {item.storeState && STORE_STATE_BADGES[item.storeState] && (
                      <span className="ov-chip ov-chip--amber">{STORE_STATE_BADGES[item.storeState]}</span>
                    )}
                    {item.sandbox && <span className="ov-chip ov-chip--gray" title="Giao dịch thử">Thử</span>}
                  </span>
                </td>
                <td className="sm-student-date">{formatDate(item.startDate)} – {formatDate(item.endDate)}</td>
                <td>
                  {item.autoRenewing === null || item.autoRenewing === undefined ? <span className="cm-muted">—</span>
                    : item.autoRenewing ? <span className="ov-chip ov-chip--green">Bật</span>
                    : <span className="ov-chip ov-chip--red">Tắt</span>}
                </td>
                <td className="sm-student-date">{lastActiveText(item.lastActiveOn)}</td>
                <td>
                  <span className="si-badges">
                    <span>{SOURCE_LABELS[item.source]}</span>
                    {item.offerType && OFFER_TYPE_BADGES[item.offerType] && (
                      <span className={`ov-chip ${OFFER_TYPE_BADGES[item.offerType]!.tone}`}>
                        {OFFER_TYPE_BADGES[item.offerType]!.label}
                      </span>
                    )}
                  </span>
                </td>
                <td className="sb-actions">
                  {item.state === 'ACTIVE' && !STORE_SOURCES.has(item.source) && (
                    <Button variant="ghost" size="sm" onClick={() => setCancelling(item)}>Kết thúc</Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </ScrollArea>

      {totalElements > 0 && (
        <Pagination
          page={page}
          totalPages={totalPages}
          totalElements={totalElements}
          itemName="lượt đăng ký"
          loading={loading}
          size={size}
          onPageChange={setPage}
          onSizeChange={setSize}
        />
      )}

      {cancelling && (
        <CancelModal
          subscription={cancelling}
          onClose={() => setCancelling(null)}
          onCancelled={() => {
            setCancelling(null)
            toast.success('Đã kết thúc gói.')
            refresh()
          }}
        />
      )}
    </section>
  )
}

interface GrantModalProps {
  plans: SubscriptionPlan[]
  onClose: () => void
  onGranted: (subscription: AdminSubscription) => void
}

function GrantModal({ plans, onClose, onGranted }: GrantModalProps) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<UserProfile[]>([])
  const [learner, setLearner] = useState<UserProfile | null>(null)
  const [plan, setPlan] = useState<PlanName>('PREMIUM')
  const [days, setDays] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const planDays = plans.find(item => item.name === plan)?.durationDays

  useEffect(() => {
    if (learner || query.trim().length < 2) { setResults([]); return }
    const timer = window.setTimeout(() => {
      adminService.listUsers({ keyword: query.trim(), role: 'STUDENT', size: 8 })
        .then(page => setResults(page.content || []))
        .catch(() => setResults([]))
    }, 250)
    return () => window.clearTimeout(timer)
  }, [query, learner])

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!learner) { setError('Hãy chọn học viên.'); return }
    const durationDays = days.trim() ? Number(days) : undefined
    if (durationDays !== undefined && (!Number.isInteger(durationDays) || durationDays < 1 || durationDays > 3650)) {
      setError('Thời hạn từ 1 đến 3650 ngày.')
      return
    }
    setSaving(true)
    setError('')
    try {
      onGranted(await adminSubscriptionService.grant({ userId: learner.id, plan, durationDays }))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không cấp được gói.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="cc-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget && !saving) onClose() }}>
      <section className="cc-modal cf-modal sb-modal" role="dialog" aria-modal="true" aria-labelledby="sb-grant-title">
        <header className="cf-modal-header">
          <h2 id="sb-grant-title">Cấp gói cho học viên</h2>
          <button type="button" className="cc-modal-close" aria-label="Đóng" disabled={saving} onClick={onClose}><X size={18} /></button>
        </header>
        <form onSubmit={submit}>
          <div className="cf-modal-body cf-form scroll-area scroll-area--vertical">
            <div className="cf-field cf-span-2">
              <label htmlFor="sb-learner">Học viên <span className="cf-required">*</span></label>
              {learner ? (
                <div className="sb-picked">
                  <span><strong>{learner.fullName}</strong><small>{learner.email}</small></span>
                  <Button type="button" variant="ghost" size="sm" disabled={saving} onClick={() => { setLearner(null); setQuery('') }}>Đổi</Button>
                </div>
              ) : (
                <>
                  <input id="sb-learner" className="cf-input" value={query} autoFocus placeholder="Nhập tên hoặc email…"
                    onChange={event => setQuery(event.target.value)} />
                  {results.length > 0 && (
                    <ul className="sb-results" role="listbox" aria-label="Học viên tìm được">
                      {results.map(user => (
                        <li key={user.id}>
                          <button type="button" onClick={() => { setLearner(user); setResults([]) }}>
                            <strong>{user.fullName}</strong><small>{user.email}</small>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              )}
            </div>
            <div className="cf-field">
              <label htmlFor="sb-plan">Gói <span className="cf-required">*</span></label>
              <select id="sb-plan" className="cf-input" value={plan} disabled={saving}
                onChange={event => setPlan(event.target.value as PlanName)}>
                {PAID_PLANS.map(name => <option key={name} value={name}>{planLabel(name)}</option>)}
              </select>
            </div>
            <div className="cf-field">
              <label htmlFor="sb-days">Thời hạn (ngày)</label>
              <input id="sb-days" className="cf-input" type="number" min={1} max={3650} value={days} disabled={saving}
                placeholder={planDays ? `Mặc định ${planDays}` : 'Theo gói'} onChange={event => setDays(event.target.value)} />
            </div>
            {error && <div className="cc-modal-error cf-span-2" role="alert">{error}</div>}
          </div>
          <footer className="cc-modal-footer">
            <Button type="button" variant="secondary" disabled={saving} onClick={onClose}>Hủy</Button>
            <Button type="submit" variant="primary" loading={saving} loadingText="Đang cấp…" icon={<Gift size={15} />}>Cấp gói</Button>
          </footer>
        </form>
      </section>
    </div>
  )
}

interface CancelModalProps {
  subscription: AdminSubscription
  onClose: () => void
  onCancelled: () => void
}

function CancelModal({ subscription, onClose, onCancelled }: CancelModalProps) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function confirm() {
    setSaving(true)
    setError('')
    try {
      await adminSubscriptionService.cancel(subscription.id)
      onCancelled()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không kết thúc được gói.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="cc-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget && !saving) onClose() }}>
      <section className="cc-modal cf-modal sb-modal sb-modal--small" role="dialog" aria-modal="true" aria-labelledby="sb-cancel-title">
        <header className="cf-modal-header">
          <h2 id="sb-cancel-title">Kết thúc gói ngay?</h2>
          <button type="button" className="cc-modal-close" aria-label="Đóng" disabled={saving} onClick={onClose}><X size={18} /></button>
        </header>
        <div className="cf-modal-body">
          <p>
            Kết thúc gói <strong>{planLabel(subscription.plan)}</strong> của <strong>{subscription.user.fullName}</strong>{' '}
            (hạn {formatDate(subscription.endDate)})? Học viên sẽ trở về gói Basic.
          </p>
          {error && <div className="cc-modal-error" role="alert">{error}</div>}
        </div>
        <footer className="cc-modal-footer">
          <Button type="button" variant="secondary" disabled={saving} onClick={onClose}>Giữ gói</Button>
          <Button type="button" variant="danger" loading={saving} loadingText="Đang xử lý…" onClick={confirm}>Kết thúc</Button>
        </footer>
      </section>
    </div>
  )
}

interface PlanListProps {
  plans: SubscriptionPlan[]
  onSaved: () => void
}

function PlanList({ plans, onSaved }: PlanListProps) {
  const [editing, setEditing] = useState<SubscriptionPlan | null>(null)

  return (
    <>
      <div className="sb-plans">
        {plans.map(plan => (
          <article key={plan.id} className={`sb-plan-card sb-plan-card--${plan.name.toLowerCase()}`}>
            <header className="sb-plan-head">
              <span className="sb-plan">
                <span className="sb-plan-icon">{PLAN_ICONS[plan.name]}</span>
                <span>{planLabel(plan.name)}</span>
              </span>
              <Button
                variant="ghost"
                size="icon"
                title="Sửa gói"
                aria-label={`Sửa gói ${planLabel(plan.name)}`}
                onClick={() => setEditing(plan)}
              >
                <Pencil size={15} />
              </Button>
            </header>

            <div className="sb-price-row">
              <strong className="sb-price">{formatPlanPrice(plan)}</strong>
            </div>

            <dl className="sb-limits">
              <div>
                <dt>Lượt AI / ngày</dt>
                <dd>{plan.name === 'BASIC' ? (plan.aiPromptLimit ?? 'Mặc định') : 'Không giới hạn'}</dd>
              </div>
              <div>
                <dt>Kịch bản tự tạo</dt>
                <dd>{plan.customScenarioLimit ?? 'Mặc định'}</dd>
              </div>
              <div>
                <dt>Lượt nói / phiên</dt>
                <dd>{plan.customSessionTurnLimit ?? 'Mặc định'}</dd>
              </div>
              <div>
                <dt>Câu hỏi gia sư AI / ngày</dt>
                <dd>{plan.tutorDailyLimit ?? 'Không giới hạn'}</dd>
              </div>
            </dl>

            {plan.description && (
              <ul className="sb-features">
                {descriptionPoints(plan.description).map(point => (
                  <li key={point}><Check size={14} aria-hidden="true" /><span>{highlight(point)}</span></li>
                ))}
              </ul>
            )}

            <footer className="sb-stores">
              <div className="sb-store">
                <span>Google Play</span>
                {plan.googleProductId ? <code>{plan.googleProductId}</code> : <em>Không bán</em>}
              </div>
              <div className="sb-store">
                <span>App Store</span>
                {plan.appleProductId ? <code>{plan.appleProductId}</code> : <em>Không bán</em>}
              </div>
            </footer>
          </article>
        ))}
      </div>
      {editing && (
        <PlanEditModal
          plan={editing}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); toast.success('Đã lưu gói cước.'); onSaved() }}
        />
      )}
    </>
  )
}

function descriptionPoints(description: string): string[] {
  return description.split(/(?<=[.!?])\s+/).map(point => point.trim().replace(/[.]$/, '')).filter(Boolean)
}

function highlight(point: string): ReactNode[] {
  return point.split(/(\d+(?:[.,]\d+)?(?:\s?(?:lượt|ngày|kịch bản|lần))?|không giới hạn|miễn phí)/gi)
    .map((part, index) => index % 2 === 1 ? <strong key={index}>{part}</strong> : part)
}

interface PlanEditModalProps {
  plan: SubscriptionPlan
  onClose: () => void
  onSaved: () => void
}

function PlanEditModal({ plan, onClose, onSaved }: PlanEditModalProps) {
  const [price, setPrice] = useState(String(plan.price ?? 0))
  const [durationDays, setDurationDays] = useState(String(plan.durationDays))
  const [aiPromptLimit, setAiPromptLimit] = useState(plan.aiPromptLimit != null ? String(plan.aiPromptLimit) : '')
  const [scenarioLimit, setScenarioLimit] = useState(plan.customScenarioLimit != null ? String(plan.customScenarioLimit) : '')
  const [turnLimit, setTurnLimit] = useState(plan.customSessionTurnLimit != null ? String(plan.customSessionTurnLimit) : '')
  const [tutorLimit, setTutorLimit] = useState(plan.tutorDailyLimit != null ? String(plan.tutorDailyLimit) : '')
  const [description, setDescription] = useState(plan.descriptionTemplate ?? plan.description ?? '')
  const [googleProductId, setGoogleProductId] = useState(plan.googleProductId ?? '')
  const [appleProductId, setAppleProductId] = useState(plan.appleProductId ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const optionalInt = (value: string) => value.trim() ? Number(value) : null

  async function submit(event: FormEvent) {
    event.preventDefault()
    const numbers = { price: Number(price), durationDays: Number(durationDays) }
    if (!Number.isFinite(numbers.price) || numbers.price < 0) { setError('Giá phải là số không âm.'); return }
    if (!Number.isInteger(numbers.durationDays) || numbers.durationDays < 1) { setError('Thời hạn phải từ 1 ngày trở lên.'); return }
    const limits = [optionalInt(aiPromptLimit), optionalInt(scenarioLimit), optionalInt(turnLimit)]
    if (limits.some(value => value !== null && (!Number.isInteger(value) || value < 1))) {
      setError('Giới hạn phải là số nguyên từ 1 trở lên.')
      return
    }
    const tutorDailyLimit = optionalInt(tutorLimit)
    if (tutorDailyLimit !== null && (!Number.isInteger(tutorDailyLimit) || tutorDailyLimit < 0)) {
      setError('Giới hạn câu hỏi gia sư AI phải là số nguyên không âm.')
      return
    }
    setSaving(true)
    setError('')
    try {
      await subscriptionPlanService.update(plan.id, {
        name: plan.name,
        ...numbers,
        aiPromptLimit: limits[0],
        customScenarioLimit: limits[1] ?? undefined,
        customSessionTurnLimit: limits[2] ?? undefined,
        // An empty field means unlimited, which the API spells -1 (omitted would mean unchanged).
        tutorDailyLimit: tutorDailyLimit ?? -1,
        description: description.trim() || null,
        googleProductId: googleProductId.trim(),
        appleProductId: appleProductId.trim(),
      })
      onSaved()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không lưu được gói cước.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="cc-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget && !saving) onClose() }}>
      <section className="cc-modal cf-modal sb-modal" role="dialog" aria-modal="true" aria-labelledby="sb-plan-title">
        <header className="cf-modal-header">
          <h2 id="sb-plan-title">Sửa gói {planLabel(plan.name)}</h2>
          <button type="button" className="cc-modal-close" aria-label="Đóng" disabled={saving} onClick={onClose}><X size={18} /></button>
        </header>
        <form onSubmit={submit}>
          <div className="cf-modal-body cf-form scroll-area scroll-area--vertical">
            <div className="cf-field">
              <label htmlFor="sb-price">Giá (₫) <span className="cf-required">*</span></label>
              <input id="sb-price" className="cf-input" type="number" min={0} step={1000} value={price} disabled={saving}
                onChange={event => setPrice(event.target.value)} />
            </div>
            <div className="cf-field">
              <label htmlFor="sb-duration">Thời hạn (ngày) <span className="cf-required">*</span></label>
              <input id="sb-duration" className="cf-input" type="number" min={1} value={durationDays} disabled={saving}
                onChange={event => setDurationDays(event.target.value)} />
            </div>
            {plan.name === 'BASIC' && (
              <div className="cf-field cf-span-2">
                <label htmlFor="sb-ai">Lượt AI / ngày</label>
                <input id="sb-ai" className="cf-input" type="number" min={1} value={aiPromptLimit} disabled={saving}
                  placeholder="Mặc định" onChange={event => setAiPromptLimit(event.target.value)} />
              </div>
            )}
            <div className="cf-field">
              <label htmlFor="sb-scenarios">Kịch bản tự tạo</label>
              <input id="sb-scenarios" className="cf-input" type="number" min={1} value={scenarioLimit} disabled={saving}
                placeholder="Mặc định" onChange={event => setScenarioLimit(event.target.value)} />
            </div>
            <div className="cf-field">
              <label htmlFor="sb-turns">Lượt nói / phiên</label>
              <input id="sb-turns" className="cf-input" type="number" min={1} value={turnLimit} disabled={saving}
                placeholder="Mặc định" onChange={event => setTurnLimit(event.target.value)} />
            </div>
            <div className="cf-field cf-span-2">
              <label htmlFor="sb-tutor">Câu hỏi gia sư AI / ngày (học viên)</label>
              <input id="sb-tutor" className="cf-input" type="number" min={0} value={tutorLimit} disabled={saving}
                placeholder="Không giới hạn" onChange={event => setTutorLimit(event.target.value)} />
            </div>
            <div className="cf-field">
              <label htmlFor="sb-google">Google Play Product ID</label>
              <input id="sb-google" className="cf-input" value={googleProductId} maxLength={100} disabled={saving}
                placeholder="Để trống nếu không bán" onChange={event => setGoogleProductId(event.target.value)} />
            </div>
            <div className="cf-field">
              <label htmlFor="sb-apple">App Store Product ID</label>
              <input id="sb-apple" className="cf-input" value={appleProductId} maxLength={100} disabled={saving}
                placeholder="Để trống nếu không bán" onChange={event => setAppleProductId(event.target.value)} />
            </div>
            <div className="cf-field cf-span-2">
              <label htmlFor="sb-description">Mô tả</label>
              <textarea id="sb-description" className="cf-input cf-textarea" value={description} disabled={saving}
                aria-describedby="sb-description-hint" onChange={event => setDescription(event.target.value)} />
              <p id="sb-description-hint" className="sb-hint">
                Viết số giới hạn bằng biến để chữ luôn khớp các ô phía trên: <code>{'{aiPromptLimit:lượt}'}</code>{' '}
                <code>{'{customScenarioLimit:kịch bản}'}</code> <code>{'{customSessionTurnLimit:lượt nói}'}</code>{' '}
                <code>{'{tutorDailyLimit:câu}'}</code>. Phần sau dấu hai chấm là đơn vị; ô giới hạn bỏ trống thì hiện
                «không giới hạn». Mỗi câu kết thúc bằng dấu chấm sẽ thành một gạch đầu dòng.
              </p>
            </div>
            {error && <div className="cc-modal-error cf-span-2" role="alert">{error}</div>}
          </div>
          <footer className="cc-modal-footer">
            <Button type="button" variant="secondary" disabled={saving} onClick={onClose}>Hủy</Button>
            <Button type="submit" variant="primary" loading={saving} loadingText="Đang lưu…">Lưu</Button>
          </footer>
        </form>
      </section>
    </div>
  )
}
