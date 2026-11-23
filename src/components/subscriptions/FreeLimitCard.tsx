import ColumnChart from '../charts/ColumnChart'
import type { SubscriptionInsights } from '../../types'
import { formatDay } from '../../utils/dateRange'
import { formatNumber } from '../../utils/format'

interface Props {
  limit: SubscriptionInsights['freeLimit']
}

/** Free learners refused by the daily AI limit: whether the limit pushes them to buy or just turns them away. */
export default function FreeLimitCard({ limit }: Props) {
  const converted = limit.learners > 0 ? Math.round(limit.boughtAfter / limit.learners * 100) : null
  return (
    <div className="si-free">
      <dl className="si-stats">
        <div><dt>Giới hạn hiện tại</dt><dd>{formatNumber(limit.dailyLimit)}</dd><small>lượt AI / ngày</small></div>
        <div><dt>Học viên chạm giới hạn</dt><dd>{formatNumber(limit.learners)}</dd><small>{formatNumber(limit.hits)} lượt bị từ chối</small></div>
        <div>
          <dt>Mua gói sau đó</dt><dd>{formatNumber(limit.boughtAfter)}</dd>
          <small>{converted === null ? 'Chưa ai chạm giới hạn' : `${converted}% số học viên chạm giới hạn`}</small>
        </div>
      </dl>
      {limit.learners > 0 && (
        <ColumnChart title="Học viên chạm giới hạn AI theo ngày" valueLabel="học viên" tone="amber" height={150}
          labelEvery={Math.max(1, Math.ceil(limit.days.length / 8))}
          data={limit.days.map(day => ({
            key: day.day,
            label: formatDay(day.day).slice(0, 5),
            value: day.learners,
            details: [formatDay(day.day), `${day.learners} học viên · ${day.hits} lượt bị từ chối`],
          }))} />
      )}
    </div>
  )
}
