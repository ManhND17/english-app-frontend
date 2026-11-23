import { ChevronRight } from 'lucide-react'
import Button from '../common/Button'
import type { Course } from '../../types'
import { formatDate } from '../../utils/format'
import { courseInitials, coursePhase, coursePlanLabel, courseStatusLabel, teacherInitials } from './courseDisplay'

export interface CourseTableRowProps {
  course: Course
  onView: (course: Course) => void
}

/** One course of the list; editing, pausing and deleting happen on the course page (Tổng quan tab). */
export default function CourseTableRow({ course, onView }: CourseTableRowProps) {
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
        {' '}<span className={`cm-level cm-type cm-type--${course.requiredPlan === 'PRO_MAX' ? 'promax' : 'premium'}`} title="Loại khóa học">{coursePlanLabel(course.requiredPlan)}</span>
        {course.maxStudents != null && <small className="cm-capacity" title="Sĩ số tối đa">Tối đa {course.maxStudents} HV</small>}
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
        <span className={`cm-course-status cm-course-status--${(course.status ?? 'DRAFT').toLowerCase()}`}>{courseStatusLabel(course.status)}</span>
        {!course.isActive && (
          <span className="sm-status sm-status--inactive"><i aria-hidden="true" />Tạm ngưng</span>
        )}
      </td>
      <td>
        <div className="sm-actions-wrap">
          <Button variant="ghost" size="sm" icon={<ChevronRight size={15} />} onClick={() => onView(course)}>Mở</Button>
        </div>
      </td>
    </tr>
  )
}
