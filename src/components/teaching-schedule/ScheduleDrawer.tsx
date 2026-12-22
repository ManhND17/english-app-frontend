import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ChevronRight, X } from 'lucide-react'
import Button from '../common/Button'
import type { AgendaItem } from '../../services/teacherDashboardInsightsService'
import { dayKeyOf } from '../../utils/teachingSchedule'
import ScheduleDetail, { type ScheduleDetailProps } from './ScheduleDetail'
import { dayText, itemKey } from './scheduleLabels'

interface Props extends Omit<ScheduleDetailProps, 'item'> {
  /** One item opens its detail; several (the deadlines of a day) open a list to pick from. */
  items: AgendaItem[]
  onClose: () => void
}

export default function ScheduleDrawer({ items, onClose, ...detail }: Readonly<Props>) {
  const [picked, setPicked] = useState<AgendaItem | null>(items.length === 1 ? items[0] : null)
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    closeRef.current?.focus()
    return () => opener?.focus()
  }, [])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  return (
    <div className="ts-drawer-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}>
      <aside className="ts-drawer" role="dialog" aria-modal="true" aria-labelledby="ts-drawer-title">
        <header className="ts-drawer-head">
          {picked && items.length > 1 && (
            <Button variant="ghost" size="icon" aria-label="Quay lại danh sách hạn nộp" onClick={() => setPicked(null)}><ArrowLeft size={16} /></Button>
          )}
          <h2 id="ts-drawer-title">{picked ? 'Chi tiết' : `${items.length} hạn nộp · ${dayText(dayKeyOf(items[0].at))}`}</h2>
          <button ref={closeRef} type="button" className="cc-modal-close" aria-label="Đóng" onClick={onClose}><X size={18} /></button>
        </header>

        <div className="ts-drawer-body scroll-area scroll-area--vertical">
          {picked ? <ScheduleDetail item={picked} {...detail} /> : (
            <ul className="ts-due-list">
              {items.map(item => (
                <li key={itemKey(item)}>
                  <button type="button" onClick={() => setPicked(item)}>
                    <span>
                      <b>{item.title}</b>
                      <small>{item.courseName} · {item.done ?? 0}/{item.total ?? 0} đã nộp</small>
                    </span>
                    <ChevronRight size={16} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>
    </div>
  )
}
