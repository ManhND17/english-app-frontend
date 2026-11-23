import { FormEvent, type ReactNode, useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, CreditCard, Crown, Gem, Gift, Pencil, RefreshCw, Search, Sparkles, Users, X } from 'lucide-react'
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
  StoreSubscriptionState,
  SubscriptionFlag,
  SubscriptionInsights,
  SubscriptionPlan,
  SubscriptionSource,
  SubscriptionState,
  UserProfile,
} from '../types'
import type { DateRange } from '../utils/dateRange'
import { formatDate, formatNumber } from '../utils/format'
import { usePagination } from '../hooks/usePagination'

type Tab = 'subscriptions' | 'plans'

const PAID_PLANS: PlanName[] = ['PREMIUM', 'PRO_MAX']
const STATE_LABELS: Record<SubscriptionState, string> = {
  ACTIVE: 'Đang hiệu lực',
  EXPIRED: 'Hết hạn',
  CANCELLED: 'Đã hủy',
  PENDING_PAYMENT: 'Chờ thanh toán',
}
const SOURCE_LABELS: Record<SubscriptionSource, string> = {
  GOOGLE_PLAY: 'Google Play',
  VNPAY: 'VNPay (cũ)',
  ADMIN: 'Quản trị viên cấp',
}
const FLAG_LABELS: Record<SubscriptionFlag, string> = {
  NO_RENEW: 'Đã tắt tự gia hạn',
  PAYMENT_ISSUE: 'Lỗi thanh toán',
  UNACKNOWLEDGED: 'Chưa xác nhận giao dịch',
  ADMIN_ENDING: 'Gói cấp tay sắp hết',
  INACTIVE: 'Trả phí nhưng không học',
}
/** Store states worth a badge next to ours: the learner still has access but something needs attention. */
const STORE_STATE_BADGES: Partial<Record<StoreSubscriptionState, string>> = {
  IN_GRACE_PERIOD: 'Đang gia hạn lỗi',
  ON_HOLD: 'Tạm giữ',
  PAUSED: 'Tạm dừng',
  REVOKED: 'Đã hoàn tiền',
  REPLACED: 'Đã đổi gói',
}
const PLAN_ICONS: Record<PlanName, JSX.Element> = { BASIC: <Users size={15} />, PREMIUM: <Gem size={15} />, PRO_MAX: <Crown size={15} /> }

/**
 * Paid plans (admin only): Google Play statistics for a period, today's work, who holds which plan, plans granted or
 * ended by hand, and the plans themselves (price, duration, limits, Google Play product).
 */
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
  const listRef = useRef<HTMLElement>(null)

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
    setTab('subscriptions')
    listRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="sm-page sb-page si-page">
      <MessageComponent type="error" message={error} onClose={() => setError('')} />

      <div className="si-toolbar">
        <PeriodPicker period={period} showGranularity={false} />
        <label className="si-sandbox">
          <input type="checkbox" checked={includeSandbox} onChange={event => setIncludeSandbox(event.target.checked)} />
          <span>Gồm giao dịch thử (license tester)</span>
        </label>
      </div>
      {period.selection.error && <p className="si-range-error" role="alert">{period.selection.error}</p>}

      {insights ? <InsightKpis insights={insights} /> : <PanelSkeleton rows={1} tall />}

      <ActionTiles actions={insights?.actions ?? null} active={flag} onSelect={selectFlag} />

      <div className="ov-grid">
        <section className="ov-panel ov-span-7">
          <PanelHead title="Biến động học viên trả phí" note="12 tháng gần nhất" />
          {insights ? <PaidMovementChart months={insights.months} /> : <PanelSkeleton rows={4} tall />}
        </section>
        <section className="ov-panel ov-span-5">
          <PanelHead title="Tỉ lệ còn trả phí" note="Theo tháng mua lần đầu" />
          {insights ? <CohortTable cohorts={insights.cohorts} /> : <PanelSkeleton rows={6} />}
        </section>
        <section className="ov-panel ov-span-12">
          <PanelHead title="So sánh gói" note="Doanh thu và gia hạn theo khoảng đã chọn" />
          {insights ? <PlanComparisonTable plans={insights.plans} /> : <PanelSkeleton rows={2} />}
        </section>
        <section className="ov-panel ov-span-5">
          <PanelHead title="Gói quản trị viên cấp" note="Trong khoảng đã chọn" />
          {insights ? <GrantsCard grants={insights.grants} /> : <PanelSkeleton rows={2} />}
        </section>
        <section className="ov-panel ov-span-7">
          <PanelHead title="Gói Free chạm giới hạn AI" note="Trong khoảng đã chọn" />
          {insights ? <FreeLimitCard limit={insights.freeLimit} /> : <PanelSkeleton rows={3} />}
        </section>
      </div>
      {loading && insights && <span className="si-refreshing" role="status">Đang cập nhật số liệu…</span>}

      <section className="sm-card sm-list-card" ref={listRef}>
        <div className="sm-subnav-bar">
          <div className="sm-subnav-tabs" role="tablist">
            <button type="button" role="tab" aria-selected={tab === 'subscriptions'}
              className={`sm-subnav-tab ${tab === 'subscriptions' ? 'active' : ''}`} onClick={() => setTab('subscriptions')}>
              <span>Lượt đăng ký</span>
            </button>
            <button type="button" role="tab" aria-selected={tab === 'plans'}
              className={`sm-subnav-tab ${tab === 'plans' ? 'active' : ''}`} onClick={() => setTab('plans')}>
              <span>Gói cước</span>
              <span className="sm-subnav-badge">{plans.length}</span>
            </button>
          </div>
        </div>

        {tab === 'subscriptions'
          ? <SubscriptionList plans={plans} flag={flag} onFlagChange={setFlag} range={range} includeSandbox={includeSandbox}
              onChanged={() => setReload(value => value + 1)} />
          : <PlanList plans={plans} onSaved={loadPlans} />}
      </section>
    </div>
  )
}

