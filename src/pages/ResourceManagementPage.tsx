import { type FormEvent, useCallback, useEffect, useMemo, useState } from 'react'
import { BookOpen, Download, Eye, FileText, GraduationCap, Pencil, Plus, RefreshCw, Save, Search, Trash2 } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import Button from '../components/common/Button'
import ConfirmDeleteModal from '../components/common/ConfirmDeleteModal'
import KpiCard from '../components/common/KpiCard'
import MessageComponent from '../components/MessageComponent'
import Pagination from '../components/common/Pagination'
import { classroomContentService } from '../services/classroomContentService'
import { courseService } from '../services/courseService'
import { topicService } from '../services/topicService'
import type { Course, SyllabusItem, SyllabusItemPayload, TeachingMaterial, Topic } from '../types'

type ResourceTab = 'materials' | 'syllabus'
type DeleteTarget = { kind: ResourceTab; id: number; title: string } | null
type ViewTarget = { kind: ResourceTab; id: number } | null
type EditTarget = { kind: ResourceTab; id: number } | null

export default function ResourceManagementPage({ role }: { role: 'ADMIN' | 'TEACHER' }) {
  const isAdmin = role === 'ADMIN'
  const location = useLocation()
  const navigate = useNavigate()
  const query = useMemo(() => new URLSearchParams(location.search), [location.search])
  const [tab, setTab] = useState<ResourceTab>(query.get('tab') === 'materials' ? 'materials' : 'syllabus')
  const [courses, setCourses] = useState<Course[]>([])
  const [courseId, setCourseId] = useState<number | ''>(() => Number(query.get('courseId')) || '')
  const [materials, setMaterials] = useState<TeachingMaterial[]>([])
  const [syllabus, setSyllabus] = useState<SyllabusItem[]>([])
  const [syllabusSearchInput, setSyllabusSearchInput] = useState('')
  const [syllabusSearch, setSyllabusSearch] = useState('')
  const [syllabusWeek, setSyllabusWeek] = useState('')
  const [syllabusPage, setSyllabusPage] = useState(0)
  const [syllabusSize, setSyllabusSize] = useState(10)
  const [syllabusTotalPages, setSyllabusTotalPages] = useState(0)
  const [syllabusTotal, setSyllabusTotal] = useState(0)
  const [topics, setTopics] = useState<Topic[]>([])
  const [loading, setLoading] = useState(true)
  const [deleting, setDeleting] = useState<DeleteTarget>(null)
  const [viewing, setViewing] = useState<ViewTarget>(null)
  const [editing, setEditing] = useState<EditTarget>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    void (async () => {
      try {
        const response = role === 'ADMIN' ? await courseService.listForAdmin({ size: 100 }) : await courseService.listForTeacher({ size: 100 })
        const list = response.content || []
        setCourses(list)
        setCourseId(current => current || list[0]?.id || '')
      } catch (err) { setError(err instanceof Error ? err.message : 'Không thể tải danh sách khóa học.') }
    })()
  }, [role])
  useEffect(() => { void topicService.list({ size: 100 }).then(result => setTopics(result.content || [])).catch(() => undefined) }, [])

  const loadContent = useCallback(async () => {
    if (!courseId) { setMaterials([]); setSyllabus([]); setLoading(false); return }
    setLoading(true); setError('')
    try {
      const [materialRequest, syllabusRequest] = await Promise.allSettled([
        classroomContentService.listMaterials(Number(courseId)),
        classroomContentService.listSyllabus(Number(courseId), { page: syllabusPage, size: syllabusSize, keyword: syllabusSearch || undefined, weekNumber: syllabusWeek ? Number(syllabusWeek) : undefined }),
      ])
      if (materialRequest.status === 'fulfilled') setMaterials(materialRequest.value)
      if (syllabusRequest.status === 'fulfilled') {
        setSyllabus(syllabusRequest.value.content || [])
        setSyllabusTotalPages(syllabusRequest.value.totalPages)
        setSyllabusTotal(syllabusRequest.value.totalElements)
      }
      if (materialRequest.status === 'rejected' && syllabusRequest.status === 'rejected') throw materialRequest.reason
    } catch (err) { setError(err instanceof Error ? err.message : 'Không thể tải học liệu của khóa học.') } finally { setLoading(false) }
  }, [courseId, syllabusPage, syllabusSearch, syllabusSize, syllabusWeek])

  useEffect(() => { void loadContent() }, [loadContent])
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSyllabusPage(0)
      setSyllabusSearch(syllabusSearchInput.trim())
    }, 350)
    return () => window.clearTimeout(timer)
  }, [syllabusSearchInput])
  useEffect(() => {
    if (!courseId) return
    navigate(`/resources?courseId=${courseId}&tab=${tab}`, { replace: true })
  }, [courseId, navigate, tab])

  const currentCourse = courses.find(course => course.id === Number(courseId))
  const openDetail = (kind: ResourceTab, id?: number) => navigate(`/resources/${kind}/${id ?? 'new'}?courseId=${courseId}`, { state: { courseName: currentCourse?.name } })
  const openMaterial = (id: number, mode: 'view' | 'download') => {
    void openMaterialFile(Number(courseId), id, mode).catch(err => setError(err instanceof Error ? err.message : 'Không thể mở hoặc tải tài liệu. Vui lòng thử lại.'))
  }
  const confirmDelete = async () => {
    if (!deleting || !courseId) return
    setIsDeleting(true); setError('')
    try {
      if (deleting.kind === 'materials') await classroomContentService.removeMaterial(Number(courseId), deleting.id)
      else await classroomContentService.removeSyllabus(Number(courseId), deleting.id)
      setNotice(`Đã xóa "${deleting.title}".`)
      setDeleting(null)
      await loadContent()
    } catch (err) { setError(err instanceof Error ? err.message : 'Không thể xóa nội dung.') } finally { setIsDeleting(false) }
  }

  return <div className="sm-page">
    <div className="sm-header"><div className="sm-header-left"><div className="sm-title-row"><FileText size={24} className="sm-title-icon" /><h1 className="sm-title">{isAdmin ? 'Quản lý tài liệu & lộ trình' : 'Tài liệu & lộ trình'}</h1><span className="sm-count-badge">{materials.length + syllabusTotal} nội dung</span></div></div></div>
    <MessageComponent type="error" message={error} onClose={() => setError('')} />
    <MessageComponent type="success" message={notice} onClose={() => setNotice('')} />
    <div className="sm-card"><div className="sm-toolbar"><div className="sm-toolbar-filters"><div className="sm-filter-group"><GraduationCap size={16} className="sm-filter-icon" /><select className="cm-select sm-course-select" value={courseId} onChange={event => { setSyllabusPage(0); setCourseId(event.target.value ? Number(event.target.value) : '') }}><option value="">-- Chọn khóa học --</option>{courses.map(course => <option key={course.id} value={course.id}>{course.name} {course.cefrTarget ? `[CEFR ${course.cefrTarget}]` : ''}</option>)}</select></div></div><Button variant="outline" size="icon" onClick={() => void loadContent()} disabled={loading || !courseId} title="Làm mới"><RefreshCw size={15} className={loading ? 'cm-spin' : ''} /></Button></div></div>
    <div className="sm-kpi-grid"><KpiCard label={isAdmin ? 'Tài liệu toàn hệ thống' : 'Tài liệu & bài giảng'} value={String(materials.length)} sub={currentCourse?.name || 'Chưa chọn khóa học'} /><KpiCard label={isAdmin ? 'Bài học đang quản lý' : 'Bài học lộ trình'} value={String(syllabus.length)} sub="Lộ trình theo tuần" /><KpiCard label="Khóa học đã chọn" value={currentCourse ? `CRS-${currentCourse.id}` : '—'} sub={currentCourse?.name || 'Chưa chọn khóa học'} /></div>
    <div className="resource-tabs" role="tablist"><Button variant={tab === 'syllabus' ? 'primary' : 'outline'} icon={<BookOpen size={16} />} onClick={() => { setTab('syllabus'); void loadContent() }}>{isAdmin ? 'Quản lý lộ trình' : 'Lộ trình'}</Button><Button variant={tab === 'materials' ? 'primary' : 'outline'} icon={<FileText size={16} />} onClick={() => { setTab('materials'); void loadContent() }}>{isAdmin ? 'Quản lý tài liệu & bài giảng' : 'Tài liệu & bài giảng'}</Button></div>
    <div className="sm-header resource-section-header"><div className="sm-header-left"><div className="sm-title-row"><h2 className="resource-section-title">{tab === 'materials' ? 'Danh sách tài liệu' : 'Danh sách bài học'}</h2></div></div>{tab === 'materials' && <Button variant="primary" icon={<Plus size={16} />} disabled={!courseId} onClick={() => openDetail(tab)}>Tải tài liệu</Button>}</div>
    {tab === 'syllabus' && <div className="sm-card resource-syllabus-toolbar"><div className="sm-toolbar"><div className="sm-toolbar-filters"><label className="sm-search-wrap"><Search size={15} /><input value={syllabusSearchInput} onChange={event => setSyllabusSearchInput(event.target.value)} placeholder="Tìm tiêu đề hoặc mô tả..." aria-label="Tìm kiếm lộ trình" /></label><input className="cm-select resource-week-filter" type="number" min="1" value={syllabusWeek} onChange={event => { setSyllabusPage(0); setSyllabusWeek(event.target.value) }} placeholder="Lọc theo tuần" aria-label="Lọc theo tuần học" /></div><div className="resource-syllabus-actions"><Button variant="outline" size="icon" onClick={() => void loadContent()} disabled={loading || !courseId} title="Làm mới"><RefreshCw size={15} className={loading ? 'cm-spin' : ''} /></Button><Button variant="primary" icon={<Plus size={15} />} disabled={!courseId} onClick={() => openDetail('syllabus')}>Thêm lộ trình</Button></div></div></div>}
    <ResourceTable tab={tab} loading={loading} materials={materials} syllabus={syllabus} onView={id => { if (tab === 'materials') openMaterial(id, 'view'); else setViewing({ kind: tab, id }) }} onDownload={id => openMaterial(id, 'download')} onEdit={id => tab === 'syllabus' ? openDetail('syllabus', id) : setEditing({ kind: 'materials', id })} onDelete={(id, title) => setDeleting({ kind: tab, id, title })} />
    {tab === 'syllabus' && <Pagination page={syllabusPage} totalPages={syllabusTotalPages} totalElements={syllabusTotal} itemName="bài học lộ trình" loading={loading} size={syllabusSize} onPageChange={setSyllabusPage} onSizeChange={newSize => { setSyllabusSize(newSize); setSyllabusPage(0) }} />}
    <ConfirmDeleteModal isOpen={deleting !== null} title={deleting?.kind === 'materials' ? 'Xác nhận xóa tài liệu' : 'Xác nhận xóa bài học'} itemName={deleting?.title || ''} isDeleting={isDeleting} onConfirm={() => void confirmDelete()} onCancel={() => { if (!isDeleting) setDeleting(null) }} />
    <ResourceViewModal target={viewing} materials={materials} syllabus={syllabus} onClose={() => setViewing(null)} onEdit={(kind, id) => { setViewing(null); openDetail(kind, id) }} onViewMaterial={id => openMaterial(id, 'view')} />
    <ResourceEditModal target={editing} materials={materials} syllabus={syllabus} topics={topics} onClose={() => setEditing(null)} onSaveMaterial={async (id, title) => { await classroomContentService.updateMaterial(Number(courseId), id, title); await loadContent() }} onSaveSyllabus={async (id, payload) => { await classroomContentService.updateSyllabus(Number(courseId), id, payload); await loadContent() }} />
  </div>
}

