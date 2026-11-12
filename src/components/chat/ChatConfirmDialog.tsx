import { AlertTriangle, X } from 'lucide-react'
import { ReactNode, useEffect } from 'react'
import Button from '../common/Button'

interface ChatConfirmDialogProps {
  open: boolean
  title: string
  description: ReactNode
  confirmLabel: string
  busy?: boolean
  danger?: boolean
  onConfirm: () => void
  onCancel: () => void
}

export default function ChatConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  busy = false,
  danger = true,
  onConfirm,
  onCancel,
}: ChatConfirmDialogProps) {
  useEffect(() => {
    if (!open || busy) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, busy, onCancel])

  if (!open) return null

  return (
    <div
      className="tm-overlay"
      role="dialog"
      aria-modal="true"
      onClick={e => {
        if (e.target === e.currentTarget && !busy) onCancel()
      }}
    >
      <div className="tm-modal tm-modal-sm">
        <div className="tm-modal-header tm-modal-header--borderless">
          <div className="tm-modal-title-row">
            <div className="tm-icon-danger-bg">
              <AlertTriangle size={20} />
            </div>
            <h2 className="tm-modal-title tm-modal-title--lg">{title}</h2>
          </div>
          <button className="tm-icon-btn tm-modal-close-top" type="button" onClick={onCancel} disabled={busy} aria-label="Đóng">
            <X size={18} />
          </button>
        </div>
        <div className="tm-modal-body">
          <p className="tm-modal-desc">{description}</p>
        </div>
        <div className="tm-modal-footer tm-modal-footer--borderless">
          <Button variant="secondary" onClick={onCancel} disabled={busy}>
            Hủy
          </Button>
          <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm} loading={busy} loadingText="Đang xử lý...">
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  )
}
