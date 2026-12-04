import { useEffect, useState } from 'react'
import { UserX } from 'lucide-react'
import Button from '../common/Button'
import type { AdminLeaderboardEntry } from '../../types'


const MAX_REASON = 500

export interface ExcludeStudentModalProps {
  student: Pick<AdminLeaderboardEntry, 'userId' | 'fullName'> | null
  busy: boolean
  onConfirm: (reason: string) => void
  onCancel: () => void
}

/** Asks for the reason before taking a student off every leaderboard; the reason is kept for other admins. */
export default function ExcludeStudentModal({ student, busy, onConfirm, onCancel }: ExcludeStudentModalProps) {
  const [reason, setReason] = useState('')

  useEffect(() => { if (student) setReason('') }, [student])

  useEffect(() => {
    if (!student || busy) return
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') onCancel() }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [student, busy, onCancel])

  if (!student) return null
  const trimmed = reason.trim()

  return (
    <div className="cc-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget && !busy) onCancel() }}>
      <section className="cc-modal sm-modal" role="dialog" aria-modal="true" aria-labelledby="lb-exclude-title">
        <header className="cc-modal-header">
          <div>
            <p>LOẠI KHỎI BẢNG XẾP HẠNG</p>
            <h2 id="lb-exclude-title">{student.fullName}</h2>
          </div>
        </header>
        <div className="cc-modal-content">
          <p className="cc-modal-description">
            Học viên sẽ không còn xuất hiện trên bảng xếp hạng toàn hệ thống và không nhận thông báo xếp hạng.
            Bạn có thể đưa họ trở lại trong tab Vận hành.
          </p>
          <div className="tm-field">
            <label className="tm-label" htmlFor="lb-exclude-reason">Lý do <em className="tm-required">*</em></label>
            <textarea
              id="lb-exclude-reason"
              className="tm-input lb-textarea"
              rows={3}
              maxLength={MAX_REASON}
              value={reason}
              onChange={event => setReason(event.target.value)}
              placeholder="Ví dụ: XP tăng bất thường, nghi ngờ gian lận"
            />
            <span className="lb-hint">{reason.length}/{MAX_REASON}</span>
          </div>
        </div>
        <footer className="cc-modal-footer">
          <Button variant="secondary" disabled={busy} onClick={onCancel}>Hủy</Button>
          <Button variant="danger" icon={<UserX size={15} />} disabled={!trimmed} loading={busy} loadingText="Đang xử lý…" onClick={() => onConfirm(trimmed)}>
            Loại khỏi bảng xếp hạng
          </Button>
        </footer>
      </section>
    </div>
  )
}
