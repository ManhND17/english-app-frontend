import { ReactNode } from 'react'
import { AlertCircle, CheckCircle, Info, X } from 'lucide-react'

export interface NoticeBannerProps {
  type?: 'success' | 'error' | 'info'
  message?: string | ReactNode
  onDismiss?: () => void
  className?: string
}

export default function NoticeBanner({
  type = 'info',
  message,
  onDismiss,
  className = '',
}: NoticeBannerProps) {
  if (!message) return null

  const isSuccess = type === 'success'
  const isError = type === 'error'

  return (
    <div
      className={`feedback-message feedback-message--${type} ${className}`}
      role="alert"
    >
      {isSuccess && <CheckCircle size={18} />}
      {isError && <AlertCircle size={18} />}
      {!isSuccess && !isError && <Info size={18} />}
      <span>{message}</span>
      {onDismiss && (
        <button
          type="button"
          className="feedback-close"
          onClick={onDismiss}
          aria-label="Đóng thông báo"
        >
          <X size={16} />
        </button>
      )}
    </div>
  )
}
