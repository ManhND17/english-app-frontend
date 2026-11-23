import type { ReactNode } from 'react'
import { ClipboardCheck, Clock3, MessageSquare, NotebookPen, Video } from 'lucide-react'
import AnimatedNumber from '../common/AnimatedNumber'
import type { Agenda } from '../../services/teacherDashboardInsightsService'
import { clock } from '../../utils/teacherOverview'

export type AgendaTile = 'grading' | 'extensions' | 'reviews' | 'live' | 'chat'

interface Props {
  agenda: Agenda | null
  unread: number | null
  loading: boolean
  onOpen: (tile: AgendaTile) => void
}

export default function AgendaTiles({ agenda, unread, loading, onOpen }: Props) {
  const now = Date.now()
  const nextLive = agenda?.liveToday.find(item => item.liveStatus !== 'COMPLETED' && new Date(item.at).getTime() + (item.durationMinutes ?? 0) * 60_000 >= now)
  const reviews = (agenda?.reviewsOverdue ?? 0) + (agenda?.reviewsDueSoon ?? 0)

  return (
    <section className="tov-tiles" aria-label="Việc cần làm hôm nay">
      <Tile icon={<ClipboardCheck size={18} />} label="Bài chờ chấm" value={agenda?.pendingGrading} loading={loading}
        urgent={(agenda?.pendingLate ?? 0) > 0}
        sub={agenda && agenda.pendingLate > 0 ? `${agenda.pendingLate} bài nộp trễ` : 'Bài nộp chưa có điểm'}
        onClick={() => onOpen('grading')} />
      <Tile icon={<Clock3 size={18} />} label="Xin gia hạn" value={agenda?.pendingExtensions} loading={loading}
        sub="Yêu cầu chờ duyệt" onClick={() => onOpen('extensions')} />
      <Tile icon={<NotebookPen size={18} />} label="Nhận xét định kỳ" value={agenda ? reviews : undefined} loading={loading}
        urgent={(agenda?.reviewsOverdue ?? 0) > 0}
        sub={agenda && agenda.reviewsOverdue > 0
          ? `${agenda.reviewsOverdue} quá hạn · ${agenda.reviewsDueSoon} trong 7 ngày`
          : agenda ? `${agenda.reviewsDueSoon} đến hạn trong 7 ngày` : 'Đến hạn trong 7 ngày'}
        onClick={() => onOpen('reviews')} />
      <Tile icon={<Video size={18} />} label="Buổi live hôm nay" value={agenda?.liveToday.length} loading={loading}
        sub={nextLive ? `Tiếp theo ${clock(nextLive.at)} · ${nextLive.courseName ?? ''}` : agenda?.liveToday.length ? 'Đã xong các buổi hôm nay' : 'Không có buổi live'}
        onClick={() => onOpen('live')} />
      <Tile icon={<MessageSquare size={18} />} label="Tin nhắn chưa đọc" value={unread ?? undefined} loading={loading && unread === null}
        sub="Từ học viên và quản trị" onClick={() => onOpen('chat')} />
    </section>
  )
}

interface TileProps {
  icon: ReactNode
  label: string
  value: number | undefined
  sub: string
  loading: boolean
  urgent?: boolean
  onClick: () => void
}

function Tile({ icon, label, value, sub, loading, urgent = false, onClick }: TileProps) {
  const pending = (value ?? 0) > 0
  return (
    <button type="button" className={`tov-tile${pending ? ' is-pending' : ''}${urgent ? ' is-urgent' : ''}`} onClick={onClick}>
      <span className="tov-tile-top">
        <span className="tov-tile-icon" aria-hidden="true">{icon}</span>
        <span className="tov-tile-label">{label}</span>
      </span>
      <span className="tov-tile-value">{loading ? '…' : value === undefined ? '—' : <AnimatedNumber value={value} />}</span>
      <span className="tov-tile-sub" title={sub}>{sub}</span>
    </button>
  )
}
