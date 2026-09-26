import { useEffect } from 'react'
import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react'
import { toast } from '../lib/toast'

export type FeedbackType = 'success' | 'error' | 'warning' | 'info'

const icons = {
  success: CheckCircle2,
  error: XCircle,
  warning: AlertTriangle,
  info: Info,
}

export interface MessageComponentProps {
  type: FeedbackType
  message: string
  /** Kept for API compatibility; toast lifetime is controlled by the toast system. */
  duration?: number
  /** Called right after the message is handed to the toast stack so the page can clear its state. */
  onClose?: () => void
  /** Render as a static in-page alert (e.g. "not found" states) instead of a toast. */
  inline?: boolean
}

/**
 * Page feedback. By default it forwards the message to the global toast stack, so every
 * success/error in the app looks the same and repeated saves each show their own toast.
 */
export default function MessageComponent({ type, message, duration, onClose, inline = false }: MessageComponentProps) {
  useEffect(() => {
    if (inline || !message) return
    toast.show(type, message, duration ? { duration } : undefined)
    // Clearing the parent state lets the same text trigger a new toast next time.
    onClose?.()
  }, [duration, inline, message, onClose, type])

  if (!inline || !message) return null
  const Icon = icons[type]
  return (
    <div className={`inline-alert inline-alert--${type}`} role={type === 'error' ? 'alert' : 'status'}>
      <Icon size={18} />
      <span>{message}</span>
    </div>
  )
}

// Aliases for convenience and compatibility
export { MessageComponent as MessageComponet }
export { MessageComponent as FeedbackMessage }
