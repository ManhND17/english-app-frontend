import { useEffect, useState } from 'react'
import { CheckCircle2, Info, TriangleAlert, X, XCircle } from 'lucide-react'

export type FeedbackType = 'success' | 'error' | 'warning' | 'info'

const icons = {
  success: CheckCircle2,
  error: XCircle,
  warning: TriangleAlert,
  info: Info,
}

export interface MessageComponentProps {
  type: FeedbackType
  message: string
  duration?: number
  onClose?: () => void
}

export default function MessageComponent({
  type,
  message,
  duration = 10000,
  onClose,
}: MessageComponentProps) {
  const [visible, setVisible] = useState(Boolean(message))

  useEffect(() => {
    setVisible(Boolean(message))
    if (!message || duration <= 0) return
    const timer = window.setTimeout(() => {
      setVisible(false)
      onClose?.()
    }, duration)
    return () => window.clearTimeout(timer)
  }, [message, type, duration, onClose])

  if (!message || !visible) return null

  const Icon = icons[type]

  const handleClose = () => {
    setVisible(false)
    onClose?.()
  }

  return (
    <div
      className={`feedback-message feedback-${type}`}
      role={type === 'error' ? 'alert' : 'status'}
    >
      <Icon size={18} />
      <span>{message}</span>
      <button
        type="button"
        className="feedback-close"
        aria-label="Đóng thông báo"
        onClick={handleClose}
      >
        <X size={16} />
      </button>
    </div>
  )
}

// Aliases for convenience and compatibility
export { MessageComponent as MessageComponet }
export { MessageComponent as FeedbackMessage }
