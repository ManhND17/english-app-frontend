import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react'
import { money } from '../dashboard/PeriodWidgets'
import type { SubscriptionInsights } from '../../types'
import { changePercent, formatDay } from '../../utils/dateRange'
import { formatNumber } from '../../utils/format'

interface InsightKpisProps {
  insights: SubscriptionInsights
  compact?: boolean
}

interface KpiItem {
  key: string
  label: string
  value: string
  current: number
  previous?: number
  previousTooltip?: string
  meta?: string
}

const percent = (value: number | null) => (value === null ? '—' : `${value}%`)

function KpiDelta({ current, previous, tooltip }: { current: number; previous?: number; tooltip?: string }) {
  if (previous === undefined) return null
  const change = changePercent(current, previous)
  const direction = change === null ? 'up' : change === 0 ? 'flat' : change > 0 ? 'up' : 'down'
  const tone = direction === 'flat' ? 'flat' : direction === 'up' ? 'good' : 'bad'
  return (
    <span className={`si-delta si-delta--${tone}`} title={tooltip}>
      {direction === 'up' ? <ArrowUpRight size={13} /> : direction === 'down' ? <ArrowDownRight size={13} /> : <Minus size={13} />}
      <span>{change === null ? 'Mới' : `${change > 0 ? '+' : ''}${change}%`}</span>
    </span>
  )
}

export default function InsightKpis({ insights, compact = false }: InsightKpisProps) {
  const { current, previous, now, storeFeePercent } = insights
  const previousRange = `So với kỳ trước (${formatDay(insights.previousFrom)} – ${formatDay(insights.previousTo)})`
  const joined = current.newLearners + current.returningLearners

  const items: KpiItem[] = [
    {
      key: 'net',
      label: 'Doanh thu thực',
      value: money(current.netRevenue),
      current: current.netRevenue,
      previous: previous.netRevenue,
      previousTooltip: previousRange,
      meta: compact ? undefined : `Gộp ${money(current.grossRevenue)} · Phí ${storeFeePercent}%`,
    },
    {
      key: 'active',
      label: 'Đang trả phí',
      value: formatNumber(current.activeAtEnd),
      current: current.activeAtEnd,
      previous: previous.activeAtEnd,
      previousTooltip: previousRange,
      meta: compact ? undefined : `+${formatNumber(joined)} mới · −${formatNumber(current.lostLearners)} rời`,
    },
    {
      key: 'mrr',
      label: 'Định kỳ / tháng',
      value: money(now.monthlyRecurring),
      current: now.monthlyRecurring,
      meta: compact ? undefined : `${formatNumber(now.activeSubscriptions)} gói · ${percent(now.autoRenewRate)} tự gia hạn`,
    },
    {
      key: 'renewal',
      label: 'Tỉ lệ gia hạn',
      value: percent(current.renewalRate),
      current: current.renewalRate ?? 0,
      previous: current.renewalRate === null || previous.renewalRate === null ? undefined : previous.renewalRate,
      previousTooltip: `Kỳ trước: ${percent(previous.renewalRate)}`,
      meta: compact ? undefined : `${formatNumber(current.renewals)} gia hạn · ${formatNumber(current.lostLearners)} hủy`,
    },
  ]

  if (!compact) {
    items.push({
      key: 'conversion',
      label: 'Chuyển đổi trả phí',
      value: percent(current.conversionRate),
      current: current.conversionRate ?? 0,
      previous: current.conversionRate === null || previous.conversionRate === null ? undefined : previous.conversionRate,
      previousTooltip: `Kỳ trước: ${percent(previous.conversionRate)}`,
      meta: `${formatNumber(current.signupsConverted)}/${formatNumber(current.signups)} học viên mới`,
    })
  }

  return (
    <div className={`si-kpis${compact ? ' si-kpis--compact' : ''}`}>
      {items.map(item => (
        <div key={item.key} className="si-kpi">
          <div className="si-kpi-head">
            <span className="si-kpi-label">{item.label}</span>
            <KpiDelta current={item.current} previous={item.previous} tooltip={item.previousTooltip} />
          </div>
          <strong className="si-kpi-value">{item.value}</strong>
          {item.meta && <span className="si-kpi-meta">{item.meta}</span>}
        </div>
      ))}
    </div>
  )
}
