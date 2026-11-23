import { FormEvent, useEffect, useState } from 'react'
import { PauseCircle, PlayCircle, Save, X } from 'lucide-react'
import Button from '../common/Button'
import { courseService } from '../../services/courseService'
import type { CourseStudentDetail, CourseStudentStatus } from '../../types'
import { isStudentActive, studentName, studentUserId } from './studentDisplay'

export interface EditStudentStatusModalProps {
  student: CourseStudentDetail
  courseId: number
  onClose: () => void
  onSaved: (status: CourseStudentStatus) => void
}

const options: Array<{ value: CourseStudentStatus; title: string; description: string; icon: JSX.Element }> = [
  { value: 'ACTIVE', title: 'Đang học', description: 'Học viên xem được tài liệu, lộ trình và nhận bài tập của khóa. Chỉ kích hoạt được khi gói của học viên đủ cho loại khóa học.', icon: <PlayCircle size={18} /> },
  { value: 'INACTIVE', title: 'Tạm ngưng', description: 'Giữ lại lịch sử học tập nhưng tạm khóa quyền truy cập khóa học. Hệ thống cũng tự chuyển sang trạng thái này khi gói của học viên hết hạn.', icon: <PauseCircle size={18} /> },
]

export default function EditStudentStatusModal({ student, courseId, onClose, onSaved }: EditStudentStatusModalProps) {
  const initial: CourseStudentStatus = isStudentActive(student) ? 'ACTIVE' : 'INACTIVE'
  const [status, setStatus] = useState<CourseStudentStatus>(initial)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape' && !saving) onClose() }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose, saving])

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (status === initial) { onClose(); return }
    setSaving(true)
    setError('')
    try {
      await courseService.updateStudentStatus(courseId, studentUserId(student), status)
      onSaved(status)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể cập nhật trạng thái học viên.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="cc-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget && !saving) onClose() }}>
      <section className="cc-modal sm-modal" role="dialog" aria-modal="true" aria-labelledby="sm-edit-title">
        <header className="cc-modal-header">
          <div>
            <p>CHỈNH SỬA</p>
            <h2 id="sm-edit-title">{studentName(student)}</h2>
          </div>
          <button type="button" className="cc-modal-close" aria-label="Đóng" disabled={saving} onClick={onClose}><X size={18} /></button>
        </header>

        <form className="cc-modal-form" onSubmit={submit}>
          <div className="cc-modal-content">
            <fieldset className="sm-status-options">
              <legend>Trạng thái trong khóa học</legend>
              {options.map(option => (
                <label key={option.value} className={`sm-status-option${status === option.value ? ' sm-status-option--selected' : ''}`}>
                  <input type="radio" name="student-status" value={option.value} checked={status === option.value} disabled={saving} onChange={() => setStatus(option.value)} />
                  <span className="sm-status-option-icon">{option.icon}</span>
                  <span className="sm-status-option-text">
                    <strong>{option.title}</strong>
                    <small>{option.description}</small>
                  </span>
                </label>
              ))}
            </fieldset>
            {error && <div className="cc-modal-error as-grade-error" role="alert">{error}</div>}
          </div>

          <footer className="cc-modal-footer">
            <Button variant="secondary" disabled={saving} onClick={onClose}>Hủy</Button>
            <Button type="submit" variant="primary" icon={<Save size={16} />} loading={saving} loadingText="Đang lưu…">Lưu thay đổi</Button>
          </footer>
        </form>
      </section>
    </div>
  )
}
