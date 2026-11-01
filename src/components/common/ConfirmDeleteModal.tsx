import { AlertTriangle, Trash2, X } from 'lucide-react'
import { ReactNode, useEffect } from 'react'
import Button from './Button'

export interface ConfirmDeleteModalProps {
  isOpen: boolean
  title?: string
  itemName: ReactNode
  isDeleting?: boolean
  onConfirm: () => void
  onCancel: () => void
}

export default function ConfirmDeleteModal({
  isOpen,
  title = 'Xác nhận xóa',
  itemName,
  isDeleting = false,
  onConfirm,
  onCancel
}: ConfirmDeleteModalProps) {
  useEffect(() => {
    if (!isOpen || isDeleting) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, isDeleting, onCancel])

  if (!isOpen) return null

  return (
    <div className="tm-overlay confirm-delete-overlay" role="dialog" aria-modal="true" onClick={e => { if (e.target === e.currentTarget && !isDeleting) onCancel() }}>
      <div className="tm-modal tm-modal-sm">
        <div className="tm-modal-header tm-modal-header--borderless">
          <div className="tm-modal-title-row">
            <div className="tm-icon-danger-bg">
              <AlertTriangle size={20} />
            </div>
            <h2 className="tm-modal-title tm-modal-title--lg">{title}</h2>
          </div>
          <button className="tm-icon-btn tm-modal-close-top" type="button" onClick={onCancel} disabled={isDeleting} aria-label="Đóng">
            <X size={18} />
          </button>
        </div>
        
        <div className="tm-modal-body tm-modal-body--danger">
          <p className="tm-modal-desc">Bạn có chắc chắn muốn xóa <strong>{itemName}</strong>?</p>
          <div className="tm-alert-danger">
            Hành động này không thể hoàn tác.
          </div>
        </div>
        
        <div className="tm-modal-footer tm-modal-footer--borderless">
          <Button variant="secondary" onClick={onCancel} disabled={isDeleting}>
            Hủy
          </Button>
          <Button 
            variant="danger" 
            onClick={onConfirm} 
            loading={isDeleting}
            loadingText="Đang xóa..."
            icon={<Trash2 size={16} />}
          >
            Xóa
          </Button>
        </div>
      </div>
    </div>
  )
}
