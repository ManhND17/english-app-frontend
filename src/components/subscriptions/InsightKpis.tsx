import { PeriodKpi, money } from '../dashboard/PeriodWidgets'
import type { SubscriptionInsights } from '../../types'
import { formatDay } from '../../utils/dateRange'
import { formatNumber } from '../../utils/format'

interface Props {
  insights: SubscriptionInsights
}

const percent = (value: number | null) => (value === null ? '—' : `${value}%`)

/** The period's headline figures, each compared with the same number of days just before. */
export default function InsightKpis({ insights }: Props) {
  const { current, previous, now, storeFeePercent } = insights
  const previousText = `${formatDay(insights.previousFrom)} – ${formatDay(insights.previousTo)}`
  const joined = current.newLearners + current.returningLearners

  return (
    <div className="ps-kpis si-kpis">
      <PeriodKpi label="Doanh thu thực nhận" value={money(current.netRevenue)} current={current.netRevenue}
        previous={previous.netRevenue} previousText={previousText}
        hint={`Gộp ${money(current.grossRevenue)} · hoàn ${money(current.refunded)} · phí Google ${storeFeePercent}%`} />
      <PeriodKpi label="Học viên trả phí" value={formatNumber(current.activeAtEnd)} current={current.activeAtEnd}
        previous={previous.activeAtEnd} previousText={previousText}
        hint={`+${formatNumber(joined)} mới/quay lại · −${formatNumber(current.lostLearners)} rời đi`} />
      <PeriodKpi label="Tỉ lệ gia hạn" value={percent(current.renewalRate)} current={current.renewalRate ?? 0}
        previous={current.renewalRate === null || previous.renewalRate === null ? undefined : previous.renewalRate}
        previousText={percent(previous.renewalRate)}
        hint={`${formatNumber(current.renewals)} lượt gia hạn · ${formatNumber(current.lostLearners)} không gia hạn`} />
      <PeriodKpi label="Chuyển đổi Free → trả phí" value={percent(current.conversionRate)} current={current.conversionRate ?? 0}
        previous={current.conversionRate === null || previous.conversionRate === null ? undefined : previous.conversionRate}
        previousText={percent(previous.conversionRate)}
        hint={`${formatNumber(current.signupsConverted)}/${formatNumber(current.signups)} học viên mới đã mua gói`} />
      <PeriodKpi label="Doanh thu định kỳ / tháng" value={money(now.monthlyRecurring)} current={now.monthlyRecurring}
        hint={`${formatNumber(now.activeSubscriptions)} gói đang chạy · ${percent(now.autoRenewRate)} bật tự gia hạn`} />
    </div>
  )
}
