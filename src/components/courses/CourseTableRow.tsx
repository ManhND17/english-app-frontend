import { Eye, Lock, Pencil, Trash2, Unlock } from 'lucide-react'
import Button from '../common/Button'
import type { Course } from '../../types'
import { formatDate } from '../../utils/format'
import { courseInitials, coursePhase, coursePlanLabel, teacherInitials } from './courseDisplay'

export interface CourseTableRowProps {
  course: Course
  canManage: boolean
  onView: (course: Course) => void
  onEdit: (course: Course) => void
  onToggleActive: (course: Course) => void
  onDelete: (course: Course) => void
}

export default function CourseTableRow({ course, canManage, onView, onEdit, onToggleActive, onDelete }: CourseTableRowProps) {
  const phase = coursePhase(course)

  return (
    <tr className={`sm-row${course.isActive ? '' : ' sm-row--inactive'}`}>
      <td>
        <button type="button" className="sm-student-cell" onClick={() => onView(course)} title="Xem chi tiết khóa học">
          <span className="cm-course-tile" aria-hidden="true">{courseInitials(course)}</span>
          <span className="sm-student-meta cm-course-meta">
            <strong title={course.name}>{course.name}</strong>
            <span title={course.description || undefined}>#CRS-{course.id}{course.description ? ` · ${course.description}` : ''}</span>
          </span>
        </button>
      </td>
      <td>
        {course.cefrTarget ? <span className="cm-level">{course.cefrTarget}</span> : <span className="cm-level cm-level--none">—</span>}
        {' '}<span className="cm-level" title="Loại lớp">{coursePlanLabel(course.requiredPlan)}</span>
      </td>
      <td>
        {course.teacher ? (
          <span className="cm-teacher">
            <span className="sm-avatar cm-teacher-avatar-sm" aria-hidden="true">{teacherInitials(course.teacher.fullName)}</span>
            <span className="cm-teacher-name">{course.teacher.fullName}</span>
          </span>
        ) : <span className="cm-muted">Chưa phân công</span>}
      </td>
      <td>
        <div className="cm-schedule">
          <span>{formatDate(course.startDate)} → {formatDate(course.endDate)}</span>
          <small className={`cm-phase cm-phase--${phase.phase}`}>{phase.label}</small>
        </div>
      </td>
      <td>
        <span className={`sm-status ${course.isActive ? 'sm-status--active' : 'sm-status--inactive'}`}>
          <i aria-hidden="true" />{course.isActive ? 'Đang mở' : 'Tạm ngưng'}
        </span>
      </td>
      <td>
        <div className="sm-actions-wrap">
          <Button variant="ghost" size="icon" className="app-btn--sm" title="Xem chi tiết" aria-label="Xem chi tiết" onClick={() => onView(course)}><Eye size={16} /></Button>
          {canManage && (
            <>
              <Button variant="ghost" size="icon" className="app-btn--sm" title="Chỉnh sửa" aria-label="Chỉnh sửa" onClick={() => onEdit(course)}><Pencil size={15} /></Button>
              <Button variant="ghost" size="icon" className="app-btn--sm" title={course.isActive ? 'Tạm ngưng khóa học' : 'Mở lại khóa học'} aria-label={course.isActive ? 'Tạm ngưng khóa học' : 'Mở lại khóa học'} onClick={() => onToggleActive(course)}>
                {course.isActive ? <Lock size={15} /> : <Unlock size={15} />}
              </Button>
              <Button variant="ghost" size="icon" className="app-btn--sm cc-danger-button" title="Xóa khóa học" aria-label="Xóa khóa học" onClick={() => onDelete(course)}><Trash2 size={15} /></Button>
            </>
          )}
        </div>
      </td>
    </tr>
  )
}
