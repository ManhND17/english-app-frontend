import { Archive, Send, X } from 'lucide-react'
import Button from '../common/Button'
import type { SkillExerciseSummary } from '../../skillExerciseTypes'

interface Props {
  action: 'PUBLISH' | 'ARCHIVE'
  exercise: SkillExerciseSummary
  busy: boolean
  onConfirm: () => void
  onClose: () => void
}

export default function SkillExerciseActionModal({ action, exercise, busy, onConfirm, onClose }: Props) {
  const publishing = action === 'PUBLISH'
  return (
    <div className="se-modal-backdrop" role="presentation" onMouseDown={event => !busy && event.target === event.currentTarget && onClose()}>
      <section className="se-modal se-modal--confirm" role="dialog" aria-modal="true" aria-labelledby="se-action-title">
        <header className="se-modal-header"><div><p className="se-eyebrow">Xác nhận thay đổi trạng thái</p><h2 id="se-action-title">{publishing ? 'Xuất bản bài luyện?' : 'Ẩn bài luyện?'}</h2></div><Button size="icon" variant="ghost" disabled={busy} onClick={onClose} icon={<X size={18} />} aria-label="Đóng" /></header>
        <div className="se-modal-body"><p className="se-confirm-copy">{publishing ? 'Sau khi xuất bản, học viên có thể nhìn thấy bài này. Nội dung phiên bản đã xuất bản sẽ không được sửa trực tiếp.' : 'Bài sẽ không còn xuất hiện với học viên. Lịch sử và phiên bản nội dung vẫn được giữ lại.'}</p><strong>{exercise.title}</strong></div>
        <footer className="se-modal-footer"><Button variant="secondary" disabled={busy} onClick={onClose}>Hủy</Button><Button variant={publishing ? 'primary' : 'danger'} loading={busy} loadingText={publishing ? 'Đang xuất bản…' : 'Đang ẩn…'} onClick={onConfirm} icon={publishing ? <Send size={16} /> : <Archive size={16} />}>{publishing ? 'Xuất bản' : 'Ẩn bài'}</Button></footer>
      </section>
    </div>
  )
}

