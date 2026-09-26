import MessageComponent from '../MessageComponent'

export interface NoticeBannerProps {
  type?: 'success' | 'error' | 'info'
  message?: string
  onDismiss?: () => void
  /** Kept for API compatibility; toasts are positioned by the global viewport. */
  className?: string
}

/** Legacy banner API, now shown through the shared toast stack like every other notification. */
export default function NoticeBanner({ type = 'info', message, onDismiss }: NoticeBannerProps) {
  return <MessageComponent type={type} message={message || ''} onClose={onDismiss} />
}
