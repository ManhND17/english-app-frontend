import { FormEvent, memo, useCallback, useEffect, useState } from 'react'
import { BookOpen, Eye, Lock, Pencil, Plus, RefreshCw, Search, Tags, Trash2, Unlock } from 'lucide-react'
import MessageComponent from '../components/MessageComponent'
import Pagination from '../components/common/Pagination'
import ConfirmDeleteModal from '../components/common/ConfirmDeleteModal'
import Button from '../components/common/Button'
import KpiCard from '../components/common/KpiCard'
import TopicDetailView from '../components/topics/TopicDetailView'
import { topicService } from '../services/topicService'
import { uploadService } from '../services/uploadService'
import type { Topic, TopicPayload } from '../types'
import { optimizedImageUrl } from '../utils/image'
import ScrollArea from '../components/common/ScrollArea'
import { useDebouncedSearch } from '../hooks/useDebouncedSearch'
import { ContentScopeBadge } from '../components/common/ContentScopeField'
import { usePagination } from '../hooks/usePagination'

export interface TopicManagementPageProps {
  canManage: boolean
}

type StatusFilter = 'all' | 'active' | 'inactive'
type FormErrors = Partial<Record<'nameEn' | 'nameVi', string>>
const emptyForm: TopicPayload = { nameEn: '', nameVi: '', iconUrl: '', isActive: true, contentScope: 'SYSTEM' }

