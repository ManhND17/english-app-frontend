import { FormEvent, memo, useCallback, useEffect, useState } from 'react'
import { Edit3, Plus, RefreshCw, Search, Tags, Trash2 } from 'lucide-react'
import MessageComponent from '../components/MessageComponent'
import Pagination from '../components/common/Pagination'
import ConfirmDeleteModal from '../components/common/ConfirmDeleteModal'
import Button from '../components/common/Button'
import TopicDetailView from '../components/topics/TopicDetailView'
import { topicService } from '../services/topicService'
import { uploadService } from '../services/uploadService'
import type { Topic, TopicPayload } from '../types'
import { optimizedImageUrl } from '../utils/image'
import ScrollArea from '../components/common/ScrollArea'

export interface TopicManagementPageProps {
  canManage: boolean
}

type StatusFilter = 'all' | 'active' | 'inactive'
type FormErrors = Partial<Record<'nameEn' | 'nameVi', string>>
const emptyForm: TopicPayload = { nameEn: '', nameVi: '', iconUrl: '', isActive: true }

function TopicManagementPage({ canManage }: TopicManagementPageProps) {
  const [topics, setTopics] = useState<Topic[]>([])
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [page, setPage] = useState(0)
  const [size, setSize] = useState(10)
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

  useEffect(() => {
    const t = window.setTimeout(() => {
      setPage(0)
      setSearch(searchInput.trim())
    }, 400)
    return () => window.clearTimeout(t)
  }, [searchInput])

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
  return (
    <div className="tm-page">
      <MessageComponent type="error" message={error} onClose={() => setError('')} />
      <MessageComponent type="success" message={notice} onClose={() => setNotice('')} />

      {/* ── Header Toolbar ─────────────────────────── */}
      <div className="tm-header">
        <div className="tm-toolbar">
          <label className="tm-search-wrap">
            <Search size={16} />
            <input
              value={searchInput}
              onChange={e => setSearchInput(e.target.value)}
              placeholder="Tìm theo tên tiếng Anh hoặc tiếng Việt..."
              aria-label="Tìm kiếm chủ đề"
            />
          </label>
          <select
            className="tm-select"
            value={status}
            onChange={e => {
              setPage(0)
              setStatus(e.target.value as StatusFilter)
            }}
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="active">Đang hoạt động</option>
            <option value="inactive">Tạm ngưng</option>
          </select>
          <Button
            variant="outline"
            size="icon"
            onClick={() => void load()}
            disabled={loading}
            title="Làm mới"
            aria-label="Làm mới danh sách"
          >
            <RefreshCw size={16} className={loading ? 'tm-spin' : ''} />
          </Button>
        </div>

        {canManage && (
          <Button variant="primary" icon={<Plus size={16} />} onClick={openCreate}>
            Thêm chủ đề
          </Button>
        )}
      </div>

      {/* ── Table card ─────────────────────────────── */}
      <div className="tm-card">
        <ScrollArea direction="horizontal" className="tm-table-wrap">
          <table className="tm-table">
            <thead>
              <tr>
                <th className="tm-th-icon">Icon</th>
                <th>Chủ đề</th>
                <th>Số từ vựng</th>
                <th>Trạng thái</th>
                {canManage && <th className="tm-th-action">Thao tác</th>}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 6 }, (_, i) => (
                  <SkeletonRow key={i} canManage={canManage} />
                ))
              ) : topics.length === 0 ? (
                <tr>
                  <td colSpan={canManage ? 5 : 4}>
                    <div className="tm-empty">
                      <Tags size={36} />
                      <strong>Chưa có chủ đề nào</strong>
                      <span>Hãy thay đổi bộ lọc hoặc thêm chủ đề mới.</span>
                    </div>
                  </td>
                </tr>
              ) : (
                topics.map(topic => (
                  <TopicRow
                    key={topic.id}
                    topic={topic}
                    canManage={canManage}
                    onView={openDetail}
                    onEdit={openDetail}
                    onToggle={handleToggleActive}
                    onDelete={handleDelete}
                  />
                ))
              )}
            </tbody>
          </table>
        </ScrollArea>

        <Pagination
          page={page}
          totalPages={totalPages}
          totalElements={total}
          itemName="chủ đề"
          loading={loading}
          size={size}
          onPageChange={setPage}
          onSizeChange={newSize => {
            setSize(newSize)
            setPage(0)
          }}
        />
      </div>

      {/* ── Modal xác nhận xóa ─────────────────────── */}
      <ConfirmDeleteModal
        isOpen={deleting !== null}
        itemName={deleting ? `chủ đề "${deleting.nameEn}"` : ''}
        isDeleting={isDeleting}
        onConfirm={() => void confirmDelete()}
        onCancel={() => {
          if (!isDeleting) setDeleting(null)
        }}
      />
    </div>
  )
}

