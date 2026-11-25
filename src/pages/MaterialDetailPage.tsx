import { useEffect, useState } from 'react'
import { canChangeItem } from '../lib/currentUser'
import { ArrowLeft, Bot, Download, Pencil, Trash2 } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import Button from '../components/common/Button'
import ConfirmDeleteModal from '../components/common/ConfirmDeleteModal'
import MessageComponent from '../components/MessageComponent'
import MaterialFormModal from '../components/resources/MaterialFormModal'
import MaterialIcon from '../components/resources/MaterialIcon'
import { FILE_TYPE_LABELS, formatFileSize, officeViewerUrl, previewKind, saveBlob } from '../components/resources/resourceDisplay'
import { classroomContentService } from '../services/classroomContentService'
import { toast } from '../lib/toast'
import type { TeachingMaterial } from '../types'
import { formatDateTime } from '../utils/format'

/** One course material on its own page: preview, download, edit and delete. */
/** One material of a course. Admins change any; the course's teacher changes only the materials they uploaded. */
export default function MaterialDetailPage({ courseId, materialId, role }: { courseId: number; materialId: number; role: 'ADMIN' | 'TEACHER' }) {
  const location = useLocation()
  const navigate = useNavigate()
  // The list passes the material in the route state; a reload or a pasted link fetches it.
  const passed = (location.state as { material?: TeachingMaterial } | null)?.material
  const [material, setMaterial] = useState<TeachingMaterial | null>(passed?.id === materialId ? passed : null)
  const [loading, setLoading] = useState(!material)
  const [loadError, setLoadError] = useState('')
  const [previewUrl, setPreviewUrl] = useState('')
  const [previewError, setPreviewError] = useState('')
  const [downloading, setDownloading] = useState(false)
  const [editing, setEditing] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  const backToList = () => navigate(`/courses/${courseId}/materials`)

  useEffect(() => {
    if (material) return
    let cancelled = false
    classroomContentService.listMaterials(courseId)
      .then(list => {
        if (cancelled) return
        const found = list.find(item => item.id === materialId)
        if (found) setMaterial(found)
        else setLoadError('Không tìm thấy tài liệu.')
      })
      .catch(err => { if (!cancelled) setLoadError(err instanceof Error ? err.message : 'Không thể tải tài liệu.') })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [courseId, material, materialId])

  const kind = material ? previewKind(material.fileType) : 'none'
  const officeUrl = material && kind === 'office' ? officeViewerUrl(material) : null

  // Office files are fetched by Microsoft's viewer, not through /view.
  useEffect(() => {
    if (!material || kind === 'none' || kind === 'office') return
    let cancelled = false
    let url = ''
    setPreviewUrl('')
    setPreviewError('')
    classroomContentService.fetchMaterialFile(courseId, material.id, 'view')
      .then(blob => { if (cancelled) return; url = URL.createObjectURL(blob); setPreviewUrl(url) })
      .catch(err => { if (!cancelled) setPreviewError(err instanceof Error ? err.message : 'Không thể tải bản xem trước.') })
    return () => { cancelled = true; if (url) URL.revokeObjectURL(url) }
  }, [courseId, kind, material?.id, material?.fileUrl])

  const download = async () => {
    if (!material) return
    setDownloading(true)
    try {
      saveBlob(await classroomContentService.fetchMaterialFile(courseId, material.id, 'download'), material.title)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể tải tài liệu.')
    } finally {
      setDownloading(false)
    }
  }

  const confirmDelete = async () => {
    if (!material) return
    setIsDeleting(true)
    try {
      await classroomContentService.removeMaterial(courseId, material.id)
      toast.success(`Đã xóa "${material.title}".`)
      backToList()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể xóa tài liệu.')
      setIsDeleting(false)
      setConfirmingDelete(false)
    }
  }

  const backButton = <Button variant="ghost" icon={<ArrowLeft size={15} />} onClick={backToList}>Danh sách tài liệu</Button>

  if (loading && !material) return <div className="rs-page"><div className="rs-page-nav">{backButton}</div><div className="cc-loading">Đang tải tài liệu…</div></div>
  if (!material) return <div className="rs-page"><div className="rs-page-nav">{backButton}</div><MessageComponent inline type="error" message={loadError || 'Không tìm thấy tài liệu.'} /></div>

  return (
    <div className="rs-page">
      <section className="sm-card rs-viewer">
        <header className="rs-viewer-header">
          <Button variant="outline" size="icon" title="Danh sách tài liệu" aria-label="Danh sách tài liệu" onClick={backToList}><ArrowLeft size={16} /></Button>
          <MaterialIcon fileType={material.fileType} />
          <div className="rs-modal-heading">
            <h2>{material.title}</h2>
            <span className="rs-meta-line">{FILE_TYPE_LABELS[material.fileType]} · {formatFileSize(material.fileSizeKb)} · Cập nhật {formatDateTime(material.updatedAt || material.uploadedAt)}</span>
          </div>
          <span className="rs-footer-actions rs-viewer-actions">
            {material.aiStatus === 'READY' && (
              <Button variant="outline" icon={<Bot size={15} />} onClick={() => navigate(`/tutor?materialId=${material.id}`)}>Hỏi AI về tài liệu này</Button>
            )}
            {(material.aiStatus === 'PENDING' || material.aiStatus === 'PROCESSING') && (
              <Button variant="outline" icon={<Bot size={15} />} disabled title="Tài liệu mới tải lên sẵn sàng sau khoảng 1 phút">Đang xử lý tài liệu</Button>
            )}
            {material.aiStatus === 'NO_TEXT' && (
              <Button variant="outline" icon={<Bot size={15} />} disabled title="Tài liệu dạng ảnh scan, gia sư AI không đọc được chữ">Không đọc được chữ</Button>
            )}
            <Button variant="outline" icon={<Download size={15} />} loading={downloading} loadingText="Đang tải…" onClick={() => void download()}>Tải về</Button>
            {canChangeItem(role, material.teacherId) && <Button variant="outline" icon={<Pencil size={15} />} onClick={() => setEditing(true)}>Chỉnh sửa</Button>}
            {canChangeItem(role, material.teacherId) && <Button variant="ghost" className="cc-danger-button" icon={<Trash2 size={15} />} onClick={() => setConfirmingDelete(true)}>Xóa</Button>}
          </span>
        </header>

        <div className="rs-preview rs-preview--page">
          {kind === 'none' ? (
            <div className="rs-preview-empty"><MaterialIcon fileType={material.fileType} large /><span>Không xem trước được tệp {FILE_TYPE_LABELS[material.fileType]}. Hãy tải về để mở.</span></div>
          ) : kind === 'office' ? (
            officeUrl ? (
              <iframe className="rs-preview-frame" src={officeUrl} title={material.title} />
            ) : (
              <div className="rs-preview-empty"><MaterialIcon fileType={material.fileType} large /><span>Tệp {FILE_TYPE_LABELS[material.fileType]} quá lớn để xem trước ({material.fileType === 'XLSX' ? 'tối đa 5 MB' : 'tối đa 10 MB'}). Hãy tải về để mở.</span></div>
            )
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
        {/* The viewer is Microsoft's page: when it cannot open the file it says so inside the frame, not to us. */}
        {officeUrl && <p className="rs-viewer-note">Bản xem trước do Microsoft Office Online hiển thị. Nếu không hiện nội dung, hãy bấm Tải về để mở bằng máy.</p>}
      </section>

      {editing && (
        <MaterialFormModal
          courseId={courseId}
          material={material}
          onClose={() => setEditing(false)}
          onSaved={saved => { setEditing(false); setMaterial(saved); toast.success(`Đã cập nhật "${saved.title}".`) }}
        />
      )}

      <ConfirmDeleteModal
        isOpen={confirmingDelete}
        title="Xóa tài liệu"
        itemName={material.title}
        isDeleting={isDeleting}
        onConfirm={() => void confirmDelete()}
        onCancel={() => { if (!isDeleting) setConfirmingDelete(false) }}
      />
    </div>
  )
}
