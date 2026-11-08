import { useMemo, useState } from 'react'
import ColumnChart, { type ColumnDatum } from '../charts/ColumnChart'
import DonutChart, { type DonutSegment } from '../charts/DonutChart'
import type { AdminSubscription, SubscriptionSource, SubscriptionState } from '../../types'
import { formatNumber } from '../../utils/format'
import {
  GRANULARITY_LABEL, autoGranularity, bucketize, dayOf, formatRange, inRange, previousRange, todayKey,
  type DateRange, type Granularity,
} from '../../utils/dateRange'
import {
  Breakdown, PeriodKpi, SOURCE_LABEL, STATE_LABEL, countBy, isPaid, money, revenueOf, subscriptionDay, sumBy,
} from './PeriodWidgets'

type Metric = 'count' | 'revenue'

/** KPI và biểu đồ của các lượt đăng ký đã lọc. `range` null = tất cả thời gian. */
export default function SubscriptionPeriodStats({ all, range, granularity }: {
  all: AdminSubscription[]; range: DateRange | null; granularity: Granularity
}) {
  const [metric, setMetric] = useState<Metric>('count')

  // Khoảng của biểu đồ: khoảng đã chọn, hoặc từ lượt đầu tiên đến hôm nay khi xem tất cả.
  const chartRange = useMemo<DateRange | null>(() => {
    if (range) return range
    if (all.length === 0) return null
    const first = all.map(subscriptionDay).reduce((a, b) => (a < b ? a : b))
    return { from: first, to: todayKey() }
  }, [all, range])
  const chartGranularity = range ? granularity : autoGranularity(chartRange ? Math.round((new Date(chartRange.to).getTime() - new Date(chartRange.from).getTime()) / 86_400_000) + 1 : 1)

  const current = useMemo(() => (range ? all.filter(s => inRange(subscriptionDay(s), range)) : all), [all, range])
  const previous = useMemo(() => {
    if (!range) return null
    const prev = previousRange(range)
    return { range: prev, items: all.filter(s => inRange(subscriptionDay(s), prev)) }
  }, [all, range])

  const chartData = useMemo<ColumnDatum[]>(() => {
    if (!chartRange) return []
    return bucketize(chartRange, chartGranularity, current, subscriptionDay).map(bucket => ({
      key: bucket.key,
      label: bucket.label,
      value: metric === 'count' ? bucket.items.length : sumBy(bucket.items, revenueOf),
      details: [
        formatRange({ from: bucket.from, to: bucket.to }),
        `Lượt đăng ký: ${formatNumber(bucket.items.length)}`,
        `Doanh thu ước tính: ${money(sumBy(bucket.items, revenueOf))}`,
      ],
    }))
  }, [chartRange, chartGranularity, current, metric])

  const count = countBy
  const revenue = sumBy(current, revenueOf)
  const prevItems = previous?.items
  const prevText = (value: number, isMoney = false) => (isMoney ? money(value) : formatNumber(value))

  const planSegments: DonutSegment[] = [
    { key: 'PRO_MAX', label: 'Pro Max', value: count(current, s => s.plan === 'PRO_MAX'), tone: 'brand' },
    { key: 'PREMIUM', label: 'Premium', value: count(current, s => s.plan === 'PREMIUM'), tone: 'amber' },
  ]
  const sourceSegments: DonutSegment[] = (['VNPAY', 'GOOGLE_PLAY'] as SubscriptionSource[]).map((source, index) => ({
    key: source, label: SOURCE_LABEL[source], value: count(current, s => s.source === source), tone: (['blue', 'emerald'] as const)[index],
  }))

  const kpi = (label: string, f: (items: AdminSubscription[]) => number, hint: string, isMoney = false, lowerIsBetter = false) => {
    const value = f(current)
    const prev = prevItems ? f(prevItems) : undefined
    return <PeriodKpi label={label} value={prevText(value, isMoney)} current={value} previous={prev}
      previousText={prev === undefined ? undefined : prevText(prev, isMoney)} hint={hint} lowerIsBetter={lowerIsBetter} />
  }

  return (
    <div className="ps-sub-stats">
      <p className="ps-range-text">
        {range
          ? <>Gói bắt đầu trong <b>{formatRange(range)}</b>{previous && <> · so với {formatRange(previous.range)}</>}</>
          : <>Tất cả lượt đăng ký đã tải ({formatNumber(all.length)})</>}
      </p>

      <div className="ps-kpis">
        {kpi('Lượt đăng ký', items => items.length, 'Theo ngày bắt đầu gói')}
        {kpi('Doanh thu ước tính', items => sumBy(items, revenueOf), `${formatNumber(count(current, isPaid))} lượt có trả tiền`, true)}
        {kpi('Pro Max', items => count(items, s => s.plan === 'PRO_MAX'), 'Lượt đăng ký gói Pro Max')}
        {kpi('Premium', items => count(items, s => s.plan === 'PREMIUM'), 'Lượt đăng ký gói Premium')}
        {kpi('Chờ thanh toán', items => count(items, s => s.state === 'PENDING_PAYMENT'), 'Chưa trả tiền, chưa tính doanh thu', false, true)}
      </div>

      <div className="ps-body">
        <div className="ps-chart">
          <div className="ps-metric-tabs" role="tablist" aria-label="Chỉ số của biểu đồ">
            {([['count', 'Lượt đăng ký'], ['revenue', 'Doanh thu ước tính']] as Array<[Metric, string]>).map(([key, label]) => (
              <button key={key} type="button" role="tab" aria-selected={metric === key}
                className={`ps-metric${metric === key ? ' is-active' : ''}`} onClick={() => setMetric(key)}>{label}</button>
            ))}
          </div>
          {chartData.length === 0 ? <p className="cm-muted">Chưa có lượt đăng ký nào.</p> : (
            <ColumnChart data={chartData} title={`${metric === 'count' ? 'Lượt đăng ký' : 'Doanh thu ước tính'} theo ${GRANULARITY_LABEL[chartGranularity].toLowerCase()}`}
              valueLabel={metric === 'count' ? 'lượt' : 'đ'} tone={metric === 'count' ? 'violet' : 'brand'} height={220}
              labelEvery={Math.max(1, Math.ceil(chartData.length / 10))} />
          )}
        </div>
        <div className="ps-breakdowns">
          <Breakdown title="Theo trạng thái" total={current.length} format={formatNumber}
            rows={(Object.keys(STATE_LABEL) as SubscriptionState[]).map(state => ({
              key: state, label: STATE_LABEL[state], value: count(current, s => s.state === state), sub: 'lượt',
            }))} />
          <p className="ov-footnote">Doanh thu ước tính: {money(revenue)}</p>
        </div>
      </div>

      <div className="ps-donuts">
        <div><h3>Theo gói</h3><DonutChart segments={planSegments} title="Lượt đăng ký theo gói" centerLabel="lượt" /></div>
        <div><h3>Theo nguồn</h3><DonutChart segments={sourceSegments} title="Lượt đăng ký theo nguồn" centerLabel="lượt" /></div>
      </div>
    </div>
  )
}
