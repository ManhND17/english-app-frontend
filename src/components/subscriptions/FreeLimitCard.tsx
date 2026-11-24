import ColumnChart from '../charts/ColumnChart'
import type { SubscriptionInsights } from '../../types'
import { formatDay } from '../../utils/dateRange'
import { formatNumber } from '../../utils/format'

interface FreeLimitCardProps {
  limit: SubscriptionInsights['freeLimit']
}

export default function FreeLimitCard({ limit }: FreeLimitCardProps) {
  const converted = limit.learners > 0 ? Math.round((limit.boughtAfter / limit.learners) * 100) : null
  return (
    <div className="si-free">
      <dl className="si-stats si-stats--3">
        <div>
          <dt>Giới hạn / ngày</dt>
          <dd>{formatNumber(limit.dailyLimit)}</dd>
        </div>
        <div>
          <dt>Chạm giới hạn</dt>
          <dd>{formatNumber(limit.learners)}</dd>
          <small>{formatNumber(limit.hits)} lượt</small>
        </div>
        <div>
          <dt>Mua sau đó</dt>
          <dd>{formatNumber(limit.boughtAfter)}</dd>
          {converted !== null && <small>{converted}%</small>}
        </div>
      </dl>
      {limit.learners > 0 && (
        <ColumnChart title="Học viên chạm giới hạn theo ngày" valueLabel="học viên" tone="amber" height={140}
          labelEvery={Math.max(1, Math.ceil(limit.days.length / 8))}
          data={limit.days.map(day => ({
            key: day.day,
            label: formatDay(day.day).slice(0, 5),
            value: day.learners,
            details: [formatDay(day.day), `${day.learners} học viên · ${day.hits} lượt`],
          }))} />
      )}
    </div>
  )
}
