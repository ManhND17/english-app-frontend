import { useState, useEffect, useCallback } from 'react'
import { Users, Search, RefreshCw, Trash2, Plus, AlertCircle, CheckCircle2 } from 'lucide-react'
import { courseService } from '../../services/courseService'
import type { CourseStudentDetail } from '../../types'
import Pagination from '../common/Pagination'
import Button from '../common/Button'
import ConfirmDeleteModal from '../common/ConfirmDeleteModal'

export interface CourseStudentListProps {
  courseId?: number
  courseName?: string
  canManageStudents?: boolean
}

export default function CourseStudentList({
  courseId,
  courseName,
  canManageStudents = false,
}: CourseStudentListProps) {
  const [students, setStudents] = useState<CourseStudentDetail[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [page, setPage] = useState(0)
  const [size, setSize] = useState(10)
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState(0)

  // Xóa / Loại học viên
  const [deletingStudent, setDeletingStudent] = useState<CourseStudentDetail | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  // Thêm học viên modal state
  const [showAddModal, setShowAddModal] = useState(false)
  const [newStudentId, setNewStudentId] = useState('')
  const [adding, setAdding] = useState(false)

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim())
      setPage(0)
    }, 350)
    return () => clearTimeout(timer)
  }, [search])

  const fetchStudents = useCallback(async () => {
    if (!courseId) return
    setLoading(true)
    setError(null)
    try {
      const res = await courseService.getStudents(courseId, {
        page,
        size,
        keyword: debouncedSearch || undefined,
      })
      setStudents(res.content || [])
      setTotalPages(res.totalPages || 0)
      setTotalElements(res.totalElements || 0)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách học viên.')
    } finally {
      setLoading(false)
    }
  }, [courseId, page, size, debouncedSearch])

  useEffect(() => {
    if (courseId) {
      void fetchStudents()
    }
  }, [fetchStudents, courseId])

  const handleRemoveStudent = async () => {
    if (!courseId || !deletingStudent) return
    setIsDeleting(true)
    try {
      const studentId = deletingStudent.studentInfo?.id || deletingStudent.id
      await courseService.removeStudent(courseId, studentId)
      setNotice('Đã loại học viên khỏi khóa học.')
      setDeletingStudent(null)
      await fetchStudents()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể xóa học viên.')
    } finally {
      setIsDeleting(false)
    }
  }

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!courseId || !newStudentId.trim()) return
    const sId = Number(newStudentId.trim())
    if (isNaN(sId) || sId <= 0) {
      setError('Mã học viên (ID) phải là số nguyên dương.')
      return
    }
    setAdding(true)
    setError(null)
    try {
      await courseService.addStudent(courseId, sId)
      setNotice('Đã thêm học viên vào khóa học.')
      setNewStudentId('')
      setShowAddModal(false)
      await fetchStudents()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể thêm học viên vào khóa học.')
    } finally {
      setAdding(false)
    }
  }

  // Khi đang ở chế độ tạo mới khóa học (chưa có ID)
  if (!courseId) {
    return (
      <div className="cm-sub-card">
        <div className="cm-sub-header">
          <div className="cm-sub-title-wrap">
            <Users size={18} />
            <h3 className="cm-sub-title">Danh sách học viên trong khóa</h3>
          </div>
        </div>
        <div className="cm-empty">
          <Users size={32} />
          <strong>Chưa có thông tin học viên</strong>
          <span>Vui lòng lưu thông tin khóa học trước khi quản lý danh sách học viên.</span>
        </div>
      </div>
    )
  }

  return (
    <div className="cm-sub-card">
      <div className="cm-sub-header">
        <div className="cm-sub-title-wrap">
          <Users size={18} />
          <h3 className="cm-sub-title">
            Học viên khóa {courseName ? `"${courseName}"` : ''}
          </h3>
          <span className="cm-sub-badge">{totalElements} học viên</span>
        </div>

        <div className="cm-toolbar">
          <div className="cm-search-wrap" style={{ width: 220 }}>
            <Search size={15} />
            <input
              placeholder="Tìm theo tên học viên..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              aria-label="Tìm kiếm học viên"
            />
          </div>

          <Button
            variant="outline"
            size="icon"
            onClick={() => void fetchStudents()}
            disabled={loading}
            title="Làm mới"
            aria-label="Làm mới danh sách học viên"
          >
            <RefreshCw size={15} className={loading ? 'cm-spin' : ''} />
          </Button>

          {canManageStudents && (
            <Button
              variant="primary"
              size="sm"
              icon={<Plus size={15} />}
              onClick={() => setShowAddModal(true)}
            >
              Thêm học viên
            </Button>
          )}
        </div>
      </div>

      {notice && (
        <div style={{ margin: '12px 20px 0', padding: '10px 14px', background: '#ecfdf5', color: '#047857', borderRadius: 8, fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
          <CheckCircle2 size={16} />
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} style={{ marginLeft: 'auto', background: 'none', border: 0, cursor: 'pointer', color: '#047857' }}>✕</button>
        </div>
      )}

      {error && (
        <div style={{ margin: '12px 20px 0', padding: '10px 14px', background: '#fef2f2', color: '#b91c1c', borderRadius: 8, fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
          <AlertCircle size={16} />
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)} style={{ marginLeft: 'auto', background: 'none', border: 0, cursor: 'pointer', color: '#b91c1c' }}>✕</button>
        </div>
      )}

      <div className="cm-table-wrap">
        <table className="cm-table">
          <thead>
            <tr>
              <th style={{ width: 60 }}>#ID</th>
              <th>Học viên</th>
              <th>Email</th>
              <th>Ngày tham gia</th>
              <th>Bài nộp</th>
              <th>Điểm TB</th>
              {canManageStudents && <th style={{ width: 80, textAlign: 'center' }}>Thao tác</th>}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 4 }, (_, i) => (
                <tr key={i} className="cm-skeleton-row">
                  <td><span className="cm-sk cm-sk-code" /></td>
                  <td><span className="cm-sk cm-sk-text" /></td>
                  <td><span className="cm-sk cm-sk-text" /></td>
                  <td><span className="cm-sk cm-sk-date" /></td>
                  <td><span className="cm-sk cm-sk-badge" /></td>
                  <td><span className="cm-sk cm-sk-badge" /></td>
                  {canManageStudents && <td><span className="cm-sk cm-sk-actions" /></td>}
                </tr>
              ))
            ) : students.length === 0 ? (
              <tr>
                <td colSpan={canManageStudents ? 7 : 6}>
                  <div className="cm-empty">
                    <Users size={28} />
                    <strong>Chưa có học viên nào trong khóa học</strong>
                    <span>{debouncedSearch ? 'Không có học viên khớp với tìm kiếm.' : 'Hãy thêm học viên mới để bắt đầu giảng dạy.'}</span>
                  </div>
                </td>
              </tr>
            ) : (
              students.map(item => {
                const info = item.studentInfo
                const progress = item.studentProgress
                const studentName = info?.fullName || `Học viên #${item.id}`
                const initial = studentName.charAt(0).toUpperCase()
                return (
                  <tr key={item.id} className="cm-tr">
                    <td>
                      <span className="cm-code-badge">#{info?.id || item.id}</span>
                    </td>
                    <td>
                      <div className="cm-teacher-cell">
                        <div className="cm-teacher-avatar">{initial}</div>
                        <span>{studentName}</span>
                      </div>
                    </td>
                    <td>
                      <span style={{ color: '#64748b', fontSize: 13 }}>{info?.email || '—'}</span>
                    </td>
                    <td>
                      <span style={{ fontSize: 13, color: '#475569' }}>
                        {item.joinedAt ? new Date(item.joinedAt).toLocaleDateString('vi-VN') : '—'}
                      </span>
                    </td>
                    <td>
                      <span style={{ fontSize: 13, fontWeight: 600 }}>
                        {progress?.completedAssignments ?? 0} / {progress?.totalAssignments ?? 0}
                      </span>
                    </td>
                    <td>
                      <span className="cm-cefr-badge cm-cefr-b1" style={{ fontSize: 12 }}>
                        {progress?.averageScore != null ? Number(progress.averageScore).toFixed(1) : '—'}
                      </span>
                    </td>
                    {canManageStudents && (
                      <td style={{ textAlign: 'center' }}>
                        <button
                          type="button"
                          className="cm-icon-btn cm-icon-btn--danger"
                          title="Loại khỏi khóa học"
                          onClick={() => setDeletingStudent(item)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </td>
                    )}
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {totalElements > size && (
        <Pagination
          page={page}
          totalPages={totalPages}
          totalElements={totalElements}
          itemName="học viên"
          loading={loading}
          size={size}
          onPageChange={setPage}
          onSizeChange={newSize => {
            setSize(newSize)
            setPage(0)
          }}
        />
      )}

      {/* Modal xác nhận loại học viên */}
      <ConfirmDeleteModal
        isOpen={deletingStudent !== null}
        title="Xác nhận loại học viên"
        itemName={deletingStudent ? `học viên "${deletingStudent.studentInfo?.fullName || deletingStudent.id}" khỏi khóa học` : ''}
        isDeleting={isDeleting}
        onConfirm={() => void handleRemoveStudent()}
        onCancel={() => {
          if (!isDeleting) setDeletingStudent(null)
        }}
      />

      {/* Modal Thêm học viên */}
      {showAddModal && (
        <div className="tm-overlay" role="dialog" aria-modal="true" onClick={e => { if (e.target === e.currentTarget && !adding) setShowAddModal(false) }}>
          <div className="tm-modal tm-modal-sm">
            <div className="tm-modal-header">
              <h2 className="tm-modal-title">Thêm học viên vào khóa</h2>
              <button
                type="button"
                className="cm-icon-btn"
                onClick={() => setShowAddModal(false)}
                disabled={adding}
                aria-label="Đóng"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleAddStudent}>
              <div className="tm-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <p style={{ margin: 0, fontSize: 13, color: '#475569' }}>
                  Nhập mã định danh (User ID) của học viên cần thêm vào khóa học <strong>{courseName}</strong>.
                </p>
                <div className="cm-field">
                  <label className="cm-label" htmlFor="new-student-id">Mã học viên (User ID) <span className="cm-required">*</span></label>
                  <input
                    id="new-student-id"
                    className="cm-input"
                    type="number"
                    min="1"
                    placeholder="Ví dụ: 12"
                    value={newStudentId}
                    onChange={e => setNewStudentId(e.target.value)}
                    required
                    disabled={adding}
                    autoFocus
                  />
                </div>
              </div>
              <div className="tm-modal-footer">
                <Button variant="secondary" onClick={() => setShowAddModal(false)} disabled={adding}>
                  Hủy
                </Button>
                <Button variant="primary" type="submit" loading={adding} loadingText="Đang thêm...">
                  Xác nhận thêm
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