const lastActiveText = (day?: string | null) => {
  if (!day) return 'Chưa học'
  const days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(`${day}T00:00:00`).getTime()) / 86_400_000)
  return days <= 0 ? 'Hôm nay' : days === 1 ? 'Hôm qua' : `${days} ngày trước`
}

/** Learners' subscriptions, newest first, with filters; grant a plan, end a running one. */
function SubscriptionList({ plans, flag, onFlagChange, range, includeSandbox, onChanged }: {
  plans: SubscriptionPlan[]
  flag: SubscriptionFlag | ''
  onFlagChange: (flag: SubscriptionFlag | '') => void
  range: DateRange | null
  includeSandbox: boolean
  onChanged: () => void
}) {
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
  const [granting, setGranting] = useState(false)
  const [cancelling, setCancelling] = useState<AdminSubscription | null>(null)
  const [lastGranted, setLastGranted] = useState<AdminSubscription | null>(null)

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
  }, [search, plan, state, flag, from, to, includeSandbox, page, size])

  useEffect(() => { void load() }, [load])
  useEffect(() => { setPage(0) }, [flag, from, to, includeSandbox])

  const refresh = () => { void load(); onChanged() }

  return (
    <>
      <MessageComponent type="error" message={error} onClose={() => setError('')} />
      <div className="sm-list-toolbar">
        <form className="sm-toolbar-filters" onSubmit={event => { event.preventDefault(); setSearch(keyword); setPage(0) }}>
          <label className="sb-search">
            <Search size={15} aria-hidden="true" />
            <input value={keyword} placeholder="Tên hoặc email học viên" aria-label="Tìm học viên"
              onChange={event => setKeyword(event.target.value)}
              onBlur={() => { if (keyword !== search) { setSearch(keyword); setPage(0) } }} />
          </label>
          <select className="cm-select" value={plan} aria-label="Lọc theo gói"
            onChange={event => { setPlan(event.target.value as PlanName | ''); setPage(0) }}>
            <option value="">Mọi gói</option>
            {PAID_PLANS.map(name => <option key={name} value={name}>{coursePlanLabel(name)}</option>)}
          </select>
          <select className="cm-select" value={state} aria-label="Lọc theo trạng thái"
            onChange={event => { setState(event.target.value as SubscriptionState | ''); setPage(0) }}>
            <option value="">Mọi trạng thái</option>
            {(Object.keys(STATE_LABELS) as SubscriptionState[]).map(value => (
              <option key={value} value={value}>{STATE_LABELS[value]}</option>
            ))}
          </select>
          <select className="cm-select" value={flag} aria-label="Lọc nhanh"
            onChange={event => onFlagChange(event.target.value as SubscriptionFlag | '')}>
            <option value="">Không lọc nhanh</option>
            {(Object.keys(FLAG_LABELS) as SubscriptionFlag[]).map(value => (
              <option key={value} value={value}>{FLAG_LABELS[value]}</option>
            ))}
          </select>
          <label className="si-check">
            <input type="checkbox" checked={inRange} disabled={!range} onChange={event => setInRange(event.target.checked)} />
            <span>Chỉ gói bắt đầu trong khoảng đã chọn</span>
          </label>
        </form>
        <div className="sm-list-actions">
          <Button variant="outline" size="icon" title="Làm mới" aria-label="Làm mới" disabled={loading} onClick={refresh}>
            <RefreshCw size={15} className={loading ? 'cm-spin' : ''} />
          </Button>
          <Button variant="primary" icon={<Gift size={16} />} onClick={() => setGranting(true)}>Cấp gói</Button>
        </div>
      </div>

      {flag && (
        <div className="si-flag-bar" role="status">
          <span>Đang lọc nhanh: <strong>{FLAG_LABELS[flag]}</strong> · {formatNumber(totalElements)} lượt</span>
          <button type="button" className="ov-link" onClick={() => onFlagChange('')}>Bỏ lọc</button>
        </div>
      )}

      {lastGranted && (
        <div className="sb-grant-banner" role="status">
          <Sparkles size={16} aria-hidden="true" />
          <span>
            Đã cấp gói <strong>{coursePlanLabel(lastGranted.plan)}</strong> cho{' '}
            <strong>{lastGranted.user.fullName}</strong>.
          </span>
          <div className="sb-grant-banner-actions">
            <Button
              variant="primary"
              size="sm"
              onClick={() => navigate(`/enrollment-requests?tab=suggestions&studentId=${lastGranted.user.id}`)}
            >
              Xem khóa học gợi ý
            </Button>
            <button
              type="button"
              className="sm-banner-close"
              aria-label="Đóng gợi ý"
              onClick={() => setLastGranted(null)}
            >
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
              <th>Tự gia hạn</th>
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
                <div className="sm-empty"><CreditCard size={32} /><strong>Không có lượt đăng ký nào</strong>
                  <span>{flag ? 'Không còn việc nào ở mục này.' : 'Học viên mua gói trên Google Play, hoặc quản trị viên cấp gói ở đây.'}</span></div>
              </td></tr>
            ) : items.map(item => (
              <tr key={item.id} className="sm-row">
                <td className="sb-learner">
                  <strong title={item.user.fullName}>{item.user.fullName}</strong>
                  <span title={item.user.email}>{item.user.email}</span>
                </td>
                <td><span className="sb-plan">{PLAN_ICONS[item.plan]}{coursePlanLabel(item.plan)}</span></td>
                <td>
                  <span className="si-badges">
                    <span className={`sb-state sb-state--${item.state.toLowerCase()}`}>{STATE_LABELS[item.state]}</span>
                    {item.storeState && STORE_STATE_BADGES[item.storeState] && (
                      <span className="ov-chip ov-chip--amber">{STORE_STATE_BADGES[item.storeState]}</span>
                    )}
                    {item.sandbox && <span className="ov-chip ov-chip--gray" title="Giao dịch của license tester, không thu tiền">Thử</span>}
                  </span>
                </td>
                <td className="sm-student-date">{formatDate(item.startDate)} – {formatDate(item.endDate)}</td>
                <td>
                  {item.autoRenewing === null || item.autoRenewing === undefined ? <span className="cm-muted">—</span>
                    : item.autoRenewing ? <span className="ov-chip ov-chip--green">Bật</span>
                    : <span className="ov-chip ov-chip--red">Tắt</span>}
                </td>
                <td className="sm-student-date">{lastActiveText(item.lastActiveOn)}</td>
                <td>{SOURCE_LABELS[item.source]}</td>
                <td className="sb-actions">
                  {item.state === 'ACTIVE' && item.source !== 'GOOGLE_PLAY' && (
                    <Button variant="ghost" size="sm" onClick={() => setCancelling(item)}>Kết thúc</Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </ScrollArea>

      {totalElements > 0 && (
        <Pagination page={page} totalPages={totalPages} totalElements={totalElements} itemName="lượt đăng ký" loading={loading}
          size={size} onPageChange={setPage} onSizeChange={setSize} />
      )}

      {granting && (
        <GrantModal plans={plans} onClose={() => setGranting(false)}
          onGranted={granted => {
            setGranting(false)
            setLastGranted(granted)
            toast.success(`Đã cấp gói ${coursePlanLabel(granted.plan)} cho ${granted.user.fullName} đến ${formatDate(granted.endDate)}.`)
            refresh()
          }} />
      )}
      {cancelling && (
        <CancelModal subscription={cancelling} onClose={() => setCancelling(null)}
          onCancelled={() => {
            setCancelling(null)
            toast.success('Đã kết thúc gói.')
            refresh()
          }} />
      )}
    </>
  )
}

/** Grants a paid plan to a student found by name or email. */
function GrantModal({ plans, onClose, onGranted }: {
  plans: SubscriptionPlan[]
  onClose: () => void
  onGranted: (subscription: AdminSubscription) => void
}) {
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
      setError('Thời hạn phải là số ngày từ 1 đến 3650.')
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
                  <input id="sb-learner" className="cf-input" value={query} autoFocus placeholder="Nhập tên hoặc email (ít nhất 2 ký tự)"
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
                {PAID_PLANS.map(name => <option key={name} value={name}>{coursePlanLabel(name)}</option>)}
              </select>
            </div>
            <div className="cf-field">
              <label htmlFor="sb-days">Thời hạn (ngày)</label>
              <input id="sb-days" className="cf-input" type="number" min={1} max={3650} value={days} disabled={saving}
                placeholder={planDays ? `Mặc định ${planDays} ngày` : 'Theo gói'} onChange={event => setDays(event.target.value)} />
            </div>
            <p className="cf-hint cf-span-2">Nếu học viên đang dùng gói này, thời hạn mới được cộng nối tiếp sau ngày hết hạn hiện tại. Học viên nhận thông báo.</p>
            {error && <div className="cc-modal-error cf-span-2" role="alert">{error}</div>}
          </div>
          <footer className="cc-modal-footer">
            <Button type="button" variant="secondary" disabled={saving} onClick={onClose}>Hủy</Button>
            <Button type="submit" variant="primary" loading={saving} loadingText="Đang cấp…" icon={<Gift size={16} />}>Cấp gói</Button>
          </footer>
        </form>
      </section>
    </div>
  )
}

/** Confirms ending a running plan now. */
function CancelModal({ subscription, onClose, onCancelled }: {
  subscription: AdminSubscription
  onClose: () => void
  onCancelled: () => void
}) {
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
          <p>Gói <strong>{coursePlanLabel(subscription.plan)}</strong> của <strong>{subscription.user.fullName}</strong> (hiệu lực đến {formatDate(subscription.endDate)}) sẽ kết thúc ngay. Học viên quay về gói Basic, có thể rời các khóa học yêu cầu gói này, và nhận thông báo.</p>
          {error && <div className="cc-modal-error" role="alert">{error}</div>}
        </div>
        <footer className="cc-modal-footer">
          <Button type="button" variant="secondary" disabled={saving} onClick={onClose}>Giữ gói</Button>
          <Button type="button" variant="danger" loading={saving} loadingText="Đang xử lý…" onClick={confirm}>Kết thúc gói</Button>
        </footer>
      </section>
    </div>
  )
}

/** The plans, cheapest first, each editable. */
function PlanList({ plans, onSaved }: { plans: SubscriptionPlan[]; onSaved: () => void }) {
  const [editing, setEditing] = useState<SubscriptionPlan | null>(null)

  return (
    <>
      <div className="sb-plans">
        {plans.map(plan => (
          <article key={plan.id} className="sb-plan-card">
            <header>
              <span className="sb-plan">{PLAN_ICONS[plan.name]}{coursePlanLabel(plan.name)}</span>
              <Button variant="ghost" size="icon" title="Sửa gói" aria-label={`Sửa gói ${coursePlanLabel(plan.name)}`}
                onClick={() => setEditing(plan)}><Pencil size={15} /></Button>
            </header>
            <strong className="sb-price">{formatPlanPrice(plan)}</strong>
            <dl className="sb-limits">
              <div><dt>Lượt AI / ngày</dt><dd>{plan.name === 'BASIC' ? (plan.aiPromptLimit ?? 'Mặc định') : '∞'}</dd></div>
              <div><dt>Kịch bản tự tạo</dt><dd>{plan.customScenarioLimit ?? 'Mặc định'}</dd></div>
              <div><dt>Lượt nói / phiên</dt><dd>{plan.customSessionTurnLimit ?? 'Mặc định'}</dd></div>
            </dl>
            {plan.description && (
              <ul className="sb-features">
                {descriptionPoints(plan.description).map(point => (
                  <li key={point}><Check size={14} aria-hidden="true" /><span>{highlight(point)}</span></li>
                ))}
              </ul>
            )}
            <footer className="sb-store">
              <span>Google Play</span>
              {plan.googleProductId ? <code>{plan.googleProductId}</code> : <em>Không bán</em>}
            </footer>
          </article>
        ))}
      </div>
      {editing && (
        <PlanEditModal plan={editing} onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); toast.success('Đã lưu gói cước.'); onSaved() }} />
      )}
    </>
  )
}

