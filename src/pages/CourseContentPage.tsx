import { FormEvent, useEffect, useMemo, useState } from 'react'
import { ArrowLeft, ExternalLink, FileText, Save, Upload } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import Button from '../components/common/Button'
import MessageComponent from '../components/MessageComponent'
import { classroomContentService } from '../services/classroomContentService'
import { topicService } from '../services/topicService'
import type { SyllabusItem, SyllabusItemPayload, TeachingMaterial, Topic } from '../types'
import { optimizedImageUrl } from '../utils/image'

type ContentKind = 'materials' | 'syllabus'
const emptySyllabus: SyllabusItemPayload = { weekNumber: 1, title: '', description: '', scheduledDate: '', materialId: undefined, sortOrder: 0, topicIds: [] }

export default function CourseContentPage({ kind, action, courseId, targetId }: { kind: ContentKind; action: 'new' | 'edit' | 'view'; courseId: number; targetId?: number }) {
  const location = useLocation()
  const navigate = useNavigate()
  const courseName = (location.state as { courseName?: string } | null)?.courseName || `Khóa học CRS-${courseId}`
  const [materials, setMaterials] = useState<TeachingMaterial[]>([])
  const [items, setItems] = useState<SyllabusItem[]>([])
  const [topics, setTopics] = useState<Topic[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [materialTitle, setMaterialTitle] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [syllabus, setSyllabus] = useState<SyllabusItemPayload>(emptySyllabus)
  const material = useMemo(() => materials.find(entry => entry.id === targetId), [materials, targetId])
  const item = useMemo(() => items.find(entry => entry.id === targetId), [items, targetId])
  const listUrl = `/resources?courseId=${courseId}&tab=${kind}`

  useEffect(() => {
    if (!Number.isInteger(courseId) || courseId <= 0) { setError('Mã khóa học không hợp lệ.'); setLoading(false); return }
    void (async () => {
      try {
        const materialResult = await classroomContentService.listMaterials(courseId)
        setMaterials(materialResult)
        if (kind === 'syllabus') {
          const [syllabusResult, topicResult] = await Promise.all([classroomContentService.listSyllabus(courseId, { size: 100 }), topicService.list({ size: 100 })])
          setItems(syllabusResult.content || [])
          setTopics(topicResult.content || [])
        }
      } catch (err) { setError(err instanceof Error ? err.message : 'Không thể tải nội dung.') } finally { setLoading(false) }
    })()
  }, [courseId, kind])

  useEffect(() => {
    if (action !== 'edit') return
    if (kind === 'materials' && material) setMaterialTitle(material.title)
    if (kind === 'syllabus' && item) setSyllabus({ weekNumber: item.weekNumber, title: item.title, description: item.description || '', scheduledDate: item.scheduledDate || '', materialId: item.materialId, sortOrder: item.sortOrder, topicIds: item.topics?.map(topic => topic.id) || [] })
  }, [action, item, kind, material])

  useEffect(() => {
    if (kind === 'syllabus' && action === 'new' && syllabus.sortOrder === 0) {
      setSyllabus(current => ({ ...current, sortOrder: current.weekNumber }))
    }
  }, [action, kind, syllabus.sortOrder, syllabus.weekNumber])

  useEffect(() => {
    document.querySelectorAll<HTMLLabelElement>('.cc-form label').forEach(label => {
      const textNode = Array.from(label.childNodes).find(node => node.nodeType === Node.TEXT_NODE && /\*\s*$/.test(node.textContent || ''))
      if (!textNode) return
      const caption = document.createElement('span')
      caption.className = 'cc-label-caption'
      caption.textContent = (textNode.textContent || '').replace(/\s*\*\s*$/, ' ')
      const mark = document.createElement('span')
      mark.className = 'cc-required'
      mark.textContent = '*'
      caption.append(mark)
      textNode.replaceWith(caption)
    })
  }, [action, kind, syllabus.title, syllabus.weekNumber])

  const submitMaterial = async (event: FormEvent) => {
    event.preventDefault()
    if (!materialTitle.trim() || (action === 'new' && !file)) { setError('Hãy nhập tên và chọn tệp tài liệu.'); return }
    setSaving(true); setError('')
    try {
      if (action === 'new' && file) await classroomContentService.uploadMaterial(courseId, materialTitle.trim(), file)
      else if (targetId) await classroomContentService.updateMaterial(courseId, targetId, materialTitle.trim())
      navigate(listUrl)
    } catch (err) { setError(err instanceof Error ? err.message : 'Không thể lưu tài liệu.') } finally { setSaving(false) }
  }
  const submitSyllabus = async (event: FormEvent) => {
    event.preventDefault()
    if (!syllabus.title.trim() || syllabus.weekNumber < 1) { setError('Hãy nhập tiêu đề và tuần học hợp lệ.'); return }
    setSaving(true); setError('')
    try {
      const payload = { ...syllabus, title: syllabus.title.trim(), description: syllabus.description?.trim() || undefined, scheduledDate: syllabus.scheduledDate || undefined, materialId: syllabus.materialId || undefined }
      if (action === 'new') await classroomContentService.createSyllabus(courseId, payload)
      else if (targetId) await classroomContentService.updateSyllabus(courseId, targetId, payload)
      navigate(listUrl)
    } catch (err) { setError(err instanceof Error ? err.message : 'Không thể lưu bài học.') } finally { setSaving(false) }
  }

  if (loading) return <div className="cc-loading">Đang tải dữ liệu…</div>
  if (action === 'edit' && !(kind === 'materials' ? material : item)) return <div className="cc-page"><MessageComponent inline type="error" message="Không tìm thấy nội dung cần chỉnh sửa." /><Button variant="secondary" onClick={() => navigate(listUrl)}>Quay lại danh sách</Button></div>
  if (action === 'view' && !(kind === 'materials' ? material : item)) return <div className="cc-page"><MessageComponent inline type="error" message="Không tìm thấy nội dung cần xem." /><Button variant="secondary" onClick={() => navigate(listUrl)}>Quay lại danh sách</Button></div>
  if (action === 'view') return <ContentDetail kind={kind} material={material} item={item} materials={materials} courseName={courseName} onBack={() => navigate(listUrl)} onEdit={() => navigate(`/resources/${kind}/${targetId}?courseId=${courseId}`, { state: { courseName } })} onViewMaterial={id => navigate(`/resources/materials/${id}/view?courseId=${courseId}`, { state: { courseName } })} />
  return <div className="cc-page">
    <div className="cm-detail-header"><div className="cm-detail-nav"><Button variant="ghost" size="sm" icon={<ArrowLeft size={16} />} onClick={() => navigate(listUrl)}>Danh sách học liệu</Button><div className="cm-breadcrumb-divider">/</div><span className="cm-breadcrumb-current">{action === 'new' ? 'Thêm mới' : kind === 'syllabus' ? 'Chi tiết lộ trình' : 'Xem và chỉnh sửa'}</span></div></div>
    <MessageComponent type="error" message={error} onClose={() => setError('')} />
    {kind === 'materials' ? <section className="cc-form-card"><FormHeader title={action === 'new' ? 'Tải tài liệu mới' : 'Xem và chỉnh sửa tài liệu'} sub={courseName} /><form onSubmit={submitMaterial} className="cc-form"><label>Tên tài liệu *<input value={materialTitle} maxLength={300} disabled={saving} onChange={event => setMaterialTitle(event.target.value)} /></label>{action === 'new' ? <label>Tệp tải lên *<input type="file" accept=".pdf,.docx,.pptx,video/mp4,audio/mpeg,audio/mp3,image/jpeg,image/png,image/webp" disabled={saving} onChange={event => setFile(event.target.files?.[0] || null)} /><small>Hỗ trợ PDF, DOCX, PPTX, MP3, MP4, JPG, PNG, WEBP; tối đa 5 MB.</small></label> : <Button variant="outline" icon={<ExternalLink size={16} />} onClick={() => material?.fileUrl && window.open(material.fileUrl, '_blank', 'noopener,noreferrer')} disabled={!material?.fileUrl}>Mở tệp hiện tại ({material?.fileType})</Button>}<div className="cc-actions"><Button variant="secondary" onClick={() => navigate(listUrl)}>Quay lại</Button><Button type="submit" variant="primary" icon={action === 'new' ? <Upload size={16} /> : <Save size={16} />} loading={saving} loadingText="Đang lưu…">{action === 'new' ? 'Tải lên' : 'Lưu thay đổi'}</Button></div></form></section> :
      <section className="cc-form-card"><FormHeader title={action === 'new' ? 'Thêm bài học lộ trình' : 'Chi tiết lộ trình'} sub={courseName} /><form onSubmit={submitSyllabus} className="cc-form"><div className="cc-form-grid cc-form-grid--three"><label>Mã lộ trình<input value={action === 'new' ? '' : item?.id ?? ''} disabled /></label><label>Tuần học *<input type="number" min="1" max="99" value={syllabus.weekNumber} disabled={saving} onChange={event => setSyllabus({ ...syllabus, weekNumber: Number(event.target.value) })} /></label><label>Thứ tự hiển thị<input type="number" min="0" max="999" value={syllabus.sortOrder} disabled={saving} onChange={event => setSyllabus({ ...syllabus, sortOrder: Number(event.target.value) })} /></label></div><label>Tiêu đề bài học *<input value={syllabus.title} maxLength={300} disabled={saving} onChange={event => setSyllabus({ ...syllabus, title: event.target.value })} /></label><label>Ngày học dự kiến<input type="date" value={syllabus.scheduledDate || ''} disabled={saving} onChange={event => setSyllabus({ ...syllabus, scheduledDate: event.target.value })} /><small>Ngày dự kiến học hoặc phát hành bài học trong lộ trình.</small></label><label>Mô tả<textarea value={syllabus.description || ''} disabled={saving} onChange={event => setSyllabus({ ...syllabus, description: event.target.value })} /></label><label>Tài liệu đính kèm<select value={syllabus.materialId || ''} disabled={saving} onChange={event => setSyllabus({ ...syllabus, materialId: event.target.value ? Number(event.target.value) : undefined })}><option value="">Không đính kèm</option>{materials.map(entry => <option key={entry.id} value={entry.id}>{entry.title}</option>)}</select></label><fieldset disabled={saving}><legend>Chủ đề từ vựng</legend><div className="cc-topic-grid">{topics.map(topic => <label key={topic.id} className="cc-check cc-check--topic"><input type="checkbox" checked={syllabus.topicIds?.includes(topic.id) || false} onChange={event => setSyllabus({ ...syllabus, topicIds: event.target.checked ? [...(syllabus.topicIds || []), topic.id] : (syllabus.topicIds || []).filter(id => id !== topic.id) })} />{topic.iconUrl ? <img src={optimizedImageUrl(topic.iconUrl, 'thumb')} alt="" width={24} height={24} loading="lazy" decoding="async" /> : <span className="cc-topic-placeholder">{(topic.nameVi || topic.nameEn).slice(0, 1)}</span>}<span>{topic.nameVi || topic.nameEn}</span></label>)}</div></fieldset><div className="cc-actions"><Button variant="secondary" onClick={() => navigate(listUrl)}>Quay lại</Button><Button type="submit" variant="primary" icon={<Save size={16} />} loading={saving} loadingText="Đang lưu…">Lưu thay đổi</Button></div></form></section>}
  </div>
}

function FormHeader({ title, sub }: { title: string; sub: string }) { return <div className="cc-form-header"><h2>{title}</h2><p>{sub}</p></div> }

function ContentDetail({ kind, material, item, materials, courseName, onBack, onEdit, onViewMaterial }: { kind: ContentKind; material?: TeachingMaterial; item?: SyllabusItem; materials: TeachingMaterial[]; courseName: string; onBack: () => void; onEdit: () => void; onViewMaterial: (id: number) => void }) {
  const attachedMaterial = materials.find(entry => entry.id === item?.materialId)
  const isAudio = material?.fileType === 'MP3'
  return <div className="cc-page"><div className="cm-detail-header"><div className="cm-detail-nav"><Button variant="ghost" size="sm" icon={<ArrowLeft size={16} />} onClick={onBack}>Danh sách học liệu</Button><div className="cm-breadcrumb-divider">/</div><span className="cm-breadcrumb-current">Xem chi tiết</span></div></div><section className="cc-form-card cc-detail-card"><FormHeader title={kind === 'materials' ? material?.title || 'Tài liệu' : item?.title || 'Bài học'} sub={courseName} /><div className="cc-detail-content">{kind === 'materials' && material ? <><dl><div><dt>Định dạng</dt><dd>{material.fileType}</dd></div><div><dt>Dung lượng</dt><dd>{material.fileSizeKb ? `${Math.ceil(material.fileSizeKb / 1024 * 10) / 10} MB` : '—'}</dd></div><div><dt>Link tài liệu</dt><dd><a href={material.fileUrl} target="_blank" rel="noreferrer">Mở tài liệu đã tải lên</a></dd></div></dl>{isAudio && <audio className="cc-audio-preview" controls src={material.fileUrl}>Trình duyệt không hỗ trợ phát audio.</audio>}</> : item && <><dl><div><dt>Tuần học</dt><dd>{item.weekNumber}</dd></div><div><dt>Ngày học dự kiến</dt><dd>{item.scheduledDate || '—'}</dd></div><div><dt>Mô tả</dt><dd>{item.description || '—'}</dd></div></dl>{attachedMaterial ? <div className="cc-attached-material"><FileText size={20} /><div><strong>{attachedMaterial.title}</strong><span>{attachedMaterial.fileType}</span></div><Button variant="outline" onClick={() => onViewMaterial(attachedMaterial.id)}>Xem tài liệu</Button></div> : <p className="cc-no-material">Bài học chưa có tài liệu đính kèm.</p>}</>}<div className="cc-actions"><Button variant="secondary" onClick={onBack}>Quay lại</Button><Button variant="primary" onClick={onEdit}>Chỉnh sửa</Button></div></div></section></div>
}
