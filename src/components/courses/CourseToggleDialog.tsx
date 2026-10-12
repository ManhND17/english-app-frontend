import { Lock, Unlock } from 'lucide-react'
import Button from '../common/Button'
import type { Course } from '../../types'

export interface CourseToggleDialogProps {
  course: Course | null
  busy: boolean
  onConfirm: () => void
  onCancel: () => void
}

/** Confirmation before suspending or re-opening a course. */
export default function CourseToggleDialog({ course, busy, onConfirm, onCancel }: CourseToggleDialogProps) {
  if (!course) return null
  const deactivate = course.isActive
  return (
    <div className="cc-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget && !busy) onCancel() }}>
      <section className="cc-modal sm-modal" role="dialog" aria-modal="true" aria-labelledby="cm-toggle-title">
        <header className="cc-modal-header">
          <div>
            <p>{deactivate ? 'TẠM NGƯNG' : 'MỞ LẠI'}</p>
            <h2 id="cm-toggle-title">{course.name}</h2>
          </div>
        </header>
        <div className="cc-modal-content">
          <p className="cc-modal-description">
            {deactivate
              ? 'Khóa học sẽ bị ẩn và không thể ghi danh học viên mới. Khóa học đang có học viên thì không thể tạm ngưng.'
              : 'Khóa học sẽ mở lại cho giáo viên và học viên truy cập.'}
          </p>
        </div>
        <footer className="cc-modal-footer">
          <Button variant="secondary" disabled={busy} onClick={onCancel}>Hủy</Button>
          <Button variant="primary" icon={deactivate ? <Lock size={15} /> : <Unlock size={15} />} loading={busy} loadingText="Đang cập nhật…" onClick={onConfirm}>
            {deactivate ? 'Tạm ngưng' : 'Mở lại'}
          </Button>
        </footer>
      </section>
    </div>
  )
}
