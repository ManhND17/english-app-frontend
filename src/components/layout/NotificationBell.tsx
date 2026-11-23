import { useCallback, useEffect, useRef, useState } from 'react'
import { Bell, BellOff, CheckCheck, ChevronRight } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { toast } from '../../lib/toast'
import { NOTIFICATIONS_CHANGED, notificationService } from '../../services/notificationService'
import type { AppNotification } from '../../types'
import { notificationMeta, notificationTarget, notificationTime } from './notificationMeta'

/** Rows shown in the popover; the full list lives on /notifications. */
const POPOVER_LIMIT = 8
/** The backend has no push channel for the web yet, so the unread badge is polled. */
const UNREAD_POLL_MS = 60_000
/** Newest notification id already shown as a popup, per signed-in email, so a reload or the next login only
 *  pops up what arrived since. */
const LAST_POPPED_PREFIX = 'english-app.notif.lastPopped:'

function popKey(): string | null {
  try {
    const email = localStorage.getItem('english-app.email')
    return email ? LAST_POPPED_PREFIX + email : null
  } catch {
    return null
  }
}

function readLastPopped(key: string): number {
  try {
    return Number(localStorage.getItem(key)) || 0
  } catch {
    return 0
  }
}

function writeLastPopped(key: string, id: number) {
  try {
    localStorage.setItem(key, String(id))
  } catch { /* the popup may repeat after a reload, nothing worse */ }
}

