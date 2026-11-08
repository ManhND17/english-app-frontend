import { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, CalendarRange } from 'lucide-react'
import ColumnChart, { type ColumnDatum } from '../charts/ColumnChart'
import { loadAdminPeriodData, PERIOD_FETCH_LIMIT, type AdminPeriodData } from '../../services/adminPeriodData'
import type { AdminSubscription, UserProfile } from '../../types'
import { formatNumber } from '../../utils/format'
import { GRANULARITY_LABEL, bucketize, dayOf, formatRange, inRange, previousRange, type DateRange } from '../../utils/dateRange'
import PeriodPicker, { usePeriod } from './PeriodPicker'
import {
  Breakdown, PeriodKpi, countBy, isPaid, money, revenueOf, subscriptionDay, sumBy,
} from './PeriodWidgets'

type Metric = 'revenue' | 'subscriptions' | 'signups'
const METRICS: Array<{ key: Metric; label: string; unit: string }> = [
  { key: 'revenue', label: 'Doanh thu ước tính', unit: 'đ' },
  { key: 'subscriptions', label: 'Lượt đăng ký gói', unit: 'lượt' },
  { key: 'signups', label: 'Người dùng mới', unit: 'tài khoản' },
]

const userDay = (u: UserProfile) => dayOf(u.createdAt)

interface Slice { subs: AdminSubscription[]; users: UserProfile[] }
const sliceOf = (data: AdminPeriodData, range: DateRange): Slice => ({
  subs: data.subscriptions.filter(s => inRange(subscriptionDay(s), range)),
  users: data.users.filter(u => inRange(userDay(u), range)),
})

/**
 * Số liệu theo khoảng thời gian admin chọn, tính từ dữ liệu thật BE đang có (danh sách lượt đăng ký gói và người dùng),
 * lọc trên giao diện. Mọi con số chỉ tính trong khoảng đã chọn và được so với khoảng liền trước cùng độ dài.
 * Quy tắc tính: xem PeriodWidgets.
 */
export default function PeriodStatsPanel() {
  const period = usePeriod('30d')
  const { range, granularity } = period.selection
  const [metric, setMetric] = useState<Metric>('revenue')
  const [data, setData] = useState<AdminPeriodData | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    loadAdminPeriodData().then(setData).catch(err => setError(err instanceof Error ? err.message : 'Không tải được số liệu.'))
  }, [])

  const view = useMemo(() => {
    if (!data || !range) return null
    const previous = previousRange(range)
    const current = sliceOf(data, range)
    const subBuckets = bucketize(range, granularity, current.subs, subscriptionDay)
    const userBuckets = bucketize(range, granularity, current.users, userDay)
    const buckets = subBuckets.map((bucket, index) => ({
      key: bucket.key, label: bucket.label, from: bucket.from, to: bucket.to,
      revenue: sumBy(bucket.items, revenueOf), subscriptions: bucket.items.length, signups: userBuckets[index].items.length,
    }))
    return { previous, current, prev: sliceOf(data, previous), buckets }
  }, [data, range, granularity])

  const chartData = useMemo<ColumnDatum[]>(() => (view?.buckets ?? []).map(bucket => ({
    key: bucket.key,
    label: bucket.label,
    value: bucket[metric],
    details: [
      formatRange({ from: bucket.from, to: bucket.to }),
      `Doanh thu ước tính: ${money(bucket.revenue)}`,
      `Lượt đăng ký gói: ${formatNumber(bucket.subscriptions)}`,
      `Người dùng mới: ${formatNumber(bucket.signups)}`,
    ],
  })), [view, metric])

  const metricInfo = METRICS.find(m => m.key === metric)!

  const kpi = (label: string, f: (slice: Slice) => number, hint: string, isMoney = false, lowerIsBetter = false) => {
    if (!view) return null
    const value = f(view.current)
    const prev = f(view.prev)
    const fmt = (n: number) => (isMoney ? money(n) : formatNumber(n))
    return <PeriodKpi label={label} value={fmt(value)} current={value} previous={prev} previousText={fmt(prev)} hint={hint} lowerIsBetter={lowerIsBetter} />
  }

  const subs = view?.current.subs ?? []
  const revenue = sumBy(subs, revenueOf)

  return (
    <section className="ov-panel ov-span-12 ps-panel">
      <div className="ps-head">
        <div>
          <h2><CalendarRange size={18} /> Thống kê theo thời gian</h2>
          {range && view && (
            <p className="ps-range-text">
              <b>{formatRange(range)}</b> · {period.selection.days} ngày · so với {formatRange(view.previous)}
            </p>
          )}
        </div>
      </div>

      <PeriodPicker period={period} />

      {error && <p className="ps-error" role="alert">{error}</p>}
      {!data && !error && <p className="cm-muted">Đang tải số liệu…</p>}
      {data && (data.subscriptionsTruncated || data.usersTruncated) && (
        <p className="ov-notice"><AlertTriangle size={15} /> Đang tính trên {formatNumber(PERIOD_FETCH_LIMIT)} bản ghi mới nhất; khoảng quá xa có thể thiếu số liệu.</p>
      )}

      {view && (
        <>
          <div className="ps-kpis">
            {kpi('Doanh thu ước tính', s => sumBy(s.subs, revenueOf), `${formatNumber(countBy(subs, isPaid))} lượt có trả tiền`, true)}
            {kpi('Lượt đăng ký gói', s => s.subs.length, 'Theo ngày bắt đầu gói')}
            {kpi('Người dùng mới', s => s.users.length, 'Tài khoản tạo trong khoảng')}
            {kpi('Học viên mới', s => countBy(s.users, u => u.role === 'STUDENT'), 'Tài khoản học viên tạo trong khoảng')}
            {kpi('Chờ thanh toán', s => countBy(s.subs, x => x.state === 'PENDING_PAYMENT'), 'Chưa trả tiền, chưa tính doanh thu', false, true)}
          </div>

          <div className="ps-body">
            <div className="ps-chart">
              <div className="ps-metric-tabs" role="tablist" aria-label="Chỉ số của biểu đồ">
                {METRICS.map(m => (
                  <button key={m.key} type="button" role="tab" aria-selected={metric === m.key}
                    className={`ps-metric${metric === m.key ? ' is-active' : ''}`} onClick={() => setMetric(m.key)}>{m.label}</button>
                ))}
              </div>
              <ColumnChart data={chartData} title={`${metricInfo.label} theo ${GRANULARITY_LABEL[granularity].toLowerCase()}`}
                valueLabel={metricInfo.unit} tone={metric === 'revenue' ? 'brand' : metric === 'subscriptions' ? 'violet' : 'blue'}
                height={240} labelEvery={Math.max(1, Math.ceil(chartData.length / 10))} />
            </div>

            <div className="ps-breakdowns">
              <Breakdown title="Doanh thu theo gói" total={revenue} rows={(['PRO_MAX', 'PREMIUM'] as const).map(plan => ({
                key: plan, label: plan === 'PRO_MAX' ? 'Pro Max' : 'Premium',
                value: sumBy(subs.filter(s => s.plan === plan), revenueOf), sub: `${formatNumber(countBy(subs, s => s.plan === plan))} lượt`,
              }))} />
            </div>
          </div>
        </>
      )}
    </section>
  )
}
