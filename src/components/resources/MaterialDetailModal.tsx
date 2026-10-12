import { useEffect, useState } from 'react'
import { Download, ExternalLink, Pencil, Trash2, X } from 'lucide-react'
import Button from '../common/Button'
import MaterialIcon from './MaterialIcon'
import { FILE_TYPE_LABELS, formatFileSize, previewKind, saveBlob } from './resourceDisplay'
import { classroomContentService } from '../../services/classroomContentService'
import { toast } from '../../lib/toast'
import type { TeachingMaterial } from '../../types'
import { formatDateTime } from '../../utils/format'

export interface MaterialDetailModalProps {
  courseId: number
  material: TeachingMaterial
  onClose: () => void
  onEdit: (material: TeachingMaterial) => void
  onDelete: (material: TeachingMaterial) => void
}

export default function MaterialDetailModal({ courseId, material, onClose, onEdit, onDelete }: MaterialDetailModalProps) {
  const kind = previewKind(material.fileType)
  const [previewUrl, setPreviewUrl] = useState('')
  const [previewError, setPreviewError] = useState('')
  const [downloading, setDownloading] = useState(false)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  useEffect(() => {
    if (kind === 'none') return
    let cancelled = false
    let url = ''
    setPreviewUrl('')
    setPreviewError('')
    classroomContentService.fetchMaterialFile(courseId, material.id, 'view')
      .then(blob => { if (cancelled) return; url = URL.createObjectURL(blob); setPreviewUrl(url) })
      .catch(err => { if (!cancelled) setPreviewError(err instanceof Error ? err.message : 'Không thể tải bản xem trước.') })
    return () => { cancelled = true; if (url) URL.revokeObjectURL(url) }
  }, [courseId, kind, material.id, material.fileUrl])

  const download = async () => {
    setDownloading(true)
    try {
      saveBlob(await classroomContentService.fetchMaterialFile(courseId, material.id, 'download'), material.title)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể tải tài liệu.')
    } finally {
      setDownloading(false)
    }
  }

  return (
    <div className="cc-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}>
      <section className="cc-modal rs-modal rs-modal--wide" role="dialog" aria-modal="true" aria-labelledby="rs-material-title">
        <header className="rs-modal-header">
          <MaterialIcon fileType={material.fileType} large />
          <div className="rs-modal-heading">
            <h2 id="rs-material-title">{material.title}</h2>
            <span className="rs-meta-line">{FILE_TYPE_LABELS[material.fileType]} · {formatFileSize(material.fileSizeKb)} · Cập nhật {formatDateTime(material.updatedAt || material.uploadedAt)}</span>
          </div>
          <button type="button" className="cc-modal-close" aria-label="Đóng" onClick={onClose}><X size={18} /></button>
        </header>

        <div className="rs-preview">
          {kind === 'none' ? (
            <div className="rs-preview-empty"><MaterialIcon fileType={material.fileType} large /><span>Không xem trước được tệp {FILE_TYPE_LABELS[material.fileType]}. Hãy tải về để mở.</span></div>
          ) : previewError ? (
            <div className="rs-preview-empty"><span>{previewError}</span></div>
          ) : !previewUrl ? (
            <div className="rs-preview-empty"><span>Đang tải bản xem trước…</span></div>
          ) : kind === 'pdf' ? (
            <iframe className="rs-preview-frame" src={previewUrl} title={material.title} />
          ) : kind === 'video' ? (
            <video className="rs-preview-media" src={previewUrl} controls />
          ) : kind === 'audio' ? (
            <div className="rs-preview-empty"><audio src={previewUrl} controls /></div>
          ) : (
            <img className="rs-preview-media" src={previewUrl} alt={material.title} />
          )}
        </div>

        <footer className="cc-modal-footer rs-modal-footer">
          <Button variant="ghost" className="cc-danger-button" icon={<Trash2 size={15} />} onClick={() => onDelete(material)}>Xóa</Button>
          <span className="rs-footer-actions">
            {previewUrl && <Button variant="outline" icon={<ExternalLink size={15} />} onClick={() => window.open(previewUrl, '_blank', 'noopener')}>Mở tab mới</Button>}
            <Button variant="outline" icon={<Download size={15} />} loading={downloading} loadingText="Đang tải…" onClick={() => void download()}>Tải về</Button>
            <Button variant="primary" icon={<Pencil size={15} />} onClick={() => onEdit(material)}>Chỉnh sửa</Button>
          </span>
        </footer>
      </section>
    </div>
  )
}
