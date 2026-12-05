import type { ReactNode } from 'react'
import { AlertTriangle, BellOff, CreditCard, Gift, Moon } from 'lucide-react'
import type { SubscriptionFlag, SubscriptionInsights } from '../../types'

interface ActionTilesProps {
  actions: SubscriptionInsights['actions'] | null
  active: SubscriptionFlag | ''
  onSelect: (flag: SubscriptionFlag) => void
}

interface FilterPill {
  flag: SubscriptionFlag
  icon: ReactNode
  label: string
  value: number | undefined
  tooltip: string
  urgent?: boolean
}

export default function ActionTiles({ actions, active, onSelect }: ActionTilesProps) {
  const days = actions?.endingSoonDays ?? 7
  const pills: FilterPill[] = [
    {
      flag: 'PAYMENT_ISSUE',
      icon: <CreditCard size={14} />,
      label: 'Lỗi thanh toán',
      value: actions?.paymentIssue,
      tooltip: 'Cửa hàng ứng dụng chưa thu được tiền gia hạn',
      urgent: true,
    },
    {
      flag: 'UNACKNOWLEDGED',
      icon: <AlertTriangle size={14} />,
      label: 'Chưa xác nhận',
      value: actions?.unacknowledged,
      tooltip: 'Giao dịch chưa xác nhận (Google tự hoàn sau 3 ngày)',
      urgent: true,
    },
    {
      flag: 'NO_RENEW',
      icon: <BellOff size={14} />,
      label: 'Tắt gia hạn',
      value: actions?.noRenew,
      tooltip: actions ? `${actions.noRenewEndingSoon} gói hết hạn trong ${days} ngày tới` : 'Đã tắt tự động gia hạn',
    },
    {
      flag: 'ADMIN_ENDING',
      icon: <Gift size={14} />,
      label: 'Cấp tay sắp hết',
      value: actions?.adminEnding,
      tooltip: `Gói quản trị viên cấp sắp hết hạn trong ${days} ngày`,
    },
    {
      flag: 'INACTIVE',
      icon: <Moon size={14} />,
      label: 'Không học',
      value: actions?.inactivePaid,
      tooltip: `Đang trả phí nhưng không học ${actions?.inactiveDays ?? 7} ngày gần đây`,
    },
  ]

  return (
    <div className="si-pills" role="group" aria-label="Bộ lọc cần chú ý">
      {pills.map(item => {
        const count = item.value ?? 0
        const isActive = active === item.flag
        const isUrgent = Boolean(item.urgent && count > 0)
        return (
          <button
            key={item.flag}
            type="button"
            title={item.tooltip}
            aria-pressed={isActive}
            className={`si-pill${isActive ? ' is-active' : ''}${isUrgent ? ' is-urgent' : ''}${count > 0 ? ' has-count' : ''}`}
            onClick={() => onSelect(item.flag)}
          >
            <span className="si-pill-icon" aria-hidden="true">{item.icon}</span>
            <span>{item.label}</span>
            <span className="si-pill-count">{item.value === undefined ? '…' : count}</span>
          </button>
        )
      })}
    </div>
  )
}
