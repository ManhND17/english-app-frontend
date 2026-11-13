import { useCallback, useEffect, useMemo, useState } from 'react'
import { canChangeItem } from '../lib/currentUser'
import { BookOpen, CalendarDays, Download, Eye, FileText, HardDrive, Pencil, Plus, RefreshCw, Search, Trash2, UploadCloud } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import Button from '../components/common/Button'
import ConfirmDeleteModal from '../components/common/ConfirmDeleteModal'
import CourseSelect from '../components/common/CourseSelect'
import KpiCard from '../components/common/KpiCard'
import MessageComponent from '../components/MessageComponent'
import Pagination from '../components/common/Pagination'
import MaterialFormModal from '../components/resources/MaterialFormModal'
import MaterialIcon from '../components/resources/MaterialIcon'
import SyllabusDetailModal from '../components/resources/SyllabusDetailModal'
import SyllabusFormModal from '../components/resources/SyllabusFormModal'
import { FILE_TYPE_LABELS, formatFileSize, saveBlob } from '../components/resources/resourceDisplay'
import { classroomContentService } from '../services/classroomContentService'
import { courseService } from '../services/courseService'
import { topicService } from '../services/topicService'
import type { Course, SyllabusItem, SyllabusSummary, TeachingMaterial, Topic } from '../types'
import { formatDate } from '../utils/format'
import ScrollArea from '../components/common/ScrollArea'
import { useDebouncedSearch } from '../hooks/useDebouncedSearch'
import { usePagination } from '../hooks/usePagination'

type ResourceTab = 'syllabus' | 'materials'
type DeleteTarget = { kind: ResourceTab; id: number; title: string } | null

export interface ResourceManagementPageProps {
  role: 'ADMIN' | 'TEACHER'
  /** Inside a course page: the course is fixed, the course picker is hidden and the URL is left alone. */
  fixedCourseId?: number
  /** Inside a course page each kind has its own tab, so the inner Lộ trình/Tài liệu switch is hidden. */
  fixedTab?: ResourceTab
}

