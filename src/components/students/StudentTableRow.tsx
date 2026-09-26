import { Eye, Pencil, UserMinus } from 'lucide-react'
import Button from '../common/Button'
import StudentStatusBadge from './StudentStatusBadge'
import type { CourseStudentDetail } from '../../types'
import { formatDate } from '../../utils/format'
import { assignmentProgress, formatAverageScore, isStudentActive, studentInitials, studentName } from './studentDisplay'

export interface StudentTableRowProps {
  item: CourseStudentDetail
  canManage: boolean
  onView: (student: CourseStudentDetail) => void
  onEdit: (student: CourseStudentDetail) => void
  onDelete: (student: CourseStudentDetail) => void
}

export default function StudentTableRow({ item, canManage, onView, onEdit, onDelete }: StudentTableRowProps) {
  const progress = assignmentProgress(item)
  const active = isStudentActive(item)

  return (
    <tr className={`sm-row${active ? '' : ' sm-row--inactive'}`}>
      <td>
        <button type="button" className="sm-student-cell" onClick={() => onView(item)} title="Xem chi tiết học viên">
          <span className="sm-avatar" aria-hidden="true">{studentInitials(item)}</span>
          <span className="sm-student-meta">
            <strong>{studentName(item)}</strong>
            <span>{item.studentInfo?.email || '—'}</span>
          </span>
        </button>
      </td>
      <td className="sm-student-date">{formatDate(item.joinedAt)}</td>
      <td>
        <div className="sm-progress" title={`${progress.done}/${progress.total} bài tập`}>
          <div className="sm-progress-track"><i style={{ width: `${progress.percent}%` }} /></div>
          <span>{progress.done}/{progress.total}</span>
        </div>
      </td>
      <td className="sm-score">{formatAverageScore(item)}</td>
      <td><StudentStatusBadge active={active} /></td>
      <td>
        <div className="sm-actions-wrap">
          <Button variant="ghost" size="icon" className="app-btn--sm" title="Xem chi tiết" aria-label="Xem chi tiết" onClick={() => onView(item)}><Eye size={16} /></Button>
          {canManage && (
            <>
              <Button variant="ghost" size="icon" className="app-btn--sm" title="Sửa trạng thái" aria-label="Sửa trạng thái" onClick={() => onEdit(item)}><Pencil size={15} /></Button>
              <Button variant="ghost" size="icon" className="app-btn--sm cc-danger-button" title="Loại khỏi khóa học" aria-label="Loại khỏi khóa học" onClick={() => onDelete(item)}><UserMinus size={16} /></Button>
            </>
          )}
        </div>
      </td>
    </tr>
  )
}
