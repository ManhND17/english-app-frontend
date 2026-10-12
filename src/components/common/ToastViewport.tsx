import { CSSProperties, useEffect, useState } from 'react'
import { AlertTriangle, Check, Info, X } from 'lucide-react'
import { dismissToast, subscribeToasts, type ToastItem, type ToastType } from '../../lib/toast'

const icons: Record<ToastType, typeof Check> = {
  success: Check,
  error: AlertTriangle,
  warning: AlertTriangle,
  info: Info,
}

/** Renders the global toast stack (same look as the Digiworld toasts); mount once at the app root. */
export default function ToastViewport() {
  const [items, setItems] = useState<ToastItem[]>([])

  useEffect(() => subscribeToasts(setItems), [])

  return (
    <div className="toast-wrap" aria-live="polite" aria-relevant="additions">
      {items.map(item => <Toast key={item.id} item={item} />)}
    </div>
  )
}

interface ToastProps {
  item: ToastItem
}

function Toast({ item }: ToastProps) {
  const Icon = icons[item.type]
  // An invisible CSS countdown drives auto-dismiss, so hovering pauses it while the message is read.
  const style = { '--toast-duration': `${item.duration}ms` } as CSSProperties

  return (
    <div
      className={`toast ${item.type}`}
      role={item.type === 'error' ? 'alert' : 'status'}
      aria-label={`${item.title}: ${item.message}`}
      style={style}
      onClick={() => dismissToast(item.id)}
    >
      <span className="toast-icon" aria-hidden="true"><Icon size={14} strokeWidth={3} /></span>
      <span className="toast-message">{item.message}</span>
      <button
        type="button"
        className="toast-close"
        title="Đóng"
        aria-label="Đóng thông báo"
        onClick={event => { event.stopPropagation(); dismissToast(item.id) }}
      >
        <X size={14} />
      </button>
      <span className="toast-timer" onAnimationEnd={() => dismissToast(item.id)} aria-hidden="true" />
    </div>
  )
}