function TopicManagementPage({ canManage }: TopicManagementPageProps) {
  const [topics, setTopics] = useState<Topic[]>([])
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')
  const { page, size, setPage, setSize } = usePagination({ defaultSize: 10 })
  const [totalPages, setTotalPages] = useState(0)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  // View state: 'list' hoặc 'detail' (kiêm chỉnh sửa)
  const [currentView, setCurrentView] = useState<'list' | 'detail'>('list')
  const [activeTopic, setActiveTopic] = useState<Topic | null>(null)

  // Form states
  const [form, setForm] = useState<TopicPayload>(emptyForm)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [formErrors, setFormErrors] = useState<FormErrors>({})

  // Delete modal states
  const [deleting, setDeleting] = useState<Topic | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await topicService.list({
        page,
        size,
        nameSearch: search || undefined,
        isActive: status === 'all' ? undefined : status === 'active',
      })
      setTopics(res.content)
      setTotalPages(res.totalPages)
      setTotal(res.totalElements)

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách chủ đề.')
    } finally {
      setLoading(false)
    }
  }, [page, size, search, status])

  useEffect(() => {
    void load()
  }, [load])

  useDebouncedSearch(searchInput, value => { setPage(0); setSearch(value) })

  // Navigation handlers
  const openCreate = () => {
    setActiveTopic(null)
    setForm(emptyForm)
    setFormErrors({})
    setCurrentView('detail')
  }

  const openDetail = (topic: Topic) => {
    setActiveTopic(topic)
    setForm({
      nameEn: topic.nameEn,
      nameVi: topic.nameVi,
      iconUrl: topic.iconUrl ?? '',
      isActive: topic.isActive,
      contentScope: topic.contentScope ?? 'SYSTEM',
    })
    setFormErrors({})
    setCurrentView('detail')
  }

  const handleBack = () => {
    if (saving || uploading) return
    setCurrentView('list')
    setActiveTopic(null)
    setForm(emptyForm)
    setFormErrors({})
  }

  const validateForm = (): boolean => {
    const errs: FormErrors = {}
    if (!form.nameEn.trim()) errs.nameEn = 'Tên tiếng Anh là bắt buộc.'
    else if (form.nameEn.trim().length > 100) errs.nameEn = 'Không được vượt quá 100 ký tự.'
    if (!form.nameVi.trim()) errs.nameVi = 'Tên tiếng Việt là bắt buộc.'
    else if (form.nameVi.trim().length > 100) errs.nameVi = 'Không được vượt quá 100 ký tự.'
    setFormErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!validateForm()) return
    setSaving(true)
    try {
      const payload: TopicPayload = {
        ...form,
        nameEn: form.nameEn.trim(),
        nameVi: form.nameVi.trim(),
        iconUrl: form.iconUrl?.trim() || undefined,
      }
      if (activeTopic) {
        const updated = await topicService.update(activeTopic.id, payload)
        setNotice('Đã lưu thay đổi chủ đề.')
        setActiveTopic(updated)
        setForm({
          nameEn: updated.nameEn,
          nameVi: updated.nameVi,
          iconUrl: updated.iconUrl ?? '',
          isActive: updated.isActive,
          contentScope: updated.contentScope ?? 'SYSTEM',
        })
        await load()
      } else {
        const created = await topicService.create(payload)
        setNotice('Đã tạo chủ đề mới.')
        setActiveTopic(created)
        setForm({
          nameEn: created.nameEn,
          nameVi: created.nameVi,
          iconUrl: created.iconUrl ?? '',
          isActive: created.isActive,
          contentScope: created.contentScope ?? 'SYSTEM',
        })
        await load()
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu chủ đề.')
    } finally {
      setSaving(false)
    }
  }

  const handleUploadImage = async (file: File) => {
    setUploading(true)
    setError('')
    try {
      const uploaded = await uploadService.image(file)
      setForm(current => ({ ...current, iconUrl: uploaded.url }))
      setNotice('Đã tải ảnh lên thành công.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải ảnh lên.')
    } finally {
      setUploading(false)
    }
  }

  const handleToggleActive = async (topic: Topic) => {
    try {
      await topicService.setActive(topic.id, !topic.isActive)
      setNotice(topic.isActive ? 'Đã tạm ngưng chủ đề.' : 'Đã kích hoạt chủ đề.')
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể thay đổi trạng thái.')
    }
  }

  const handleDelete = (topic: Topic) => {
    setDeleting(topic)
  }

  const confirmDelete = async () => {
    if (!deleting) return
    setIsDeleting(true)
    try {
      await topicService.remove(deleting.id)
      setNotice('Đã xóa chủ đề.')
      if (currentView === 'detail' && activeTopic?.id === deleting.id) {
        setCurrentView('list')
        setActiveTopic(null)
      }
      if (topics.length === 1 && page > 0) setPage(p => p - 1)
      else await load()
      setDeleting(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể xóa chủ đề.')
    } finally {
      setIsDeleting(false)
    }
  }

  // ── Render Màn hình Xem chi tiết & Sửa (Unified View) ───────────
  if (currentView === 'detail') {
    return (
      <div className="tm-page">
        <MessageComponent type="error" message={error} onClose={() => setError('')} />
        <MessageComponent type="success" message={notice} onClose={() => setNotice('')} />

        <TopicDetailView
          topic={activeTopic}
          form={form}
          errors={formErrors}
          saving={saving}
          uploading={uploading}
          canManage={canManage}
          onBack={handleBack}
          onChange={setForm}
          onUpload={handleUploadImage}
          onSubmit={handleSubmit}
        />
      </div>
    )
  }

  // ── Render Màn hình Danh sách chủ đề (List View) ───────────────
  const activeCount = topics.filter(topic => topic.isActive).length
  const vocabularyCount = topics.reduce((sum, topic) => sum + (topic.vocabularyCount ?? 0), 0)
  const filtersActive = search.trim() !== '' || status !== 'all'

  return (
    <div className="sm-page">
      <MessageComponent type="error" message={error} onClose={() => setError('')} />
      <MessageComponent type="success" message={notice} onClose={() => setNotice('')} />

      <div className="sm-kpi-grid">
        <KpiCard icon={<Tags size={18} />} label="Tổng chủ đề" value={String(total)} sub={filtersActive ? 'Theo bộ lọc hiện tại' : 'Toàn hệ thống'} />
        <KpiCard icon={<Unlock size={18} />} label="Đang hoạt động" value={String(activeCount)} sub="Trong danh sách đang hiển thị" />
        <KpiCard icon={<Lock size={18} />} label="Tạm ngưng" value={String(topics.length - activeCount)} sub="Trong danh sách đang hiển thị" />
        <KpiCard icon={<BookOpen size={18} />} label="Từ vựng" value={String(vocabularyCount)} sub="Trong các chủ đề đang hiển thị" />
      </div>

      <section className="sm-card sm-list-card">
        <div className="sm-list-toolbar">
          <div className="sm-toolbar-filters">
            <label className="sm-search-wrap">
              <Search size={15} />
              <input value={searchInput} onChange={event => setSearchInput(event.target.value)} placeholder="Tìm theo tên tiếng Anh hoặc tiếng Việt..." aria-label="Tìm kiếm chủ đề" />
            </label>
            <select className="cm-select" value={status} aria-label="Lọc theo trạng thái" onChange={event => { setPage(0); setStatus(event.target.value as StatusFilter) }}>
              <option value="all">Tất cả trạng thái</option>
              <option value="active">Đang hoạt động</option>
              <option value="inactive">Tạm ngưng</option>
            </select>
          </div>
          <div className="sm-list-actions">
            <Button variant="outline" size="icon" title="Làm mới" aria-label="Làm mới danh sách chủ đề" disabled={loading} onClick={() => void load()}>
              <RefreshCw size={15} className={loading ? 'cm-spin' : ''} />
            </Button>
            {canManage && <Button variant="primary" icon={<Plus size={16} />} onClick={openCreate}>Thêm chủ đề</Button>}
          </div>
        </div>

        <ScrollArea direction="horizontal" className="sm-table-wrap">
          <table className="sm-table sm-student-table">
            <thead>
              <tr>
                <th>Chủ đề</th>
                <th>Số từ vựng</th>
                <th className="sm-col-status">Trạng thái</th>
                <th className="sm-col-actions">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? Array.from({ length: 5 }, (_, index) => (
                <tr key={index} className="cm-skeleton-row">
                  <td><span className="cm-sk cm-sk-text" /></td><td><span className="cm-sk cm-sk-badge" /></td>
                  <td><span className="cm-sk cm-sk-badge" /></td><td><span className="cm-sk cm-sk-actions" /></td>
                </tr>
              )) : topics.length === 0 ? (
                <tr><td colSpan={4}><div className="sm-empty"><Tags size={32} />
                  <strong>{filtersActive ? 'Không có chủ đề phù hợp' : 'Chưa có chủ đề nào'}</strong>
                  <span>{filtersActive ? 'Thử đổi từ khóa hoặc bộ lọc.' : canManage ? 'Bấm "Thêm chủ đề" để tạo chủ đề đầu tiên.' : 'Chưa có chủ đề nào trong hệ thống.'}</span>
                </div></td></tr>
              ) : topics.map(topic => (
                <TopicRow key={topic.id} topic={topic} canManage={canManage} onView={openDetail} onToggle={handleToggleActive} onDelete={handleDelete} />
              ))}
            </tbody>
          </table>
        </ScrollArea>

        {total > 0 && (
          <Pagination page={page} totalPages={totalPages} totalElements={total} itemName="chủ đề" loading={loading} size={size} onPageChange={setPage} onSizeChange={setSize} />
        )}
      </section>

      <ConfirmDeleteModal
        isOpen={deleting !== null}
        title="Xóa chủ đề"
        itemName={deleting ? `chủ đề "${deleting.nameEn}"` : ''}
        isDeleting={isDeleting}
        onConfirm={() => void confirmDelete()}
        onCancel={() => { if (!isDeleting) setDeleting(null) }}
      />
    </div>
  )
}

