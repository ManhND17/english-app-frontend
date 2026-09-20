import { Eye, Trash2 } from 'lucide-react'
import type { CourseStudentDetail } from '../../types'

export interface StudentTableRowProps {
  item: CourseStudentDetail
  courseName?: string
  canManage: boolean
  onView: (student: CourseStudentDetail) => void
  onDelete: (student: CourseStudentDetail) => void
}

export default function StudentTableRow({
  item,
  courseName,
  canManage,
  onView,
  onDelete,
}: StudentTableRowProps) {
  const info = item.studentInfo
  const progress = item.studentProgress
  const studentName = info?.fullName || `Học viên #${item.id}`
  const initial = studentName.charAt(0).toUpperCase()
  const isStudentActive = item.status === 'ACTIVE' || (item.status as string) !== 'INACTIVE'

  return (
    <tr className="cm-tr">
      <td>
        <span className="cm-code-badge">#{info?.id || item.id}</span>
      </td>
      <td>
        <div className="cm-teacher-cell">
          <div className="cm-teacher-avatar">{initial}</div>
          <button type="button" className="sm-student-name sm-student-name--link" onClick={() => onView(item)}>{studentName}</button>
        </div>
      </td>
      <td>
        <span className="sm-student-email">{info?.email || '—'}</span>
      </td>
      <td>
        <span className="sm-student-course">
          {courseName || `Khóa #${item.courseId}`}
        </span>
      </td>
      <td>
        <span className="sm-student-date">
          {item.joinedAt ? new Date(item.joinedAt).toLocaleDateString('vi-VN') : '—'}
        </span>
      </td>
      <td>
        <span className="sm-student-progress">
          {progress?.completedAssignments ?? 0} / {progress?.totalAssignments ?? 0}
        </span>
      </td>
      <td>
        <span className="cm-cefr-badge cm-cefr-b1">
          {progress?.averageScore != null ? Number(progress.averageScore).toFixed(1) : '—'}
        </span>
      </td>
      <td>
        {isStudentActive ? (
          <span className="badge-vocab-published">Hoạt động</span>
        ) : (
          <span className="badge-vocab-draft">Tạm ngưng</span>
        )}
      </td>
      <td className="sm-cell-center">
        <div className="users-row-actions sm-actions-wrap">
          <button
            type="button"
            className="users-action-icon-btn"
            title="Xem chi tiết học viên"
            onClick={() => onView(item)}
          >
            <Eye size={15} />
          </button>
          {canManage && (
            <button
              type="button"
              className="users-action-icon-btn danger"
              title="Loại khỏi khóa học"
              onClick={() => onDelete(item)}
            >
              <Trash2 size={15} />
            </button>
          )}
        </div>
      </td>
    </tr>
  )
}
