export type ToastType = 'success' | 'error' | 'warning' | 'info'

export interface ToastOptions {
  title?: string
  /** Milliseconds before auto-dismiss (default 3.5s). */
  duration?: number
}

export interface ToastItem {
  id: number
  type: ToastType
  title: string
  message: string
  duration: number
}

type Listener = (toasts: ToastItem[]) => void

const DEFAULT_TITLES: Record<ToastType, string> = {
  success: 'Thành công',
  error: 'Có lỗi xảy ra',
  warning: 'Lưu ý',
  info: 'Thông báo',
}
/** Same lifetime as the Digiworld toasts. */
const DEFAULT_DURATION: Record<ToastType, number> = { success: 3500, error: 3500, warning: 3500, info: 3500 }
const MAX_VISIBLE = 4
/** React StrictMode runs mount effects twice in development; ignore an identical toast fired within this window. */
const DUPLICATE_WINDOW_MS = 400

let toasts: ToastItem[] = []
let nextId = 1
let lastPush: { key: string; at: number } | null = null
const listeners = new Set<Listener>()

function emit() {
  listeners.forEach(listener => listener(toasts))
}

function push(type: ToastType, message: string, options: ToastOptions = {}) {
  const text = message.trim()
  if (!text) return undefined
  const key = `${type}:${text}`
  const now = Date.now()
  if (lastPush && lastPush.key === key && now - lastPush.at < DUPLICATE_WINDOW_MS) return undefined
  lastPush = { key, at: now }

  const item: ToastItem = {
    id: nextId++,
    type,
    title: options.title ?? DEFAULT_TITLES[type],
    message: text,
    duration: options.duration ?? DEFAULT_DURATION[type],
  }
  // Newest at the bottom (Digiworld order); every call shows a new toast, even when the text repeats.
  toasts = [...toasts, item].slice(-MAX_VISIBLE)
  emit()
  return item.id
}

export function dismissToast(id: number) {
  toasts = toasts.filter(item => item.id !== id)
  emit()
}

export function subscribeToasts(listener: Listener) {
  listeners.add(listener)
  listener(toasts)
  return () => { listeners.delete(listener) }
}

/** App-wide notifications: toast.success('Đã lưu'), toast.error(err.message) … */
export const toast = {
  show: push,
  success: (message: string, options?: ToastOptions) => push('success', message, options),
  error: (message: string, options?: ToastOptions) => push('error', message, options),
  warning: (message: string, options?: ToastOptions) => push('warning', message, options),
  info: (message: string, options?: ToastOptions) => push('info', message, options),
}
