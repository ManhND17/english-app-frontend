import { useMemo } from 'react'
import { ClipboardList, ExternalLink, Video } from 'lucide-react'
import type { Agenda, AgendaItem } from '../../services/teacherDashboardInsightsService'
import { clock, dayLabel, startOfDay } from '../../utils/teacherOverview'
import PanelEmpty from './PanelEmpty'
import PanelSkeleton from './PanelSkeleton'

interface Props {
  agenda: Agenda | null
  loading: boolean
  onOpen: (item: AgendaItem) => void
}

const LIVE_LABELS = { SCHEDULED: '', LIVE_NOW: 'Đang diễn ra', COMPLETED: 'Đã xong', CANCELLED: 'Đã hủy' }

/** Today's live sessions (also those already over) and every deadline and live session of the next 7 days, by day. */
export default function WeekSchedule({ agenda, loading, onOpen }: Props) {
  const days = useMemo(() => {
    if (!agenda) return []
    const seen = new Set<string>()
    const items = [...agenda.liveToday, ...agenda.upcoming]
      .filter(item => { const key = `${item.type}-${item.refId}`; if (seen.has(key)) return false; seen.add(key); return true })
      .sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime())
    const byDay = new Map<number, AgendaItem[]>()
    items.forEach(item => {
      const day = startOfDay(new Date(item.at)).getTime()
      byDay.set(day, [...(byDay.get(day) ?? []), item])
    })
    return [...byDay.entries()].map(([day, list]) => ({ day: new Date(day), items: list }))
  }, [agenda])
  const today = startOfDay(new Date())

  if (loading || !agenda) return <PanelSkeleton rows={4} />
  if (days.length === 0) return <PanelEmpty text="Không có hạn nộp hay buổi live nào trong 7 ngày tới." />

  return (
    <div className="tov-week">
      {days.map(({ day, items }) => (
        <div key={day.getTime()} className="tov-week-day">
          <h3>{dayLabel(day, today)}</h3>
          <ul className="ov-list">
            {items.map(item => {
              const live = item.type === 'LIVE_SESSION'
              const status = live && item.liveStatus ? LIVE_LABELS[item.liveStatus] : ''
              const canJoin = live && item.meetingUrl && item.liveStatus !== 'COMPLETED'
              return (
                <li key={`${item.type}-${item.refId}`} className="tov-week-item">
                  <button type="button" className="ov-row" onClick={() => onOpen(item)}>
                    <span className={`tov-week-icon tov-week-icon--${live ? 'live' : 'deadline'}`} aria-hidden="true">
                      {live ? <Video size={15} /> : <ClipboardList size={15} />}
                    </span>
                    <span className="ov-row-main">
                      <strong title={item.title}>{item.title}</strong>
                      <small>
                        {live ? `${clock(item.at)}${item.durationMinutes ? ` · ${item.durationMinutes} phút` : ''}` : `Hạn ${clock(item.at)}`}
                        {item.courseName ? ` · ${item.courseName}` : ''}
                        {status ? ` · ${status}` : ''}
                      </small>
                    </span>
                    {!live && item.total !== null && (
                      <span className={`ov-chip ${item.done === item.total ? 'ov-chip--green' : 'ov-chip--gray'}`}>{item.done}/{item.total} đã nộp</span>
                    )}
                  </button>
                  {canJoin && (
                    <a className="tov-join" href={item.meetingUrl ?? undefined} target="_blank" rel="noopener noreferrer">
                      Vào học <ExternalLink size={13} />
                    </a>
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </div>
  )
}