/* ── Sub-components ───────────────────────────────────────── */

interface TopicRowProps {
  topic: Topic
  canManage: boolean
  onView: (t: Topic) => void
  onEdit: (t: Topic) => void
  onToggle: (t: Topic) => void
  onDelete: (t: Topic) => void
}

function TopicRow({ topic, canManage, onView, onEdit, onToggle, onDelete }: TopicRowProps) {
  return (
    <tr className="tm-tr">
      <td>
        {topic.iconUrl ? (
          <img className="tm-icon-img" src={optimizedImageUrl(topic.iconUrl, 'thumb')} alt="" width={40} height={40} loading="lazy" decoding="async" />
        ) : (
          <div className="tm-icon-fallback">{topic.nameEn.charAt(0).toUpperCase()}</div>
        )}
      </td>
      <td>
        <button className="tm-topic-cell" type="button" onClick={() => onView(topic)}>
          <strong>{topic.nameEn}</strong>
          <span>{topic.nameVi}</span>
        </button>
      </td>
      <td>
        <div className="tm-vocab-cell">
          <strong>{topic.vocabularyCount}</strong>
          <span>từ vựng</span>
        </div>
      </td>
      <td>
        {canManage ? (
          <label className="tm-toggle-wrap">
            <input
              className="tm-toggle-input"
              type="checkbox"
              checked={Boolean(topic.isActive)}
              onChange={() => void onToggle(topic)}
            />
            <span
              className="tm-toggle"
              aria-hidden="true"
              title={topic.isActive ? 'Hoạt động' : 'Tạm ngưng'}
            />
          </label>
        ) : (
          <label className="tm-toggle-wrap tm-toggle-wrap--disabled">
            <input
              className="tm-toggle-input"
              type="checkbox"
              checked={Boolean(topic.isActive)}
              readOnly
              disabled
            />
            <span
              className="tm-toggle tm-toggle--disabled"
              aria-hidden="true"
              title={topic.isActive ? 'Hoạt động' : 'Tạm ngưng'}
            />
          </label>
        )}
      </td>
      {canManage && (
        <td>
          <div className="tm-actions">
            <button
              className="tm-icon-btn"
              type="button"
              title="Chỉnh sửa & Chi tiết"
              onClick={() => onEdit(topic)}
            >
              <Edit3 size={16} />
            </button>
            <button
              className="tm-icon-btn tm-icon-btn--danger"
              type="button"
              title="Xóa"
              onClick={() => void onDelete(topic)}
            >
              <Trash2 size={16} />
            </button>
          </div>
        </td>
      )}
    </tr>
  )
}

function SkeletonRow({ canManage }: { canManage: boolean }) {
  return (
    <tr className="tm-skeleton-row">
      <td><span className="tm-sk tm-sk-icon" /></td>
      <td><span className="tm-sk tm-sk-text" /></td>
      <td><span className="tm-sk tm-sk-num" /></td>
      <td><span className="tm-sk tm-sk-badge" /></td>
      {canManage && <td><span className="tm-sk tm-sk-actions" /></td>}
    </tr>
  )
}

export default memo(TopicManagementPage)
