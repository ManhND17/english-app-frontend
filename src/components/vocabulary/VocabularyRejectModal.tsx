import { useEffect, useState } from 'react'
import { XCircle } from 'lucide-react'
import Button from '../common/Button'

const MAX_REASON = 500

interface Props {
  /** Word or "N từ"; null keeps the modal closed. */
  target: string | null
  busy: boolean
  onConfirm: (reason: string) => void
  onCancel: () => void
}

export default function VocabularyRejectModal({ target, busy, onConfirm, onCancel }: Props) {
  const [reason, setReason] = useState('')

  useEffect(() => { if (target) setReason('') }, [target])

  useEffect(() => {
    if (!target || busy) return
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') onCancel() }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [target, busy, onCancel])

  if (!target) return null
  const trimmed = reason.trim()

  return (
    <div className="cc-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget && !busy) onCancel() }}>
      <section className="cc-modal sm-modal" role="dialog" aria-modal="true" aria-labelledby="vr-reject-title">
        <header className="cc-modal-header">
          <div>
            <p>TỪ CHỐI TỪ VỰNG</p>
            <h2 id="vr-reject-title">{target}</h2>
          </div>
        </header>
        <div className="cc-modal-content">
          <p className="cc-modal-description">
            Từ bị từ chối không hiển thị cho học viên. Người soạn thấy lý do, sửa lại rồi gửi duyệt lần nữa.
          </p>
          <div className="tm-field">
            <label className="tm-label" htmlFor="vr-reject-reason">Lý do <em className="tm-required">*</em></label>
            <textarea
              id="vr-reject-reason"
              className="tm-input vr-textarea"
              rows={3}
              maxLength={MAX_REASON}
              value={reason}
              onChange={event => setReason(event.target.value)}
              placeholder="Ví dụ: Nghĩa tiếng Việt chưa đúng với câu ví dụ"
            />
            <span className="vr-hint">{reason.length}/{MAX_REASON}</span>
          </div>
        </div>
        <footer className="cc-modal-footer">
          <Button variant="secondary" disabled={busy} onClick={onCancel}>Hủy</Button>
          <Button variant="danger" icon={<XCircle size={15} />} disabled={!trimmed} loading={busy} loadingText="Đang xử lý…" onClick={() => onConfirm(trimmed)}>
            Từ chối
          </Button>
        </footer>
      </section>
    </div>
  )
}
