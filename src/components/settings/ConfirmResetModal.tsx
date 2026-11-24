import { useEffect } from 'react'
import { RotateCcw, X } from 'lucide-react'
import Button from '../common/Button'

export interface ConfirmResetModalProps {
  isOpen: boolean
  groupTitle: string
  isResetting: boolean
  onConfirm: () => void
  onCancel: () => void
}

export default function ConfirmResetModal({ isOpen, groupTitle, isResetting, onConfirm, onCancel }: ConfirmResetModalProps) {
  useEffect(() => {
    if (!isOpen || isResetting) return
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') onCancel() }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isOpen, isResetting, onCancel])

  if (!isOpen) return null

  return (
    <div
      className="cc-modal-backdrop"
      role="presentation"
      onMouseDown={event => { if (event.target === event.currentTarget && !isResetting) onCancel() }}
    >
      <section className="cc-modal ss-modal" role="dialog" aria-modal="true" aria-labelledby="ss-reset-title">
        <header className="cc-modal-header ss-modal-header">
          <div>
            <p>KHÔI PHỤC CẤU HÌNH</p>
            <h2 id="ss-reset-title">Khôi phục mặc định</h2>
          </div>
          <Button variant="ghost" size="icon" aria-label="Đóng" disabled={isResetting} onClick={onCancel}>
            <X size={18} />
          </Button>
        </header>
        <div className="cc-modal-content">
          <p className="ss-modal-lead">
            Đưa nhóm <strong>{groupTitle}</strong> về giá trị mặc định của hệ thống?
          </p>
          <p className="ss-muted">
            Giá trị bạn đã tùy chỉnh sẽ bị thay thế (vẫn có thể xem lại trong tab Lịch sử thay đổi). XP học viên đã nhận không bị tính lại.
          </p>
        </div>
        <footer className="cc-modal-footer">
          <Button variant="secondary" disabled={isResetting} onClick={onCancel}>Hủy</Button>
          <Button variant="danger" loading={isResetting} loadingText="Đang khôi phục…" icon={<RotateCcw size={15} />} onClick={onConfirm}>
            Khôi phục mặc định
          </Button>
        </footer>
      </section>
    </div>
  )
}