export default function ResourceManagementPage({ role, fixedCourseId, fixedTab }: ResourceManagementPageProps) {
  // Admins and the course's teacher add lessons and materials; a teacher changes only what they added
  // (the backend checks the same rule).
  const canEdit = true
  const canChangeLesson = (item: SyllabusItem) => canChangeItem(role, item.createdById)
  const canChangeMaterial = (material: TeachingMaterial) => canChangeItem(role, material.teacherId)
  const location = useLocation()
  const navigate = useNavigate()
  const query = useMemo(() => new URLSearchParams(location.search), [location.search])

  const [tab, setTab] = useState<ResourceTab>(fixedTab ?? (query.get('tab') === 'materials' ? 'materials' : 'syllabus'))
  const [courses, setCourses] = useState<Course[]>([])
  const [courseId, setCourseId] = useState<number | ''>(() => fixedCourseId ?? (Number(query.get('courseId')) || ''))
  const [materials, setMaterials] = useState<TeachingMaterial[]>([])
  const [syllabus, setSyllabus] = useState<SyllabusItem[]>([])
  const [topics, setTopics] = useState<Topic[]>([])
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [weekInput, setWeekInput] = useState('')
  const [week, setWeek] = useState('')
  const { page, size, setPage, setSize } = usePagination({ defaultSize: 10 })
  const [syllabusTotal, setSyllabusTotal] = useState(0)
  const [syllabusPages, setSyllabusPages] = useState(0)
  // KPI cards count the whole syllabus: unlike the list, they ignore the search and the week filter.
  const [syllabusSummary, setSyllabusSummary] = useState<SyllabusSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const [viewingLesson, setViewingLesson] = useState<SyllabusItem | null>(null)
  /** undefined = popup closed, null = create, value = edit */
  const [materialForm, setMaterialForm] = useState<TeachingMaterial | null | undefined>(undefined)
  const [lessonForm, setLessonForm] = useState<SyllabusItem | null | undefined>(undefined)
  const [deleting, setDeleting] = useState<DeleteTarget>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  useEffect(() => {
    const request = role === 'ADMIN' ? courseService.listForAdmin({ size: 100 }) : courseService.listForTeacher({ size: 100 })
    request
      .then(result => {
        const list = result.content || []
        setCourses(list)
        setCourseId(current => (current && list.some(course => course.id === current) ? current : list[0]?.id ?? ''))
        if (list.length === 0) setLoading(false)
      })
      .catch(err => { setError(err instanceof Error ? err.message : 'Không thể tải danh sách khóa học.'); setLoading(false) })
    void topicService.list({ size: 100 }).then(result => setTopics(result.content || [])).catch(() => undefined)
  }, [role])

  useDebouncedSearch(searchInput, value => { setSearch(value); setPage(0) })
  useDebouncedSearch(weekInput, value => { setWeek(value); setPage(0) })

  useEffect(() => {
    if (courseId && !fixedCourseId) navigate(`/resources?courseId=${courseId}&tab=${tab}`, { replace: true })
  }, [courseId, fixedCourseId, navigate, tab])

  const loadMaterials = useCallback(async () => {
    if (!courseId) return
    setMaterials(await classroomContentService.listMaterials(courseId))
  }, [courseId])

  const loadSyllabus = useCallback(async () => {
    if (!courseId) return
    const [result, summary] = await Promise.all([
      classroomContentService.listSyllabus(courseId, {
        page, size,
        keyword: tab === 'syllabus' ? search || undefined : undefined,
        weekNumber: week ? Number(week) : undefined,
      }),
      // The KPI cards are secondary: if their summary fails, the list still shows.
      classroomContentService.syllabusSummary(courseId).catch(() => null),
    ])
    setSyllabusSummary(summary)
    setSyllabus(result.content || [])
    setSyllabusTotal(result.totalElements || 0)
    setSyllabusPages(result.totalPages || 0)
  }, [courseId, page, search, size, tab, week])

  const loadAll = useCallback(async () => {
    if (!courseId) return
    setLoading(true)
    setError('')
    const results = await Promise.allSettled([loadMaterials(), loadSyllabus()])
    const failure = results.find(result => result.status === 'rejected') as PromiseRejectedResult | undefined
    if (failure) setError(failure.reason instanceof Error ? failure.reason.message : 'Không thể tải học liệu của khóa học.')
    setLoading(false)
  }, [courseId, loadMaterials, loadSyllabus])

  useEffect(() => { void loadAll() }, [loadAll])

  const currentCourse = courses.find(course => course.id === courseId)
  const visibleMaterials = useMemo(() => {
    const keyword = search.toLowerCase()
    return keyword ? materials.filter(material => material.title.toLowerCase().includes(keyword)) : materials
  }, [materials, search])
  const totalSizeKb = materials.reduce((sum, material) => sum + (material.fileSizeKb ?? 0), 0)
  const lastWeek = syllabusSummary?.lastWeek ?? 0
  const materialById = (id?: number) => materials.find(material => material.id === id)

  const openMaterial = (material: TeachingMaterial) => {
    if (courseId) navigate(`/resources/${courseId}/materials/${material.id}`, { state: { material } })
  }

  const switchTab = (next: ResourceTab) => { setTab(next); setSearchInput(''); setSearch(''); setWeekInput(''); setWeek(''); setPage(0) }

  const download = async (material: TeachingMaterial) => {
    if (!courseId) return
    try { saveBlob(await classroomContentService.fetchMaterialFile(courseId, material.id, 'download'), material.title) }
    catch (err) { setError(err instanceof Error ? err.message : 'Không thể tải tài liệu.') }
  }

  const confirmDelete = async () => {
    if (!deleting || !courseId) return
    setIsDeleting(true)
    try {
      if (deleting.kind === 'materials') await classroomContentService.removeMaterial(courseId, deleting.id)
      else await classroomContentService.removeSyllabus(courseId, deleting.id)
      setNotice(`Đã xóa "${deleting.title}".`)
      if (viewingLesson?.id === deleting.id && deleting.kind === 'syllabus') setViewingLesson(null)
      await loadAll()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể xóa nội dung.')
    } finally {
      setIsDeleting(false)
      setDeleting(null)
    }
  }

  const onMaterialSaved = (saved: TeachingMaterial, created: boolean) => {
    setMaterialForm(undefined)
    setNotice(created ? `Đã tải lên "${saved.title}".` : `Đã cập nhật "${saved.title}".`)
    void loadMaterials()
  }

  const onLessonSaved = (saved: SyllabusItem, created: boolean) => {
    setLessonForm(undefined)
    setNotice(created ? `Đã thêm bài học "${saved.title}".` : `Đã cập nhật bài học "${saved.title}".`)
    if (viewingLesson?.id === saved.id) setViewingLesson(saved)
    void loadSyllabus()
  }

  const isSyllabus = tab === 'syllabus'
  const colSpan = isSyllabus ? 6 : 5

  return (
    <div className="sm-page">
      <MessageComponent type="error" message={error} onClose={() => setError('')} />
      <MessageComponent type="success" message={notice} onClose={() => setNotice('')} />

      <div className="sm-kpi-grid">
        <KpiCard icon={<BookOpen size={18} />} label="Bài học lộ trình" value={syllabusSummary ? String(syllabusSummary.lessons) : '—'} sub={currentCourse?.name || 'Chưa chọn khóa học'} />
        <KpiCard icon={<CalendarDays size={18} />} label="Số tuần" value={lastWeek > 0 ? String(lastWeek) : '—'} sub="Tuần cao nhất trong lộ trình" />
        <KpiCard icon={<FileText size={18} />} label="Tài liệu & bài giảng" value={String(materials.length)} sub="Tệp đã tải lên khóa học" />
        <KpiCard icon={<HardDrive size={18} />} label="Dung lượng" value={formatFileSize(totalSizeKb)} sub="Tổng dung lượng tài liệu" />
      </div>

      <section className="sm-card sm-list-card">
        <div className="sm-list-toolbar">
          <div className="sm-toolbar-filters">
            {!fixedCourseId && <CourseSelect courses={courses} value={courseId} onChange={value => { setCourseId(value); setWeekInput(''); setWeek(''); setPage(0) }} />}
            {!fixedTab && <div className="rs-tabs" role="tablist" aria-label="Loại học liệu">
              <button type="button" role="tab" aria-selected={isSyllabus} className={`rs-tab${isSyllabus ? ' rs-tab--active' : ''}`} onClick={() => switchTab('syllabus')}><BookOpen size={15} /> Lộ trình</button>
              <button type="button" role="tab" aria-selected={!isSyllabus} className={`rs-tab${!isSyllabus ? ' rs-tab--active' : ''}`} onClick={() => switchTab('materials')}><FileText size={15} /> Tài liệu</button>
            </div>}
          </div>
        </div>

        <div className="sm-list-toolbar rs-filter-row">
          <div className="sm-toolbar-filters">
            <label className="sm-search-wrap">
              <Search size={15} />
              <input value={searchInput} onChange={event => setSearchInput(event.target.value)} placeholder={isSyllabus ? 'Tìm tiêu đề hoặc mô tả bài học...' : 'Tìm tên tài liệu...'} aria-label="Tìm kiếm" />
            </label>
            {isSyllabus && (
              <input
                type="number"
                min="1"
                className="rs-week-input"
                placeholder="Lọc tuần (VD: 1, 2...)"
                value={weekInput}
                aria-label="Lọc theo tuần"
                onChange={event => setWeekInput(event.target.value)}
              />
            )}
          </div>
          <div className="sm-list-actions">
            <Button variant="outline" size="icon" title="Làm mới" aria-label="Làm mới" disabled={loading || !courseId} onClick={() => void loadAll()}>
              <RefreshCw size={15} className={loading ? 'cm-spin' : ''} />
            </Button>
            {canEdit && (isSyllabus
              ? <Button variant="primary" icon={<Plus size={16} />} disabled={!courseId} onClick={() => setLessonForm(null)}>Thêm bài học</Button>
              : <Button variant="primary" icon={<UploadCloud size={16} />} disabled={!courseId} onClick={() => setMaterialForm(null)}>Tải tài liệu lên</Button>)}
          </div>
        </div>

        <ScrollArea direction="horizontal" className="sm-table-wrap">
          <table className="sm-table sm-student-table">
            <thead>
              {isSyllabus ? (
                <tr><th className="rs-col-week">Tuần</th><th>Bài học</th><th>Ngày học</th><th>Tài liệu</th><th>Chủ đề</th><th className="sm-col-actions">Thao tác</th></tr>
              ) : (
                <tr><th>Tài liệu</th><th>Định dạng</th><th>Dung lượng</th><th>Ngày tải lên</th><th className="sm-col-actions">Thao tác</th></tr>
              )}
            </thead>
            <tbody>
              {loading ? Array.from({ length: 4 }, (_, index) => (
                <tr key={index} className="cm-skeleton-row">{Array.from({ length: colSpan }, (_, cell) => <td key={cell}><span className="cm-sk cm-sk-text" /></td>)}</tr>
              )) : !courseId ? (
                <tr><td colSpan={colSpan}><div className="sm-empty"><BookOpen size={32} /><strong>Chưa có khóa học</strong><span>Chọn một khóa học để quản lý học liệu.</span></div></td></tr>
              ) : isSyllabus ? (
                syllabus.length === 0 ? (
                  <tr><td colSpan={colSpan}><div className="sm-empty"><BookOpen size={32} /><strong>{search || week ? 'Không có bài học phù hợp' : 'Lộ trình chưa có bài học'}</strong><span>{search || week ? 'Thử đổi từ khóa hoặc tuần.' : 'Bấm "Thêm bài học" để xây dựng lộ trình theo tuần.'}</span></div></td></tr>
                ) : syllabus.map(item => {
                  const attached = materialById(item.materialId)
                  return (
                    <tr key={item.id} className="sm-row">
                      <td><span className="rs-week">{item.weekNumber}</span></td>
                      <td>
                        <button type="button" className="sm-student-cell" onClick={() => setViewingLesson(item)} title="Xem chi tiết bài học">
                          <span className="sm-student-meta cm-course-meta"><strong title={item.title}>{item.title}</strong><span title={item.description || undefined}>{item.description || 'Chưa có mô tả'}</span></span>
                        </button>
                      </td>
                      <td className="sm-student-date">{formatDate(item.scheduledDate)}</td>
                      <td>{attached ? <span className="rs-inline-file"><MaterialIcon fileType={attached.fileType} /><span title={attached.title}>{attached.title}</span></span> : <span className="cm-muted">—</span>}</td>
                      <td>{item.topics && item.topics.length > 0 ? <span className="cm-level">{item.topics.length} chủ đề</span> : <span className="cm-muted">—</span>}</td>
                      <td>
                        <div className="sm-actions-wrap">
                          <Button variant="ghost" size="icon" className="app-btn--sm" title="Xem chi tiết" aria-label="Xem chi tiết" onClick={() => setViewingLesson(item)}><Eye size={16} /></Button>
                          {canChangeLesson(item) && <Button variant="ghost" size="icon" className="app-btn--sm" title="Chỉnh sửa" aria-label="Chỉnh sửa" onClick={() => setLessonForm(item)}><Pencil size={15} /></Button>}
                          {canChangeLesson(item) && <Button variant="ghost" size="icon" className="app-btn--sm cc-danger-button" title="Xóa" aria-label="Xóa" onClick={() => setDeleting({ kind: 'syllabus', id: item.id, title: item.title })}><Trash2 size={15} /></Button>}
                        </div>
                      </td>
                    </tr>
                  )
                })
              ) : visibleMaterials.length === 0 ? (
                <tr><td colSpan={colSpan}><div className="sm-empty"><FileText size={32} /><strong>{search ? 'Không có tài liệu phù hợp' : 'Chưa có tài liệu'}</strong><span>{search ? 'Thử từ khóa khác.' : 'Bấm "Tải tài liệu lên" để thêm slide, bài giảng, audio hoặc video.'}</span></div></td></tr>
              ) : visibleMaterials.map(material => (
                <tr key={material.id} className="sm-row">
                  <td>
                    <button type="button" className="sm-student-cell" onClick={() => openMaterial(material)} title="Xem tài liệu">
                      <MaterialIcon fileType={material.fileType} />
                      <span className="sm-student-meta cm-course-meta"><strong title={material.title}>{material.title}</strong><span>#{material.id}</span></span>
                    </button>
                  </td>
                  <td><span className="cm-level">{FILE_TYPE_LABELS[material.fileType]}</span></td>
                  <td className="sm-score">{formatFileSize(material.fileSizeKb)}</td>
                  <td className="sm-student-date">{formatDate(material.uploadedAt)}</td>
                  <td>
                    <div className="sm-actions-wrap">
                      <Button variant="ghost" size="icon" className="app-btn--sm" title="Xem" aria-label="Xem" onClick={() => openMaterial(material)}><Eye size={16} /></Button>
                      <Button variant="ghost" size="icon" className="app-btn--sm" title="Tải về" aria-label="Tải về" onClick={() => void download(material)}><Download size={15} /></Button>
                      {canChangeMaterial(material) && <Button variant="ghost" size="icon" className="app-btn--sm" title="Chỉnh sửa" aria-label="Chỉnh sửa" onClick={() => setMaterialForm(material)}><Pencil size={15} /></Button>}
                      {canChangeMaterial(material) && <Button variant="ghost" size="icon" className="app-btn--sm cc-danger-button" title="Xóa" aria-label="Xóa" onClick={() => setDeleting({ kind: 'materials', id: material.id, title: material.title })}><Trash2 size={15} /></Button>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollArea>

        {isSyllabus && syllabusTotal > 0 && (
          <Pagination page={page} totalPages={syllabusPages} totalElements={syllabusTotal} itemName="bài học" loading={loading} size={size} onPageChange={setPage} onSizeChange={setSize} />
        )}
      </section>

      {viewingLesson && (
        <SyllabusDetailModal
          item={viewingLesson}
          material={materialById(viewingLesson.materialId)}
          onClose={() => setViewingLesson(null)}
          onEdit={canChangeLesson(viewingLesson) ? item => { setViewingLesson(null); setLessonForm(item) } : undefined}
          onDelete={canChangeLesson(viewingLesson) ? item => { setViewingLesson(null); setDeleting({ kind: 'syllabus', id: item.id, title: item.title }) } : undefined}
          onOpenMaterial={material => { setViewingLesson(null); openMaterial(material) }}
        />
      )}

      {lessonForm !== undefined && courseId !== '' && (
        <SyllabusFormModal courseId={courseId} item={lessonForm} nextWeek={lastWeek + 1} materials={materials} topics={topics} onClose={() => setLessonForm(undefined)} onSaved={onLessonSaved} />
      )}

      {materialForm !== undefined && courseId !== '' && (
        <MaterialFormModal courseId={courseId} material={materialForm} onClose={() => setMaterialForm(undefined)} onSaved={onMaterialSaved} />
      )}

      <ConfirmDeleteModal
        isOpen={deleting !== null}
        title={deleting?.kind === 'materials' ? 'Xóa tài liệu' : 'Xóa bài học'}
        itemName={deleting?.title || ''}
        isDeleting={isDeleting}
        onConfirm={() => void confirmDelete()}
        onCancel={() => { if (!isDeleting) setDeleting(null) }}
      />
    </div>
  )
}
