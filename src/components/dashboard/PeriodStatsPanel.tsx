import { useEffect, useMemo, useState } from 'react'
import { CalendarRange } from 'lucide-react'
import ColumnChart, { type ColumnDatum } from '../charts/ColumnChart'
import { adminDashboardService } from '../../services/adminDashboardService'
import type { AdminDashboardStats, AdminDashboardTotals } from '../../types'
import { formatNumber } from '../../utils/format'
import { GRANULARITY_LABEL, bucketLabel, daysBetween, formatRange } from '../../utils/dateRange'
import PeriodPicker, { usePeriod } from './PeriodPicker'
import { Breakdown, PLAN_LABEL, PeriodKpi, money } from './PeriodWidgets'

type Metric = 'grossRevenue' | 'orders' | 'activeLearners' | 'signups'
const METRICS: Array<{ key: Metric; label: string; unit: string; tone: 'brand' | 'violet' | 'emerald' | 'blue' }> = [
  { key: 'grossRevenue', label: 'Doanh thu gộp', unit: 'đ', tone: 'brand' },
  { key: 'orders', label: 'Đơn qua cửa hàng', unit: 'đơn', tone: 'violet' },
  { key: 'activeLearners', label: 'Học viên có học', unit: 'học viên', tone: 'emerald' },
  { key: 'signups', label: 'Người dùng mới', unit: 'tài khoản', tone: 'blue' },
]

export default function PeriodStatsPanel() {
  const period = usePeriod('30d')
  const { granularity } = period.selection
  const from = period.selection.range?.from
  const to = period.selection.range?.to
  const [metric, setMetric] = useState<Metric>('grossRevenue')
  const [stats, setStats] = useState<AdminDashboardStats | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!from || !to) return
    let cancelled = false
    setLoading(true)
    setError('')
    adminDashboardService.stats({ from, to, granularity })
      .then(result => { if (!cancelled) setStats(result) })
      .catch(err => { if (!cancelled) setError(err instanceof Error ? err.message : 'Không tải được số liệu.') })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [from, to, granularity])

  const chartData = useMemo<ColumnDatum[]>(() => (stats?.buckets ?? []).map(bucket => ({
    key: bucket.from,
    label: bucketLabel(bucket.from, stats?.granularity ?? 'DAY'),
    value: bucket[metric],
    details: [
      formatRange({ from: bucket.from, to: bucket.to }),
      `Doanh thu gộp: ${money(bucket.grossRevenue)}${bucket.refunded > 0 ? ` · hoàn ${money(bucket.refunded)}` : ''}`,
      `Đơn qua cửa hàng: ${formatNumber(bucket.orders)}`,
      `Học viên có học: ${formatNumber(bucket.activeLearners)}`,
      `Người dùng mới: ${formatNumber(bucket.signups)} (${formatNumber(bucket.newStudents)} học viên)`,
    ],
  })), [stats, metric])

  const metricInfo = METRICS.find(m => m.key === metric)!

  const kpi = (label: string, pick: (totals: AdminDashboardTotals) => number, hint: string, isMoney = false) => {
    if (!stats) return null
    const value = pick(stats.current)
    const previous = pick(stats.previous)
    const format = (n: number) => (isMoney ? money(n) : formatNumber(n))
    return <PeriodKpi label={label} value={format(value)} current={value} previous={previous} previousText={format(previous)} hint={hint} />
  }

  const current = stats?.current
  const planRevenue = stats?.revenueByPlan ?? []
  const planTotal = planRevenue.reduce((sum, row) => sum + row.grossRevenue, 0)

  return (
    <section className="ov-panel ov-span-12 ps-panel" aria-busy={loading}>
      <div className="ps-head">
        <div>
          <h2><CalendarRange size={18} /> Thống kê theo thời gian</h2>
          {stats && (
            <p className="ps-range-text">
              <b>{formatRange({ from: stats.from, to: stats.to })}</b> · {daysBetween(stats.from, stats.to)} ngày · so với {formatRange({ from: stats.previousFrom, to: stats.previousTo })}
              {loading && ' · Đang cập nhật…'}
            </p>
          )}
        </div>
      </div>

      <PeriodPicker period={period} />

      {error && <p className="ps-error" role="alert">{error}</p>}
      {!stats && !error && <p className="cm-muted">Đang tải số liệu…</p>}

      {stats && current && (
        <>
          <div className="ps-kpis">
            {kpi('Doanh thu ròng', t => t.netRevenue,
              `Gộp ${money(current.grossRevenue)} · hoàn ${money(current.refunded)} · sau phí store ${stats.storeFeePercent}%`, true)}
            {kpi('Đơn qua cửa hàng', t => t.orders, `${formatNumber(current.refunds)} lượt hoàn tiền`)}
            {kpi('Học viên có học', t => t.activeLearners, 'Học ít nhất một buổi trong khoảng')}
            {kpi('Người dùng mới', t => t.signups, 'Tài khoản tạo trong khoảng')}
            {kpi('Học viên mới', t => t.newStudents, 'Tài khoản học viên tạo trong khoảng')}
          </div>

          <div className="ps-body">
            <div className="ps-chart">
              <div className="ps-metric-tabs" role="tablist" aria-label="Chỉ số của biểu đồ">
                {METRICS.map(m => (
                  <button key={m.key} type="button" role="tab" aria-selected={metric === m.key}
                    className={`ps-metric${metric === m.key ? ' is-active' : ''}`} onClick={() => setMetric(m.key)}>{m.label}</button>
                ))}
              </div>
              <ColumnChart data={chartData} title={`${metricInfo.label} theo ${GRANULARITY_LABEL[stats.granularity].toLowerCase()}`}
                valueLabel={metricInfo.unit} tone={metricInfo.tone}
                height={240} labelEvery={Math.max(1, Math.ceil(chartData.length / 10))} />
            </div>

            <div className="ps-breakdowns">
              <Breakdown title="Doanh thu gộp theo gói" total={planTotal} rows={(['PRO_MAX', 'PREMIUM'] as const).map(plan => {
                const row = planRevenue.find(item => item.plan === plan)
                return { key: plan, label: PLAN_LABEL[plan] ?? plan, value: row?.grossRevenue ?? 0, sub: `${formatNumber(row?.orders ?? 0)} đơn` }
              })} />
            </div>
          </div>
        </>
      )}
    </section>
  )
}
