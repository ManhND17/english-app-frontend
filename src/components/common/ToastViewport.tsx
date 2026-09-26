import { CSSProperties, useEffect, useState } from 'react'
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react'
import { dismissToast, subscribeToasts, type ToastItem, type ToastType } from '../../lib/toast'

const icons: Record<ToastType, typeof CheckCircle2> = {
  success: CheckCircle2,
  error: XCircle,
  warning: AlertTriangle,
  info: Info,
}

/** Renders the global toast stack; mount once at the app root. */
export default function ToastViewport() {
  const [items, setItems] = useState<ToastItem[]>([])

  useEffect(() => subscribeToasts(setItems), [])

  return (
    <div className="toast-viewport" aria-live="polite" aria-relevant="additions">
      {items.map(item => <Toast key={item.id} item={item} />)}
    </div>
  )
}

interface ToastProps {
  item: ToastItem
}

function Toast({ item }: ToastProps) {
  const Icon = icons[item.type]
  // The countdown is a CSS animation: it pauses on hover/focus and dismisses the toast when it ends.
  const style = { '--toast-duration': `${item.duration}ms` } as CSSProperties

  return (
    <div className={`toast toast--${item.type}`} role={item.type === 'error' ? 'alert' : 'status'} style={style}>
      <span className="toast-icon"><Icon size={18} /></span>
      <div className="toast-body">
        <strong>{item.title}</strong>
        <p>{item.message}</p>
      </div>
      <button type="button" className="toast-close" aria-label="Đóng thông báo" onClick={() => dismissToast(item.id)}>
        <X size={16} />
      </button>
      <span className="toast-timer" onAnimationEnd={() => dismissToast(item.id)} aria-hidden="true" />
    </div>
  )
}
