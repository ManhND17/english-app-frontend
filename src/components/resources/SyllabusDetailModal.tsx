import { useEffect } from 'react'
import { CalendarDays, Pencil, Tags, Trash2, X } from 'lucide-react'
import Button from '../common/Button'
import MaterialIcon from './MaterialIcon'
import { FILE_TYPE_LABELS, formatFileSize } from './resourceDisplay'
import type { SyllabusItem, TeachingMaterial } from '../../types'
import { formatDate } from '../../utils/format'
import { optimizedImageUrl } from '../../utils/image'

export interface SyllabusDetailModalProps {
  item: SyllabusItem
  material?: TeachingMaterial
  onClose: () => void
  /** Left out for a read-only viewer (the course's teacher): no edit or delete buttons. */
  onEdit?: (item: SyllabusItem) => void
  onDelete?: (item: SyllabusItem) => void
  onOpenMaterial: (material: TeachingMaterial) => void
}

export default function SyllabusDetailModal({ item, material, onClose, onEdit, onDelete, onOpenMaterial }: SyllabusDetailModalProps) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  return (
    <div className="cc-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}>
      <section className="cc-modal rs-modal" role="dialog" aria-modal="true" aria-labelledby="rs-syllabus-title">
        <header className="rs-modal-header">
          <span className="rs-week rs-week--lg" aria-hidden="true"><small>Tuần</small>{item.weekNumber}</span>
          <div className="rs-modal-heading">
            <h2 id="rs-syllabus-title">{item.title}</h2>
            <span className="rs-meta-line"><CalendarDays size={14} /> {item.scheduledDate ? formatDate(item.scheduledDate) : 'Chưa có ngày học'}</span>
          </div>
          <button type="button" className="cc-modal-close" aria-label="Đóng" onClick={onClose}><X size={18} /></button>
        </header>

        <div className="cf-modal-body rs-detail-body scroll-area scroll-area--vertical">
          {item.description && <p className="rs-description">{item.description}</p>}

          <section className="rs-detail-section">
            <h3>Tài liệu đính kèm</h3>
            {material ? (
              <button type="button" className="rs-current-file rs-current-file--link" onClick={() => onOpenMaterial(material)}>
                <MaterialIcon fileType={material.fileType} />
                <span className="rs-current-file-text"><strong>{material.title}</strong><small>{FILE_TYPE_LABELS[material.fileType]} · {formatFileSize(material.fileSizeKb)} · bấm để xem</small></span>
              </button>
            ) : <p className="cm-muted">Chưa đính kèm tài liệu.</p>}
          </section>

          <section className="rs-detail-section">
            <h3><Tags size={15} /> Chủ đề từ vựng</h3>
            {item.topics && item.topics.length > 0 ? (
              <div className="rs-topic-chips">
                {item.topics.map(topic => (
                  <span key={topic.id} className="rs-topic-chip">
                    {topic.iconUrl ? <img src={optimizedImageUrl(topic.iconUrl, 'thumb')} alt="" width={20} height={20} loading="lazy" decoding="async" /> : <i aria-hidden="true">{(topic.nameVi || topic.nameEn).charAt(0)}</i>}
                    {topic.nameVi || topic.nameEn}
                  </span>
                ))}
              </div>
            ) : <p className="cm-muted">Chưa gắn chủ đề.</p>}
          </section>
        </div>

        {(onEdit || onDelete) && (
          <footer className="cc-modal-footer rs-modal-footer">
            {onDelete && <Button variant="ghost" className="cc-danger-button" icon={<Trash2 size={15} />} onClick={() => onDelete(item)}>Xóa</Button>}
            {onEdit && <Button variant="primary" icon={<Pencil size={15} />} onClick={() => onEdit(item)}>Chỉnh sửa</Button>}
          </footer>
        )}
      </section>
    </div>
  )
}
