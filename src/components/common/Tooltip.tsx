import { ReactNode, useCallback, useState } from 'react'
import { createPortal } from 'react-dom'

export interface TooltipProps {
  /** Text shown on hover or keyboard focus. */
  label: string
  children: ReactNode
  className?: string
  /** The child is a control with its own name and focus, so the wrapper only listens. */
  interactive?: boolean
}

type Position = { top: number; left: number }

/**
 * Hover / focus tooltip drawn in a portal with fixed positioning, so table cells, scroll areas and cards with
 * overflow hidden cannot clip it. Shows above the trigger, centred.
 */
export default function Tooltip({ label, children, className, interactive = false }: TooltipProps) {
  const [position, setPosition] = useState<Position | null>(null)

  const show = useCallback((target: HTMLElement) => {
    const rect = target.getBoundingClientRect()
    setPosition({ top: rect.top - 6, left: rect.left + rect.width / 2 })
  }, [])
  const hide = useCallback(() => setPosition(null), [])

  return (
    <>
      <span
        className={className}
        {...(interactive ? {} : { role: 'img', 'aria-label': label, tabIndex: 0 })}
        onMouseEnter={event => show(event.currentTarget)}
        onMouseLeave={hide}
        onFocus={event => show(event.currentTarget)}
        onBlur={hide}
        onClickCapture={hide}
      >
        {children}
      </span>
      {position && createPortal(
        <span className="app-tooltip" role="tooltip" style={{ top: position.top, left: position.left }}>{label}</span>,
        document.body,
      )}
    </>
  )
}
