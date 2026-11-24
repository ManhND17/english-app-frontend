import type { SubscriptionInsights } from '../../types'
import { formatNumber } from '../../utils/format'

interface GrantsCardProps {
  grants: SubscriptionInsights['grants']
}

export default function GrantsCard({ grants }: GrantsCardProps) {
  const converted = grants.learners > 0 ? Math.round((grants.boughtAfter / grants.learners) * 100) : null
  return (
    <dl className="si-stats">
      <div>
        <dt>Lượt cấp</dt>
        <dd>{formatNumber(grants.grants)}</dd>
        <small>{formatNumber(grants.learners)} học viên</small>
      </div>
      <div>
        <dt>Tổng ngày cấp</dt>
        <dd>{formatNumber(grants.days)}</dd>
      </div>
      <div>
        <dt>Đang hiệu lực</dt>
        <dd>{formatNumber(grants.activeNow)}</dd>
      </div>
      <div>
        <dt>Mua sau đó</dt>
        <dd>{formatNumber(grants.boughtAfter)}</dd>
        {converted !== null && <small>{converted}%</small>}
      </div>
    </dl>
  )
}
