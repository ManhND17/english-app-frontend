import type { ReactNode } from 'react'
import Button, { type ButtonVariant } from '../common/Button'
import Tooltip from '../common/Tooltip'

interface Props {
  label: string
  icon: ReactNode
  onClick: () => void
  variant?: ButtonVariant
  className?: string
  disabled?: boolean
  loading?: boolean
  pressed?: boolean
}

/** Icon-only action in a week's header; the header itself is draggable, so the button must not start a drag. */
export default function WeekActionButton({
  label, icon, onClick, variant = 'ghost', className = '', disabled, loading, pressed,
}: Readonly<Props>) {
  return (
    <Tooltip label={label} className="cw-rm-action" interactive>
      <Button variant={variant} size="icon" className={className} icon={icon} aria-label={label} aria-pressed={pressed}
        disabled={disabled} loading={loading} draggable={false} onDragStart={event => event.preventDefault()} onClick={onClick} />
    </Tooltip>
  )
}
