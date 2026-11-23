import type { ReactNode } from 'react'
import { AlertTriangle, BellOff, CreditCard, Gift, Moon } from 'lucide-react'
import AnimatedNumber from '../common/AnimatedNumber'
import type { SubscriptionFlag, SubscriptionInsights } from '../../types'

interface Props {
  actions: SubscriptionInsights['actions'] | null
  active: SubscriptionFlag | ''
  onSelect: (flag: SubscriptionFlag) => void
}

/** Today's work: each tile filters the subscription list to the learners behind its number. */
export default function ActionTiles({ actions, active, onSelect }: Props) {
  const tile = (flag: SubscriptionFlag, icon: ReactNode, label: string, value: number | undefined, sub: string,
    urgent = false) => (
    <button key={flag} type="button" aria-pressed={active === flag}
      className={`si-tile${(value ?? 0) > 0 ? ' is-pending' : ''}${urgent && (value ?? 0) > 0 ? ' is-urgent' : ''}${active === flag ? ' is-active' : ''}`}
      onClick={() => onSelect(flag)}>
      <span className="si-tile-top">
        <span className="si-tile-icon" aria-hidden="true">{icon}</span>
        <span className="si-tile-label">{label}</span>
      </span>
      <span className="si-tile-value">{value === undefined ? '…' : <AnimatedNumber value={value} />}</span>
      <span className="si-tile-sub" title={sub}>{sub}</span>
    </button>
  )

  const days = actions?.endingSoonDays ?? 7
  return (
    <section className="si-tiles" aria-label="Cần xử lý">
      {tile('NO_RENEW', <BellOff size={18} />, 'Đã tắt tự gia hạn', actions?.noRenew,
        actions ? `${actions.noRenewEndingSoon} hết hạn trong ${days} ngày` : 'Còn hạn nhưng sẽ không gia hạn')}
      {tile('PAYMENT_ISSUE', <CreditCard size={18} />, 'Lỗi thanh toán', actions?.paymentIssue,
        'Google chưa thu được tiền gia hạn', true)}
      {tile('UNACKNOWLEDGED', <AlertTriangle size={18} />, 'Chưa xác nhận giao dịch', actions?.unacknowledged,
        'Google tự hoàn tiền sau 3 ngày', true)}
      {tile('ADMIN_ENDING', <Gift size={18} />, 'Gói cấp tay sắp hết', actions?.adminEnding,
        `Hết hạn trong ${days} ngày`)}
      {tile('INACTIVE', <Moon size={18} />, 'Trả phí nhưng không học', actions?.inactivePaid,
        `Không học ${actions?.inactiveDays ?? 7} ngày gần đây`)}
    </section>
  )
}
