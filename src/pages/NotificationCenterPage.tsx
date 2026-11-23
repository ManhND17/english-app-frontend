import { useCallback, useEffect, useMemo, useState } from 'react'
import { BellOff, CheckCheck, RefreshCw } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import Button from '../components/common/Button'
import MessageComponent from '../components/MessageComponent'
import { NotificationRow } from '../components/layout/NotificationBell'
import { notificationDay, notificationMeta, notificationTarget } from '../components/layout/notificationMeta'
import { toast } from '../lib/toast'
import { NOTIFICATIONS_CHANGED, notificationService } from '../services/notificationService'
import type { AppNotification, NotificationType } from '../types'

const PAGE_SIZE = 20

type Filter = 'ALL' | 'UNREAD' | NotificationType

/** Full notification list: filters, day groups and "load more" (DigiWorld notification centre). */
export default function NotificationCenterPage() {
  const navigate = useNavigate()
  const [items, setItems] = useState<AppNotification[] | null>(null)
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [loadingMore, setLoadingMore] = useState(false)
  const [filter, setFilter] = useState<Filter>('ALL')
  const [error, setError] = useState('')

  const loadPage = useCallback(async (nextPage: number) => {
    setError('')
    try {
      const result = await notificationService.list(nextPage, PAGE_SIZE)
      setItems(current => (nextPage === 0 || !current ? result.content : [...current, ...result.content]))
      setPage(nextPage)
      setTotalPages(result.totalPages)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải thông báo.')
      setItems(current => current ?? [])
    }
  }, [])

  useEffect(() => { void loadPage(0) }, [loadPage])

  // Marked read from the bell popover while this page is open: show it here too.
  useEffect(() => {
    const onChange = () => void loadPage(0)
    window.addEventListener(NOTIFICATIONS_CHANGED, onChange)
    return () => window.removeEventListener(NOTIFICATIONS_CHANGED, onChange)
  }, [loadPage])

  const unreadCount = items?.filter(item => !item.isRead).length ?? 0
  const typeFilters = useMemo(() => {
    const types = new Set((items ?? []).map(item => item.type).filter((type): type is NotificationType => Boolean(type)))
    return [...types].map(type => ({ type, label: notificationMeta({ type } as AppNotification).label, count: (items ?? []).filter(item => item.type === type).length }))
  }, [items])

  const groups = useMemo(() => {
    const rows = (items ?? []).filter(item => filter === 'ALL' || (filter === 'UNREAD' ? !item.isRead : item.type === filter))
    const byDay = new Map<string, { label: string; rows: AppNotification[] }>()
    rows.forEach(item => {
      const day = notificationDay(item.createdAt)
      const group = byDay.get(day.key) ?? { label: day.label, rows: [] }
      group.rows.push(item)
      byDay.set(day.key, group)
    })
    return [...byDay.entries()].map(([key, group]) => ({ key, ...group }))
  }, [filter, items])

  const open = async (item: AppNotification) => {
    if (!item.isRead) {
      try {
        await notificationService.markRead(item.id)
        setItems(current => current?.map(row => (row.id === item.id ? { ...row, isRead: true } : row)) ?? current)
      } catch { /* navigation still happens */ }
    }
    const target = notificationTarget(item)
    if (target) navigate(target)
  }

  const markAllRead = async () => {
    try {
      await notificationService.markAllRead()
      setItems(current => current?.map(row => ({ ...row, isRead: true })) ?? current)
      toast.success('Đã đánh dấu tất cả thông báo là đã đọc.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể đánh dấu đã đọc.')
    }
  }

  return (
    <div className="sm-page">
      <MessageComponent type="error" message={error} onClose={() => setError('')} />

      <section className="sm-card sm-list-card">
        <div className="sm-list-toolbar">
          <div className="notif-filter" role="tablist" aria-label="Lọc thông báo">
            <FilterChip active={filter === 'ALL'} label="Tất cả" count={items?.length ?? 0} onClick={() => setFilter('ALL')} />
            <FilterChip active={filter === 'UNREAD'} label="Chưa đọc" count={unreadCount} onClick={() => setFilter('UNREAD')} />
            {typeFilters.map(option => (
              <FilterChip key={option.type} active={filter === option.type} label={option.label} count={option.count} onClick={() => setFilter(option.type)} />
            ))}
          </div>
          <div className="sm-list-actions">
            <Button variant="outline" size="icon" title="Làm mới" aria-label="Làm mới" disabled={items === null} onClick={() => void loadPage(0)}>
              <RefreshCw size={15} />
            </Button>
            <Button variant="outline" icon={<CheckCheck size={15} />} disabled={unreadCount === 0} onClick={() => void markAllRead()}>Đánh dấu tất cả đã đọc</Button>
          </div>
        </div>

        <div className="notif-center-body">
          {items === null ? (
            <div className="notif-skeleton" aria-hidden="true">{Array.from({ length: 4 }, (_, index) => <span key={index} />)}</div>
          ) : groups.length === 0 ? (
            <div className="notif-empty">
              <BellOff size={30} />
              <strong>{filter === 'UNREAD' ? 'Bạn đã đọc hết thông báo' : 'Chưa có thông báo nào'}</strong>
              <span>Bài nộp mới và các cập nhật khóa học sẽ xuất hiện tại đây.</span>
            </div>
          ) : groups.map(group => (
            <section className="notif-group" key={group.key}>
              <h4 className="notif-group-day">{group.label}</h4>
              <div className="notif-list">
                {group.rows.map(item => <NotificationRow key={item.id} item={item} detailed onOpen={row => void open(row)} />)}
              </div>
            </section>
          ))}

          {items !== null && page + 1 < totalPages && (
            <div className="notif-more">
              <Button variant="outline" loading={loadingMore} loadingText="Đang tải…" onClick={() => { setLoadingMore(true); void loadPage(page + 1).finally(() => setLoadingMore(false)) }}>
                Tải thêm thông báo
              </Button>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}

interface FilterChipProps {
  active: boolean
  label: string
  count: number
  onClick: () => void
}

function FilterChip({ active, label, count, onClick }: FilterChipProps) {
  return (
    <button type="button" role="tab" aria-selected={active} className={`notif-chip${active ? ' notif-chip--active' : ''}`} onClick={onClick}>
      {label} <b>{count}</b>
    </button>
  )
}
