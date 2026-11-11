import { useEffect } from 'react'
import { RotateCcw, X } from 'lucide-react'
import Button from '../common/Button'

interface Props {
  isOpen: boolean
  groupTitle: string
  isResetting: boolean
  onConfirm: () => void
  onCancel: () => void
}

export default function ConfirmResetModal({ isOpen, groupTitle, isResetting, onConfirm, onCancel }: Props) {
  useEffect(() => {
    if (!isOpen || isResetting) return
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') onCancel() }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isOpen, isResetting, onCancel])

  if (!isOpen) return null

  return (
    <div className="cc-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget && !isResetting) onCancel() }}>
      <section className="cc-modal cf-modal ss-modal" role="dialog" aria-modal="true" aria-labelledby="ss-reset-title">
        <header className="cf-modal-header">
          <h2 id="ss-reset-title">Khôi phục mặc định</h2>
          <button type="button" className="cc-modal-close" aria-label="Đóng" disabled={isResetting} onClick={onCancel}><X size={18} /></button>
        </header>
        <div className="cf-modal-body">
          <p>Đưa nhóm <strong>{groupTitle}</strong> về giá trị mặc định của hệ thống?</p>
          <p className="ss-muted">Giá trị bạn đã tùy chỉnh sẽ mất (vẫn xem được trong lịch sử). XP đã nhận không bị tính lại.</p>
        </div>
        <footer className="cc-modal-footer">
          <Button variant="secondary" disabled={isResetting} onClick={onCancel}>Hủy</Button>
          <Button variant="danger" loading={isResetting} loadingText="Đang khôi phục…" icon={<RotateCcw size={16} />} onClick={onConfirm}>Khôi phục</Button>
        </footer>
      </section>
    </div>
  )
}
