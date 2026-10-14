import { useEffect } from 'react'
import { CalendarDays, ClipboardCheck, Clock, Flame, GraduationCap, Mail, Pencil, Star, UserMinus, X, Zap } from 'lucide-react'
import Button from '../common/Button'
import StudentStatusBadge from './StudentStatusBadge'
import StudentLearningOverview from './StudentLearningOverview'
import type { CourseStudentDetail } from '../../types'
import { formatDate, formatNumber } from '../../utils/format'
import { assignmentProgress, formatAverageScore, isStudentActive, studentInitials, studentName, studentUserId } from './studentDisplay'

export interface StudentDetailDrawerProps {
  student: CourseStudentDetail
  courseName?: string
  canManage: boolean
  onClose: () => void
  onEdit: (student: CourseStudentDetail) => void
  onDelete: (student: CourseStudentDetail) => void
}

export default function StudentDetailDrawer({ student, courseName, canManage, onClose, onEdit, onDelete }: StudentDetailDrawerProps) {
  const progress = student.studentProgress
  const assignments = assignmentProgress(student)
  const active = isStudentActive(student)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const stats = [
    { icon: <Star size={16} />, label: 'Điểm trung bình', value: formatAverageScore(student) },
    { icon: <Zap size={16} />, label: 'Tổng XP', value: formatNumber(progress?.totalXp ?? 0) },
    { icon: <Flame size={16} />, label: 'Chuỗi học', value: `${progress?.currentStreak ?? 0} ngày`, hint: `Kỷ lục ${progress?.longestStreak ?? 0} ngày` },
    { icon: <Clock size={16} />, label: 'Thời gian học', value: `${formatNumber(progress?.totalStudyMinutes ?? 0)} phút` },
  ]

  return (
    <div className="sm-drawer-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}>
      <aside className="sm-drawer" role="dialog" aria-modal="true" aria-labelledby="sm-drawer-title">
        <header className="sm-drawer-header">
          <span className="sm-drawer-eyebrow">HỒ SƠ HỌC VIÊN</span>
          <button type="button" className="sm-drawer-close" aria-label="Đóng" onClick={onClose}><X size={18} /></button>
        </header>

        <div className="sm-drawer-body scroll-area scroll-area--vertical">
          <section className="sm-profile">
            <span className="sm-avatar sm-avatar--lg" aria-hidden="true">{studentInitials(student)}</span>
            <div className="sm-profile-info">
              <h2 id="sm-drawer-title">{studentName(student)}</h2>
              <span className="sm-profile-id">Mã học viên HV-{studentUserId(student)}</span>
              <StudentStatusBadge active={active} />
            </div>
          </section>

          <dl className="sm-info-list">
            <div><dt><Mail size={15} /> Email</dt><dd>{student.studentInfo?.email || '—'}</dd></div>
            <div><dt><GraduationCap size={15} /> Khóa học</dt><dd>{courseName || `Khóa #${student.courseId}`}</dd></div>
            <div><dt><CalendarDays size={15} /> Ngày tham gia</dt><dd>{formatDate(student.joinedAt)}</dd></div>
            <div><dt><CalendarDays size={15} /> Hoạt động gần nhất</dt><dd>{formatDate(progress?.lastActivityDate)}</dd></div>
          </dl>

          <section className="sm-drawer-section">
            <div className="sm-drawer-section-head">
              <h3><ClipboardCheck size={16} /> Tiến độ bài tập</h3>
              <strong>{assignments.done}/{assignments.total}</strong>
            </div>
            <div className="sm-progress sm-progress--lg">
              <div className="sm-progress-track"><i style={{ width: `${assignments.percent}%` }} /></div>
              <span>{assignments.percent}%</span>
            </div>
          </section>

          <section className="sm-drawer-section">
            <h3>Kết quả học tập</h3>
            <div className="sm-stat-grid">
              {stats.map(stat => (
                <div key={stat.label} className="sm-stat">
                  <span className="sm-stat-icon">{stat.icon}</span>
                  <span className="sm-stat-label">{stat.label}</span>
                  <strong>{stat.value}</strong>
                  {stat.hint && <small>{stat.hint}</small>}
                </div>
              ))}
            </div>
          </section>

          <StudentLearningOverview studentId={studentUserId(student)} />
        </div>

        {canManage && (
          <footer className="sm-drawer-footer">
            <Button variant="ghost" className="cc-danger-button" icon={<UserMinus size={16} />} onClick={() => onDelete(student)}>Loại khỏi khóa</Button>
            <Button variant="primary" icon={<Pencil size={15} />} onClick={() => onEdit(student)}>Sửa trạng thái</Button>
          </footer>
        )}
      </aside>
    </div>
  )
}
