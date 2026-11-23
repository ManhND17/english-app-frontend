import type { SubscriptionInsights } from '../../types'
import { formatNumber } from '../../utils/format'

interface Props {
  grants: SubscriptionInsights['grants']
}

/** Plans granted by hand: what they gave away, and whether it led learners to buy. */
export default function GrantsCard({ grants }: Props) {
  const converted = grants.learners > 0 ? Math.round(grants.boughtAfter / grants.learners * 100) : null
  return (
    <dl className="si-stats">
      <div><dt>Lượt cấp trong kỳ</dt><dd>{formatNumber(grants.grants)}</dd><small>{formatNumber(grants.learners)} học viên</small></div>
      <div><dt>Số ngày đã cấp</dt><dd>{formatNumber(grants.days)}</dd><small>Không thu tiền</small></div>
      <div>
        <dt>Mua gói sau đó</dt><dd>{formatNumber(grants.boughtAfter)}</dd>
        <small>{converted === null ? 'Chưa cấp gói nào' : `${converted}% học viên được cấp`}</small>
      </div>
      <div><dt>Đang hiệu lực</dt><dd>{formatNumber(grants.activeNow)}</dd><small>Gói cấp tay hôm nay</small></div>
    </dl>
  )
}
