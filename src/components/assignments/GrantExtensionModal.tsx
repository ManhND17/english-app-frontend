import { FormEvent, useEffect, useState } from 'react'
import { CalendarClock, Save, X } from 'lucide-react'
import Button from '../common/Button'
import DatePicker from '../common/DatePicker'
import { assignmentService } from '../../services/assignmentService'
import type { AssignmentExtension } from '../../types'
import { formatDateTime, fromDateTimeInputValue, toDateTimeInputValue } from '../../utils/format'

export interface GrantExtensionModalProps {
  courseId: number
  assignmentId: number
  assignmentTitle: string
  assignmentDeadline?: string | null
  studentId: number
  studentName: string
  onClose: () => void
  onSuccess: (extension: AssignmentExtension) => void
}

const MAX_EXTENSION_DAYS = 7

export default function GrantExtensionModal({
  courseId,
  assignmentId,
  assignmentTitle,
  assignmentDeadline,
  studentId,
  studentName,
  onClose,
  onSuccess,
}: GrantExtensionModalProps) {
  const defaultDeadline = () => {
    const base = assignmentDeadline ? new Date(assignmentDeadline) : new Date()
    base.setDate(base.getDate() + 3)
    return toDateTimeInputValue(base.toISOString())
  }

  const [deadline, setDeadline] = useState(defaultDeadline)
  const [reason, setReason] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !saving) onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose, saving])

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!deadline) {
      setError('Vui lòng chọn hạn nộp mới.')
      return
    }

    const isoDeadline = fromDateTimeInputValue(deadline)
    if (!isoDeadline) {
      setError('Định dạng thời gian không hợp lệ.')
      return
    }

    if (assignmentDeadline) {
      const orig = new Date(assignmentDeadline).getTime()
      const chosen = new Date(isoDeadline).getTime()
      if (chosen <= orig) {
        setError('Hạn gia hạn phải sau hạn nộp hiện tại của bài tập.')
        return
      }
      const maxAllowed = orig + MAX_EXTENSION_DAYS * 24 * 60 * 60 * 1000
      if (chosen > maxAllowed) {
        setError(`Hạn gia hạn tối đa không quá ${MAX_EXTENSION_DAYS} ngày kể từ hạn gốc.`)
        return
      }
    }

    setSaving(true)
    setError('')
    try {
      const result = await assignmentService.grantExtension(courseId, assignmentId, studentId, {
        requestedDeadline: isoDeadline,
        reason: reason.trim() || undefined,
      })
      onSuccess(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể gia hạn nộp bài.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="cc-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget && !saving) onClose() }}>
      <section className="cc-modal cf-modal" role="dialog" aria-modal="true" aria-labelledby="grant-extension-title">
        <header className="cf-modal-header">
          <div className="as-grade-heading">
            <h2 id="grant-extension-title">Gia hạn nộp bài · {studentName}</h2>
            <span>{assignmentTitle}</span>
          </div>
          <button type="button" className="cc-modal-close" aria-label="Đóng" disabled={saving} onClick={onClose}>
            <X size={18} />
          </button>
        </header>

        <form onSubmit={submit} noValidate>
          <div className="cf-modal-body cf-form">
            <div className="as-grade-meta cf-span-2">
              <span>Hạn hiện tại: <strong>{assignmentDeadline ? formatDateTime(assignmentDeadline) : 'Không giới hạn'}</strong></span>
              <span className="cf-subtext">Tối đa lùi thêm {MAX_EXTENSION_DAYS} ngày</span>
            </div>

            <div className="cf-field cf-span-2">
              <label htmlFor="extension-deadline">
                Hạn nộp mới <span className="cf-required">*</span>
              </label>
              <DatePicker
                id="extension-deadline"
                withTime
                min={assignmentDeadline ? toDateTimeInputValue(assignmentDeadline) : toDateTimeInputValue(new Date().toISOString())}
                value={deadline}
                onChange={setDeadline}
              />
            </div>

            <div className="cf-field cf-span-2">
              <label htmlFor="extension-reason">Lý do gia hạn</label>
              <textarea
                id="extension-reason"
                className="cf-input cf-textarea"
                value={reason}
                maxLength={500}
                disabled={saving}
                placeholder="Ví dụ: Xin nghỉ ốm, gặp sự cố đột xuất..."
                onChange={event => setReason(event.target.value)}
              />
              <span className="cf-counter">{reason.length}/500</span>
            </div>

            {error && <div className="cc-modal-error cf-span-2" role="alert">{error}</div>}
          </div>

          <footer className="cc-modal-footer">
            <Button variant="secondary" disabled={saving} onClick={onClose}>Hủy</Button>
            <Button type="submit" variant="primary" icon={<Save size={16} />} loading={saving} loadingText="Đang lưu…">
              Xác nhận gia hạn
            </Button>
          </footer>
        </form>
      </section>
    </div>
  )
}