/** The description as separate points: one per sentence. */
function descriptionPoints(description: string): string[] {
  return description.split(/(?<=[.!?])\s+/).map(point => point.trim().replace(/[.]$/, '')).filter(Boolean)
}

/** Numbers and "không giới hạn" stand out in a point. */
function highlight(point: string): ReactNode[] {
  return point.split(/(\d+(?:[.,]\d+)?(?:\s?(?:lượt|ngày|kịch bản|lần))?|không giới hạn|miễn phí)/gi)
    .map((part, index) => index % 2 === 1 ? <strong key={index}>{part}</strong> : part)
}

/** Edits a plan's price, duration, limits, description and Google Play product; the tier stays. */
function PlanEditModal({ plan, onClose, onSaved }: { plan: SubscriptionPlan; onClose: () => void; onSaved: () => void }) {
  const [price, setPrice] = useState(String(plan.price ?? 0))
  const [durationDays, setDurationDays] = useState(String(plan.durationDays))
  const [aiPromptLimit, setAiPromptLimit] = useState(plan.aiPromptLimit != null ? String(plan.aiPromptLimit) : '')
  const [scenarioLimit, setScenarioLimit] = useState(plan.customScenarioLimit != null ? String(plan.customScenarioLimit) : '')
  const [turnLimit, setTurnLimit] = useState(plan.customSessionTurnLimit != null ? String(plan.customSessionTurnLimit) : '')
  const [description, setDescription] = useState(plan.description ?? '')
  const [googleProductId, setGoogleProductId] = useState(plan.googleProductId ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const optionalInt = (value: string) => value.trim() ? Number(value) : null

  async function submit(event: FormEvent) {
    event.preventDefault()
    const numbers = { price: Number(price), durationDays: Number(durationDays) }
    if (!Number.isFinite(numbers.price) || numbers.price < 0) { setError('Giá phải là số không âm.'); return }
    if (!Number.isInteger(numbers.durationDays) || numbers.durationDays < 1) { setError('Thời hạn phải là số ngày từ 1 trở lên.'); return }
    const limits = [optionalInt(aiPromptLimit), optionalInt(scenarioLimit), optionalInt(turnLimit)]
    if (limits.some(value => value !== null && (!Number.isInteger(value) || value < 1))) {
      setError('Các giới hạn phải là số nguyên từ 1 trở lên, hoặc để trống.')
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
        description: description.trim() || null,
        googleProductId: googleProductId.trim(),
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
          <h2 id="sb-plan-title">Sửa gói {coursePlanLabel(plan.name)}</h2>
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
                <label htmlFor="sb-ai">Lượt AI mỗi ngày</label>
                <input id="sb-ai" className="cf-input" type="number" min={1} value={aiPromptLimit} disabled={saving}
                  placeholder="Để trống: mặc định" onChange={event => setAiPromptLimit(event.target.value)} />
                <span className="cf-hint">Gói trả phí không giới hạn lượt AI.</span>
              </div>
            )}
            <div className="cf-field">
              <label htmlFor="sb-scenarios">Kịch bản nói tự tạo</label>
              <input id="sb-scenarios" className="cf-input" type="number" min={1} value={scenarioLimit} disabled={saving}
                placeholder="Mặc định" onChange={event => setScenarioLimit(event.target.value)} />
            </div>
            <div className="cf-field">
              <label htmlFor="sb-turns">Lượt nói mỗi phiên tự tạo</label>
              <input id="sb-turns" className="cf-input" type="number" min={1} value={turnLimit} disabled={saving}
                placeholder="Mặc định" onChange={event => setTurnLimit(event.target.value)} />
            </div>
            <div className="cf-field cf-span-2">
              <label htmlFor="sb-google">Mã sản phẩm Google Play</label>
              <input id="sb-google" className="cf-input" value={googleProductId} maxLength={100} disabled={saving}
                placeholder="Để trống nếu không bán trên Google Play" onChange={event => setGoogleProductId(event.target.value)} />
              <span className="cf-hint">Phải trùng với product id đã tạo trên Play Console.</span>
            </div>
            <div className="cf-field cf-span-2">
              <label htmlFor="sb-description">Mô tả</label>
              <textarea id="sb-description" className="cf-input cf-textarea" value={description} disabled={saving}
                onChange={event => setDescription(event.target.value)} />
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
