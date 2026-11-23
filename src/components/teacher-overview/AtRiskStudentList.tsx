import { MessageSquare } from 'lucide-react'
import type { AtRiskReason, AtRiskStudent, RiskSignal } from '../../services/teacherDashboardInsightsService'
import { dayMonth, initials, parseLocalDate } from '../../utils/teacherOverview'
import PanelEmpty from './PanelEmpty'
import PanelSkeleton from './PanelSkeleton'

interface Props {
  students: AtRiskStudent[]
  loading: boolean
  onOpen: (student: AtRiskStudent) => void
  onMessage: (student: AtRiskStudent) => void
}

const REASON_LABELS: Record<AtRiskReason, string> = {
  NO_PLAN: 'Hết gói',
  INACTIVE: 'Ít hoạt động',
  LATE_SUBMISSIONS: 'Nộp trễ',
  LOW_SCORE: 'Điểm thấp',
}
const REASON_TONES: Record<AtRiskReason, string> = { NO_PLAN: 'gray', INACTIVE: 'amber', LATE_SUBMISSIONS: 'red', LOW_SCORE: 'red' }

function detail(signal: RiskSignal) {
  switch (signal.reason) {
    case 'NO_PLAN': return 'Gói hiện tại không còn bao gồm khóa học này'
    case 'INACTIVE': return `Không học ${signal.value} ngày`
    case 'LATE_SUBMISSIONS': return `${signal.value} bài nộp trễ hoặc chưa nộp (30 ngày)`
    case 'LOW_SCORE': return `Điểm TB ${signal.value}/100 (30 ngày)`
  }
}

export default function AtRiskStudentList({ students, loading, onOpen, onMessage }: Props) {
  if (loading) return <PanelSkeleton rows={4} />
  if (students.length === 0) return <PanelEmpty text="Tất cả học viên đang theo kịp tiến độ." />

  return (
    <ul className="ov-list">
      {students.map(student => {
        const reasons = student.reasons.filter((signal, index, all) => all.findIndex(other => other.reason === signal.reason) === index)
        const courses = new Set(student.reasons.map(signal => signal.courseId)).size
        const title = student.reasons.map(signal => `${detail(signal)}${courses > 1 ? ` — ${signal.courseName}` : ''}`).join('\n')
        return (
          <li key={student.studentId} className="tov-risk">
            <button type="button" className="ov-row" title={title} onClick={() => onOpen(student)}>
              <span className="td-avatar" aria-hidden="true">{initials(student.fullName)}</span>
              <span className="ov-row-main">
                <strong>{student.fullName}</strong>
                <small>
                  {student.reasons.map(detail)[0]}
                  {' · '}
                  {student.lastActiveOn ? `Học gần nhất ${dayMonth(parseLocalDate(student.lastActiveOn))}` : 'Chưa từng học'}
                </small>
              </span>
              <span className="tov-risk-chips">
                {reasons.map(signal => (
                  <span key={signal.reason} className={`ov-chip ov-chip--${REASON_TONES[signal.reason]}`}>{REASON_LABELS[signal.reason]}</span>
                ))}
              </span>
            </button>
            <button type="button" className="tov-icon-btn" aria-label={`Nhắn tin cho ${student.fullName}`} title="Nhắn tin"
              onClick={() => onMessage(student)}>
              <MessageSquare size={16} />
            </button>
          </li>
        )
      })}
    </ul>
  )
}
