import { DragEvent, FormEvent, useEffect, useRef, useState } from 'react'
import { RefreshCw, Save, UploadCloud, X } from 'lucide-react'
import Button from '../common/Button'
import MaterialIcon from './MaterialIcon'
import { FILE_TYPE_LABELS, MATERIAL_ACCEPT, MATERIAL_MAX_BYTES, formatBytes, formatFileSize } from './resourceDisplay'
import { classroomContentService } from '../../services/classroomContentService'
import type { TeachingMaterial } from '../../types'

export interface MaterialFormModalProps {
  courseId: number
  /** null = upload a new material */
  material: TeachingMaterial | null
  onClose: () => void
  onSaved: (material: TeachingMaterial, created: boolean) => void
}

const TITLE_MAX = 300

/** Strip the extension so a picked file gives a readable default title. */
function titleFromFile(name: string) {
  return name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim()
}

export default function MaterialFormModal({ courseId, material, onClose, onSaved }: MaterialFormModalProps) {
  const isEdit = material !== null
  const [title, setTitle] = useState(material?.title ?? '')
  const [file, setFile] = useState<File | null>(null)
  const [dragging, setDragging] = useState(false)
  const [errors, setErrors] = useState<{ title?: string; file?: string }>({})
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape' && !saving) onClose() }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose, saving])

  const pick = (picked?: File | null) => {
    if (!picked) return
    if (picked.size > MATERIAL_MAX_BYTES) { setErrors(current => ({ ...current, file: 'Tệp vượt quá 10 MB.' })); return }
    setFile(picked)
    setErrors(current => ({ ...current, file: undefined }))
    if (!title.trim()) setTitle(titleFromFile(picked.name).slice(0, TITLE_MAX))
  }

  const onDrop = (event: DragEvent) => {
    event.preventDefault()
    setDragging(false)
    pick(event.dataTransfer.files?.[0])
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const next: { title?: string; file?: string } = {}
    if (!title.trim()) next.title = 'Vui lòng nhập tên tài liệu.'
    if (!isEdit && !file) next.file = 'Vui lòng chọn tệp tải lên.'
    setErrors(next)
    if (next.title || next.file) return
    setSaving(true)
    setError('')
    try {
      const trimmed = title.trim()
      const saved = !isEdit
        ? await classroomContentService.uploadMaterial(courseId, trimmed, file as File)
        : file
          ? await classroomContentService.replaceMaterialFile(courseId, material.id, file, trimmed)
          : await classroomContentService.updateMaterial(courseId, material.id, trimmed)
      onSaved(saved, !isEdit)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu tài liệu.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="cc-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget && !saving) onClose() }}>
      <section className="cc-modal rs-modal" role="dialog" aria-modal="true" aria-labelledby="rs-material-form-title">
        <header className="cf-modal-header">
          <h2 id="rs-material-form-title">{isEdit ? 'Chỉnh sửa tài liệu' : 'Tải tài liệu lên'}</h2>
          <button type="button" className="cc-modal-close" aria-label="Đóng" disabled={saving} onClick={onClose}><X size={18} /></button>
        </header>

        <form onSubmit={submit} noValidate>
          <div className="cf-modal-body rs-form scroll-area scroll-area--vertical">
            <div className="cf-field">
              <label htmlFor="rs-material-title-input">Tên tài liệu <span className="cf-required">*</span></label>
              <input id="rs-material-title-input" className={`cf-input${errors.title ? ' cf-input--error' : ''}`} value={title} maxLength={TITLE_MAX} autoFocus disabled={saving} placeholder="Ví dụ: Slide Unit 3 – Travel" onChange={event => { setTitle(event.target.value); setErrors(current => ({ ...current, title: undefined })) }} />
              {errors.title && <span className="cf-error">{errors.title}</span>}
            </div>

            <div className="cf-field">
              <span className="cf-label">{isEdit ? 'Tệp tài liệu' : <>Tệp tải lên <span className="cf-required">*</span></>}</span>

              {isEdit && !file && (
                <div className="rs-current-file">
                  <MaterialIcon fileType={material.fileType} />
                  <span className="rs-current-file-text"><strong>Tệp hiện tại</strong><small>{FILE_TYPE_LABELS[material.fileType]} · {formatFileSize(material.fileSizeKb)}</small></span>
                </div>
              )}

              {file ? (
                <div className="rs-current-file rs-current-file--new">
                  <span className="rs-file-icon" aria-hidden="true"><UploadCloud size={18} /></span>
                  <span className="rs-current-file-text"><strong title={file.name}>{file.name}</strong><small>{formatBytes(file.size)} · {isEdit ? 'sẽ thay thế tệp hiện tại' : 'sẵn sàng tải lên'}</small></span>
                  <Button variant="ghost" size="sm" disabled={saving} onClick={() => setFile(null)}>Bỏ chọn</Button>
                </div>
              ) : (
                <div
                  className={`rs-dropzone${dragging ? ' rs-dropzone--active' : ''}${errors.file ? ' rs-dropzone--error' : ''}`}
                  role="button"
                  tabIndex={0}
                  onClick={() => inputRef.current?.click()}
                  onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); inputRef.current?.click() } }}
                  onDragOver={event => { event.preventDefault(); setDragging(true) }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={onDrop}
                >
                  {isEdit ? <RefreshCw size={22} /> : <UploadCloud size={24} />}
                  <strong>{isEdit ? 'Chọn tệp mới để thay thế' : 'Kéo thả tệp vào đây hoặc bấm để chọn'}</strong>
                  <small>PDF, Word (DOCX), PowerPoint (PPTX), Excel (XLSX), MP3, MP4, JPG, PNG, WEBP · tối đa 10 MB</small>
                </div>
              )}
              <input ref={inputRef} className="as-hidden-input" type="file" accept={MATERIAL_ACCEPT} onChange={event => { pick(event.target.files?.[0]); event.target.value = '' }} />
              {errors.file && <span className="cf-error">{errors.file}</span>}
            </div>

            {error && <div className="cc-modal-error" role="alert">{error}</div>}
          </div>

          <footer className="cc-modal-footer">
            <Button variant="secondary" disabled={saving} onClick={onClose}>Hủy</Button>
            <Button type="submit" variant="primary" icon={isEdit ? <Save size={16} /> : <UploadCloud size={16} />} loading={saving} loadingText={file ? 'Đang tải lên…' : 'Đang lưu…'}>
              {isEdit ? 'Lưu thay đổi' : 'Tải lên'}
            </Button>
          </footer>
        </form>
      </section>
    </div>
  )
}