/* ── Sub-components ───────────────────────────────────────── */

interface TopicRowProps {
  topic: Topic
  canManage: boolean
  onView: (topic: Topic) => void
  onToggle: (topic: Topic) => void
  onDelete: (topic: Topic) => void
}

/** Same row layout as the course list: tile + names, figures, status pill, icon actions. */
function TopicRow({ topic, canManage, onView, onToggle, onDelete }: TopicRowProps) {
  return (
    <tr className={`sm-row${topic.isActive ? '' : ' sm-row--inactive'}`}>
      <td>
        <button type="button" className="sm-student-cell" onClick={() => onView(topic)} title="Xem chi tiết chủ đề">
          {topic.iconUrl
            ? <img className="cm-course-tile tm-topic-tile-img" src={optimizedImageUrl(topic.iconUrl, 'thumb')} alt="" width={40} height={40} loading="lazy" decoding="async" />
            : <span className="cm-course-tile" aria-hidden="true">{topic.nameEn.charAt(0).toUpperCase()}</span>}
          <span className="sm-student-meta cm-course-meta">
            <strong title={topic.nameEn}>{topic.nameEn}</strong>
            <span title={topic.nameVi}>{topic.nameVi}</span>
          </span>
        </button>
      </td>
      <td><span className="cm-level">{topic.vocabularyCount} từ</span></td>
      <td>
        <span className={`sm-status ${topic.isActive ? 'sm-status--active' : 'sm-status--inactive'}`}>
          <i aria-hidden="true" />{topic.isActive ? 'Đang hoạt động' : 'Tạm ngưng'}
        </span>
        <ContentScopeBadge scope={topic.contentScope} />
      </td>
      <td>
        <div className="sm-actions-wrap">
          <Button variant="ghost" size="icon" className="app-btn--sm" title={canManage ? 'Xem & chỉnh sửa' : 'Xem chi tiết'} aria-label="Xem chi tiết" onClick={() => onView(topic)}>
            {canManage ? <Pencil size={15} /> : <Eye size={16} />}
          </Button>
          {canManage && (
            <>
              <Button variant="ghost" size="icon" className="app-btn--sm" title={topic.isActive ? 'Tạm ngưng chủ đề' : 'Kích hoạt lại chủ đề'} aria-label={topic.isActive ? 'Tạm ngưng chủ đề' : 'Kích hoạt lại chủ đề'} onClick={() => void onToggle(topic)}>
                {topic.isActive ? <Lock size={15} /> : <Unlock size={15} />}
              </Button>
              <Button variant="ghost" size="icon" className="app-btn--sm cc-danger-button" title="Xóa chủ đề" aria-label="Xóa chủ đề" onClick={() => void onDelete(topic)}><Trash2 size={15} /></Button>
            </>
          )}
        </div>
      </td>
    </tr>
  )
}

export default memo(TopicManagementPage)
