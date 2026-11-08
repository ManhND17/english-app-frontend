import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import type { Course, UserSummary } from '../../types'
import CourseForm from './CourseForm'

export interface CourseFormModalProps {
  /** null = create a new course */
  course: Course | null
  teachers: UserSummary[]
  onClose: () => void
  onSaved: (course: Course, created: boolean) => void
}

/** Popup dialog for creating or editing a course, sharing fields and validation with CourseForm. */
export default function CourseFormModal({ course, teachers, onClose, onSaved }: CourseFormModalProps) {
  const isEdit = course !== null
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !saving) onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose, saving])

  return (
    <div
      className="cc-modal-backdrop"
      role="presentation"
      onMouseDown={event => {
        if (event.target === event.currentTarget && !saving) onClose()
      }}
    >
      <section className="cc-modal cf-modal" role="dialog" aria-modal="true" aria-labelledby="cf-modal-title">
        <header className="cf-modal-header">
          <h2 id="cf-modal-title">{isEdit ? 'Chỉnh sửa khóa học' : 'Thêm khóa học mới'}</h2>
          <button type="button" className="cc-modal-close" aria-label="Đóng" disabled={saving} onClick={onClose}>
            <X size={18} />
          </button>
        </header>

        <CourseForm
          course={course}
          teachers={teachers}
          mode="modal"
          onCancel={onClose}
          onSavingChange={setSaving}
          onSaved={onSaved}
        />
      </section>
    </div>
  )
}

