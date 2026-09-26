import { Clock } from 'lucide-react'
import { getDeadlineState } from '../../utils/assignment'
import { formatDateTime } from '../../utils/format'

export interface DeadlineBadgeProps {
  deadlineAt?: string | null
}

const stateLabels = { open: 'Còn hạn', soon: 'Sắp hết hạn', overdue: 'Đã hết hạn' }

export default function DeadlineBadge({ deadlineAt }: DeadlineBadgeProps) {
  const state = getDeadlineState(deadlineAt)
  if (state === 'none') return <span className="as-deadline as-deadline--none">Không giới hạn</span>
  return (
    <span className={`as-deadline as-deadline--${state}`} title={stateLabels[state]}>
      <Clock size={13} />
      <span>{formatDateTime(deadlineAt)}</span>
    </span>
  )
}
