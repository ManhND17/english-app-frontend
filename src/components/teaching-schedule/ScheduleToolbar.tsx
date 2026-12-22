import type { ReactNode } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight, List, RefreshCw } from 'lucide-react'
import Button from '../common/Button'
import { addDays, todayKey } from '../../utils/dateRange'
import { mondayOf, weekRangeText } from '../../utils/teachingSchedule'

export type ScheduleView = 'week' | 'list'

interface Props {
  from: string
  view: ScheduleView
  loading: boolean
  onFromChange: (monday: string) => void
  onViewChange: (view: ScheduleView) => void
  onRefresh: () => void
  children?: ReactNode
}

const VIEWS: Array<{ key: ScheduleView; label: string; icon: JSX.Element }> = [
  { key: 'week', label: 'Tuần', icon: <CalendarDays size={14} aria-hidden="true" /> },
  { key: 'list', label: 'Danh sách', icon: <List size={14} aria-hidden="true" /> },
]

export default function ScheduleToolbar({ from, view, loading, onFromChange, onViewChange, onRefresh, children }: Readonly<Props>) {
  const currentMonday = mondayOf(todayKey())

  return (
    <div className="ts-toolbar">
      <div className="ts-toolbar-group">
        <Button variant="outline" size="icon" aria-label="Tuần trước" title="Tuần trước" onClick={() => onFromChange(addDays(from, -7))}>
          <ChevronLeft size={16} />
        </Button>
        <span className="ts-week-label" aria-live="polite">{weekRangeText(from)}</span>
        <Button variant="outline" size="icon" aria-label="Tuần sau" title="Tuần sau" onClick={() => onFromChange(addDays(from, 7))}>
          <ChevronRight size={16} />
        </Button>
        {from !== currentMonday && <Button variant="ghost" onClick={() => onFromChange(currentMonday)}>Về tuần này</Button>}
      </div>

      <div className="ts-toolbar-group">
        {children}
        <div className="ts-view-switch" role="group" aria-label="Kiểu hiển thị">
          {VIEWS.map(option => (
            <button key={option.key} type="button" className={view === option.key ? 'is-active' : undefined}
              aria-pressed={view === option.key} onClick={() => onViewChange(option.key)}>
              {option.icon}
              <span>{option.label}</span>
            </button>
          ))}
        </div>
        <Button variant="outline" size="icon" title="Làm mới" aria-label="Làm mới lịch giảng dạy" disabled={loading} onClick={onRefresh}>
          <RefreshCw size={15} className={loading ? 'cm-spin' : ''} />
        </Button>
      </div>
    </div>
  )
}