function ResourceTable({ tab, loading, materials, syllabus, onView, onDownload, onEdit, onDelete }: { tab: ResourceTab; loading: boolean; materials: TeachingMaterial[]; syllabus: SyllabusItem[]; onView: (id: number) => void; onDownload: (id: number) => void; onEdit: (id: number) => void; onDelete: (id: number, title: string) => void }) {
  const rows = tab === 'materials' ? materials : syllabus
  return <div className="sm-card cc-table-card"><div className="sm-table-wrap"><table className="sm-table cc-table"><thead><tr>{tab === 'materials' ? <><th className="sm-col-id">#ID</th><th>Tài liệu</th><th>Định dạng</th><th>Dung lượng</th><th>Ngày tải lên</th></> : <><th className="sm-col-id">Tuần</th><th>Bài học</th><th>Ngày học dự kiến</th><th>Tài liệu</th></>}<th className="sm-col-actions">Thao tác</th></tr></thead><tbody>
    {loading ? Array.from({ length: 4 }, (_, index) => <tr key={index} className="cm-skeleton-row"><td><span className="cm-sk cm-sk-code" /></td><td><span className="cm-sk cm-sk-text" /></td><td><span className="cm-sk cm-sk-badge" /></td><td><span className="cm-sk cm-sk-date" /></td><td><span className="cm-sk cm-sk-actions" /></td>{tab === 'materials' && <td><span className="cm-sk cm-sk-actions" /></td>}</tr>) : rows.length === 0 ? <tr><td colSpan={tab === 'materials' ? 6 : 5}><div className="sm-empty">{tab === 'materials' ? <FileText size={32} /> : <BookOpen size={32} />}<strong>Chưa có nội dung</strong><span>Hãy thêm nội dung đầu tiên cho khóa học này.</span></div></td></tr> : tab === 'materials' ? materials.map(material => <tr key={material.id}><td><span className="cm-code-badge">#{material.id}</span></td><td><div className="cc-name-cell"><FileText size={18} /><button type="button" className="cc-resource-link" onClick={() => onView(material.id)}>{material.title}</button></div></td><td><span className="cc-type-badge">{material.fileType}</span></td><td>{material.fileSizeKb ? `${Math.ceil(material.fileSizeKb / 1024 * 10) / 10} MB` : '—'}</td><td>{material.uploadedAt ? new Date(material.uploadedAt).toLocaleDateString('vi-VN') : '—'}</td><ActionCell onView={() => onView(material.id)} onDownload={() => onDownload(material.id)} onEdit={() => onEdit(material.id)} onDelete={() => onDelete(material.id, material.title)} /></tr>) : syllabus.map(item => <tr key={item.id}><td><span className="cc-week-badge">Tuần {item.weekNumber}</span></td><td><div className="cc-title-cell"><button type="button" className="cc-resource-link" onClick={() => onEdit(item.id)}>{item.title}</button><span>{item.description || 'Chưa có mô tả'}</span></div></td><td>{item.scheduledDate || '—'}</td><td>{materials.find(material => material.id === item.materialId)?.title || 'Không đính kèm'}</td><ActionCell onEdit={() => onEdit(item.id)} onDelete={() => onDelete(item.id, item.title)} /></tr>)}
  </tbody></table></div></div>
}

function ActionCell({ onView, onDownload, onEdit, onDelete }: { onView?: () => void; onDownload?: () => void; onEdit: () => void; onDelete: () => void }) {
  return <td><div className="sm-actions-wrap">{onView && <Button variant="outline" size="icon" className="app-btn--sm" onClick={onView} title="Mở tài liệu"><Eye size={15} /></Button>}{onDownload && <Button variant="outline" size="icon" className="app-btn--sm" onClick={onDownload} title="Tải về"><Download size={15} /></Button>}<Button variant="outline" size="icon" className="app-btn--sm" onClick={onEdit} title="Chỉnh sửa"><Pencil size={15} /></Button><Button variant="ghost" size="icon" className="app-btn--sm cc-danger-button" onClick={onDelete} title="Xóa"><Trash2 size={15} /></Button></div></td>
}

async function openMaterialFile(courseId: number, materialId: number, mode: 'view' | 'download') {
  const viewer = mode === 'view' ? window.open('', '_blank') : null
  const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:8080/api/v1'
  const token = localStorage.getItem('english-app.accessToken')
  try {
    const response = await fetch(`${apiUrl}/courses/${courseId}/materials/${materialId}/${mode}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} })
    if (!response.ok) throw new Error('Không thể tải tài liệu.')
    const blobUrl = URL.createObjectURL(await response.blob())
    if (mode === 'view' && viewer) {
      viewer.location.href = blobUrl
      const cleanupTimer = window.setInterval(() => {
        if (viewer.closed) { URL.revokeObjectURL(blobUrl); window.clearInterval(cleanupTimer) }
      }, 1_000)
    }
    if (mode === 'download') {
      const link = document.createElement('a'); link.href = blobUrl; link.download = `tai-lieu-${materialId}`; link.click()
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 0)
    }
  } catch (error) {
    viewer?.close()
    throw error
  }
}

function ResourceViewModal({ target, materials, syllabus, onClose, onEdit, onViewMaterial }: { target: ViewTarget; materials: TeachingMaterial[]; syllabus: SyllabusItem[]; onClose: () => void; onEdit: (kind: ResourceTab, id: number) => void; onViewMaterial: (id: number) => void }) {
  if (!target) return null
  const material = target.kind === 'materials' ? materials.find(entry => entry.id === target.id) : undefined
  const item = target.kind === 'syllabus' ? syllabus.find(entry => entry.id === target.id) : undefined
  const attachedMaterial = item ? materials.find(entry => entry.id === item.materialId) : undefined
  const title = material?.title || item?.title || 'Chi tiết nội dung'
  return <div className="cc-modal-backdrop" role="presentation" onMouseDown={onClose}><section className="cc-modal" role="dialog" aria-modal="true" aria-labelledby="resource-modal-title" onMouseDown={event => event.stopPropagation()}><header className="cc-modal-header"><div><p>{target.kind === 'materials' ? 'TÀI LIỆU' : 'LỘ TRÌNH'}</p><h2 id="resource-modal-title">{title}</h2></div><button type="button" className="cc-modal-close" onClick={onClose} aria-label="Đóng">×</button></header><div className="cc-modal-content">{material ? null : item ? <><div className="cc-modal-meta"><span>Tuần {item.weekNumber}</span>{item.scheduledDate && <span>Ngày học: {new Date(`${item.scheduledDate}T00:00:00`).toLocaleDateString('vi-VN')}</span>}</div><p className="cc-modal-description">{item.description || 'Chưa có mô tả cho bài học này.'}</p>{attachedMaterial ? <button type="button" className="cc-modal-material" onClick={() => onViewMaterial(attachedMaterial.id)}><FileText size={18} /><span><strong>{attachedMaterial.title}</strong><small>{attachedMaterial.fileType} · Mở ở tab mới</small></span></button> : <p className="cc-no-material">Chưa đính kèm tài liệu.</p>}</> : null}</div><footer className="cc-modal-footer"><Button variant="secondary" onClick={onClose}>Đóng</Button><Button variant="primary" onClick={() => onEdit(target.kind, target.id)}>Chỉnh sửa</Button></footer></section></div>
}

function ResourceEditModal({ target, materials, syllabus, topics, onClose, onSaveMaterial, onSaveSyllabus }: { target: EditTarget; materials: TeachingMaterial[]; syllabus: SyllabusItem[]; topics: Topic[]; onClose: () => void; onSaveMaterial: (id: number, title: string) => Promise<void>; onSaveSyllabus: (id: number, payload: SyllabusItemPayload) => Promise<void> }) {
  const material = target?.kind === 'materials' ? materials.find(entry => entry.id === target.id) : undefined
  const item = target?.kind === 'syllabus' ? syllabus.find(entry => entry.id === target.id) : undefined
  const [title, setTitle] = useState('')
  const [weekNumber, setWeekNumber] = useState(1)
  const [description, setDescription] = useState('')
  const [scheduledDate, setScheduledDate] = useState('')
  const [materialId, setMaterialId] = useState<number | undefined>()
  const [topicIds, setTopicIds] = useState<number[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (material) { setTitle(material.title); setError('') }
    if (item) { setTitle(item.title); setWeekNumber(item.weekNumber); setDescription(item.description || ''); setScheduledDate(item.scheduledDate || ''); setMaterialId(item.materialId); setTopicIds(item.topics?.map(topic => topic.id) || []); setError('') }
  }, [item, material])

  if (!target || (!material && !item)) return null
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!title.trim()) { setError('Vui lòng nhập tiêu đề.'); return }
    setSaving(true); setError('')
    try {
      if (material) await onSaveMaterial(material.id, title.trim())
      if (item) await onSaveSyllabus(item.id, { weekNumber, title: title.trim(), description: description.trim() || undefined, scheduledDate: scheduledDate || undefined, materialId, sortOrder: item.sortOrder, topicIds })
      onClose()
    } catch (err) { setError(err instanceof Error ? err.message : 'Không thể lưu thay đổi.') } finally { setSaving(false) }
  }
  return <div className="cc-modal-backdrop" role="presentation" onMouseDown={() => { if (!saving) onClose() }}><section className="cc-modal cc-edit-modal" role="dialog" aria-modal="true" aria-labelledby="resource-edit-title" onMouseDown={event => event.stopPropagation()}><header className="cc-modal-header"><div><p>{material ? 'CHỈNH SỬA TÀI LIỆU' : 'CHỈNH SỬA LỘ TRÌNH'}</p><h2 id="resource-edit-title">{material ? 'Cập nhật tài liệu' : 'Cập nhật bài học'}</h2></div><button type="button" className="cc-modal-close" onClick={onClose} disabled={saving} aria-label="Đóng">×</button></header><form className="cc-modal-form" onSubmit={submit}>{error && <p className="cc-modal-error">{error}</p>}{item && <div className="cc-form-grid"><label>Tuần học *<input type="number" min="1" max="99" value={weekNumber} disabled={saving} onChange={event => setWeekNumber(Number(event.target.value))} /></label><label>Ngày học dự kiến<input type="date" value={scheduledDate} disabled={saving} onChange={event => setScheduledDate(event.target.value)} /></label></div>}<label>{material ? 'Tên tài liệu *' : 'Tiêu đề bài học *'}<input value={title} maxLength={300} disabled={saving} onChange={event => setTitle(event.target.value)} /></label>{item && <><label>Mô tả<textarea value={description} disabled={saving} onChange={event => setDescription(event.target.value)} /></label><label>Tài liệu đính kèm<select value={materialId || ''} disabled={saving} onChange={event => setMaterialId(event.target.value ? Number(event.target.value) : undefined)}><option value="">Không đính kèm</option>{materials.map(entry => <option key={entry.id} value={entry.id}>{entry.title}</option>)}</select></label><fieldset className="cc-modal-topics" disabled={saving}><legend>Chủ đề từ vựng</legend><div>{topics.map(topic => <label key={topic.id}><input type="checkbox" checked={topicIds.includes(topic.id)} onChange={event => setTopicIds(current => event.target.checked ? [...current, topic.id] : current.filter(id => id !== topic.id))} />{topic.iconUrl ? <img src={topic.iconUrl} alt="" /> : <span className="cc-topic-placeholder">{(topic.nameVi || topic.nameEn).slice(0, 1)}</span>}<span>{topic.nameVi || topic.nameEn}</span></label>)}</div></fieldset></>}<footer className="cc-modal-footer"><Button variant="secondary" onClick={onClose} disabled={saving}>Hủy</Button><Button type="submit" variant="primary" icon={<Save size={16} />} loading={saving} loadingText="Đang lưu…">Lưu thay đổi</Button></footer></form></section></div>
}