/** Header bell with unread badge and a popover of the latest notifications (DigiWorld layout). */
export default function NotificationBell() {
  const navigate = useNavigate()
  const location = useLocation()
  const [open, setOpen] = useState(false)
  const [unread, setUnread] = useState(0)
  const [items, setItems] = useState<AppNotification[] | null>(null)
  const [error, setError] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)

  /** Pops up unread notifications that arrived since the last popup: at sign-in and whenever a poll finds new ones. */
  const popUpNew = useCallback(async () => {
    const key = popKey()
    if (!key) return
    try {
      const page = await notificationService.list(0, POPOVER_LIMIT)
      const lastPopped = readLastPopped(key)
      const fresh = page.content.filter(item => !item.isRead && item.id > lastPopped)
      if (fresh.length === 0) return
      writeLastPopped(key, Math.max(...fresh.map(item => item.id)))
      const newest = fresh[0]
      if (fresh.length === 1) {
        toast.info(newest.message || newest.title, { title: newest.title, duration: 6000 })
      } else {
        toast.info(`${newest.title} và ${fresh.length - 1} thông báo khác. Bấm "Thông báo" để xem.`,
          { title: `${fresh.length} thông báo mới`, duration: 6000 })
      }
    } catch { /* the badge still shows the count */ }
  }, [])

  const refreshUnread = useCallback(() => {
    notificationService.unreadCount()
      .then(count => {
        setUnread(count)
        if (count > 0) void popUpNew()
      })
      .catch(() => undefined)
  }, [popUpNew])

  useEffect(() => {
    refreshUnread()
    const timer = window.setInterval(refreshUnread, UNREAD_POLL_MS)
    window.addEventListener('focus', refreshUnread)
    window.addEventListener(NOTIFICATIONS_CHANGED, refreshUnread)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', refreshUnread)
      window.removeEventListener(NOTIFICATIONS_CHANGED, refreshUnread)
    }
  }, [refreshUnread])

  // Only load the list when the popover is actually opened.
  const load = useCallback(() => {
    setError(false)
    notificationService.list(0, POPOVER_LIMIT)
      .then(page => { setItems(page.content); refreshUnread() })
      .catch(() => { setItems([]); setError(true) })
  }, [refreshUnread])

  useEffect(() => { if (open) load() }, [open, load])

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: MouseEvent) => { if (!wrapRef.current?.contains(event.target as Node)) setOpen(false) }
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => { document.removeEventListener('mousedown', onPointerDown); document.removeEventListener('keydown', onKeyDown) }
  }, [open])

  const openNotification = async (notification: AppNotification) => {
    const target = notificationTarget(notification)
    setOpen(false)
    if (!notification.isRead) {
      // Marking as read is secondary: never block navigation on it.
      try {
        await notificationService.markRead(notification.id)
        setUnread(count => Math.max(0, count - 1))
      } catch { /* ignore */ }
    }
    // Compare with the query too: a link to one submission must work while the grading page is already open.
    if (target && target !== location.pathname + location.search) navigate(target)
  }

  const markAllRead = async () => {
    try {
      await notificationService.markAllRead()
      setUnread(0)
      setItems(current => current?.map(item => ({ ...item, isRead: true })) ?? current)
      toast.success('Đã đánh dấu tất cả thông báo là đã đọc.')
    } catch {
      toast.error('Không đánh dấu được. Vui lòng thử lại.')
    }
  }

  return (
    <div className="notif-wrap" ref={wrapRef}>
      <button
        type="button"
        className={`topbar-notify-btn notif-btn${open ? ' active' : ''}`}
        title="Thông báo"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen(current => !current)}
      >
        <Bell size={16} />
        <span className="notif-btn-label">Thông báo</span>
        {unread > 0 && <span className="notif-dot" aria-label={`${unread} thông báo chưa đọc`}>{unread > 99 ? '99+' : unread}</span>}
      </button>

      {open && (
        <div className="notif-popover" role="dialog" aria-label="Thông báo">
          <div className="notif-popover-head">
            <strong>Thông báo</strong>
            {unread > 0 && (
              <button type="button" className="notif-popover-readall" onClick={() => void markAllRead()}>
                <CheckCheck size={14} /><span>Đánh dấu tất cả đã đọc</span>
              </button>
            )}
          </div>

          <div className="notif-popover-body scroll-area scroll-area--vertical">
            {!items ? (
              <div className="notif-skeleton" aria-hidden="true">{Array.from({ length: 3 }, (_, index) => <span key={index} />)}</div>
            ) : items.length === 0 ? (
              <div className="notif-empty">
                <BellOff size={26} />
                <strong>{error ? 'Không tải được thông báo' : 'Chưa có thông báo nào'}</strong>
                <span>{error ? 'Vui lòng thử lại sau.' : 'Bài nộp mới và các cập nhật khóa học sẽ xuất hiện tại đây.'}</span>
              </div>
            ) : items.map(item => <NotificationRow key={item.id} item={item} onOpen={openNotification} />)}
          </div>

          <button type="button" className="notif-popover-foot" onClick={() => { setOpen(false); navigate('/notifications') }}>
            Xem tất cả thông báo
          </button>
        </div>
      )}
    </div>
  )
}

export interface NotificationRowProps {
  item: AppNotification
  onOpen: (item: AppNotification) => void
  /** Notification centre variant: shows the unread dot and the "Xem" hint. */
  detailed?: boolean
}

export function NotificationRow({ item, onOpen, detailed = false }: NotificationRowProps) {
  const meta = notificationMeta(item)
  const target = notificationTarget(item)
  return (
    <button
      type="button"
      className={`notif-item${item.isRead ? ' is-read' : ''}${target ? '' : ' is-flat'}`}
      onClick={() => onOpen(item)}
    >
      <span className="notif-item-main">
        <span className="notif-item-title">
          {item.title}
          {detailed && !item.isRead && <i className="notif-item-new" aria-label="Chưa đọc" />}
        </span>
        {item.message && <span className="notif-item-body">{item.message}</span>}
        <span className="notif-item-foot">
          <span className={`notif-badge notif-badge--${meta.tone}`}>{meta.label}</span>
          <span className="notif-item-time">{notificationTime(item.createdAt)}</span>
        </span>
      </span>
      {target && (detailed
        ? <span className="notif-item-go"><span>Xem</span><ChevronRight size={14} /></span>
        : <ChevronRight size={14} className="notif-item-chevron" />)}
    </button>
  )
}
