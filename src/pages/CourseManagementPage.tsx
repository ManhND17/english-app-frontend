import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react'
import { Edit3, Eye, GraduationCap, Lock, Plus, RefreshCw, Search, Trash2, Unlock, Users } from 'lucide-react'
import MessageComponent from '../components/MessageComponent'
import Pagination from '../components/common/Pagination'
import ConfirmDeleteModal from '../components/common/ConfirmDeleteModal'
import Button from '../components/common/Button'
import CourseDetailView from '../components/courses/CourseDetailView'
import { courseService } from '../services/courseService'
import type { CefrLevel, Course, CoursePayload, UserSummary } from '../types'

export interface CourseManagementPageProps {
  role: 'ADMIN' | 'TEACHER'
}

type StatusFilter = 'all' | 'active' | 'inactive'
type CefrFilter = 'all' | CefrLevel
type FormErrors = Partial<Record<'name' | 'teacherId' | 'startDate' | 'endDate', string>>

const emptyForm: CoursePayload = {
  name: '',
  teacherId: '',
  description: '',
  cefrTarget: '',
  startDate: '',
  endDate: '',
  isActive: true,
}

export default function CourseManagementPage({ role }: CourseManagementPageProps) {
  const canManage = role === 'ADMIN'

  const [courses, setCourses] = useState<Course[]>([])
  const [teachers, setTeachers] = useState<UserSummary[]>([])
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [cefrFilter, setCefrFilter] = useState<CefrFilter>('all')
  const [teacherFilter, setTeacherFilter] = useState<number | 'all'>('all')

  const [page, setPage] = useState(0)
  const [size, setSize] = useState(10)
  const [totalPages, setTotalPages] = useState(0)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  // View state: 'list' hoặc 'detail' (gộp xem và chỉnh sửa)
  const [currentView, setCurrentView] = useState<'list' | 'detail'>('list')
  const [activeCourse, setActiveCourse] = useState<Course | null>(null)

  // Form states
  const [form, setForm] = useState<CoursePayload>(emptyForm)
  const [saving, setSaving] = useState(false)
  const [formErrors, setFormErrors] = useState<FormErrors>({})

  // Delete modal states
  const [deleting, setDeleting] = useState<Course | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  // Tải danh sách giáo viên để map tên và chọn
  useEffect(() => {
    void (async () => {
      const list = await courseService.getTeachers()
      setTeachers(list)
    })()
  }, [])

  // Map teacherId -> teacherName để tra cứu nhanh
  const teacherNameMap = useMemo(() => {
    const map = new Map<number, string>()
    teachers.forEach(t => {
      map.set(t.id, t.fullName)
    })
    return map
  }, [teachers])

  // Tải danh sách khóa học từ backend
  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = canManage
        ? await courseService.listForAdmin({
            page,
            size,
            teacherId: teacherFilter === 'all' ? undefined : teacherFilter,
          })
        : await courseService.listForTeacher({ page, size })

      const mapped = (res.content || []).map(c => ({
        ...c,
        teacherName: teacherNameMap.get(c.teacherId) || c.teacherName,
      }))
      setCourses(mapped)
      setTotalPages(res.totalPages || 0)
      setTotal(res.totalElements || 0)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách khóa học.')
    } finally {
      setLoading(false)
    }
  }, [canManage, page, size, teacherFilter, teacherNameMap])

  useEffect(() => {
    void load()
  }, [load])

  // Debounce search 400ms
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPage(0)
      setSearch(searchInput.trim().toLowerCase())
    }, 400)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  // Lọc dữ liệu client-side kết hợp nếu backend chưa hỗ trợ query search/status/cefr
  const filteredCourses = useMemo(() => {
    return courses.filter(c => {
      // Tìm theo tên
      if (search && !c.name.toLowerCase().includes(search)) {
        return false
      }
      // Lọc trạng thái
      if (status === 'active' && !c.isActive) return false
      if (status === 'inactive' && c.isActive) return false
      // Lọc CEFR
      if (cefrFilter !== 'all' && c.cefrTarget !== cefrFilter) return false
      return true
    })
  }, [courses, search, status, cefrFilter])

  // ── Điều hướng Views ───────────────────────────────────────
  const openCreate = () => {
    setActiveCourse(null)
    setForm(emptyForm)
    setFormErrors({})
    setCurrentView('detail')
  }

  const openDetail = (course: Course) => {
    setActiveCourse(course)
    setForm({
      name: course.name,
      teacherId: course.teacherId || '',
      description: course.description || '',
      cefrTarget: course.cefrTarget || '',
      startDate: course.startDate || '',
      endDate: course.endDate || '',
      isActive: course.isActive,
    })
    setFormErrors({})
    setCurrentView('detail')
  }

  const handleBack = () => {
    if (saving) return
    setCurrentView('list')
    setActiveCourse(null)
    setForm(emptyForm)
    setFormErrors({})
  }

  // ── Validate Form ──────────────────────────────────────────
  const validateForm = (): boolean => {
    const errs: FormErrors = {}
    if (!form.name.trim()) {
      errs.name = 'Tên khóa học là bắt buộc.'
    } else if (form.name.trim().length > 150) {
      errs.name = 'Tên khóa học không được vượt quá 150 ký tự.'
    }

    if (!form.teacherId) {
      errs.teacherId = 'Vui lòng chọn giáo viên phụ trách.'
    }

    if (form.startDate && form.endDate) {
      if (new Date(form.startDate) > new Date(form.endDate)) {
        errs.endDate = 'Ngày kết thúc không được nhỏ hơn ngày bắt đầu.'
      }
    }

    setFormErrors(errs)
    return Object.keys(errs).length === 0
  }

  // ── Xử lý Lưu form (Tạo / Sửa) ─────────────────────────────
  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!canManage) return
    if (!validateForm()) return

    setSaving(true)
    setError('')
    try {
      const payload: CoursePayload = {
        name: form.name.trim(),
        teacherId: Number(form.teacherId),
        description: form.description?.trim() || undefined,
        cefrTarget: form.cefrTarget || undefined,
        startDate: form.startDate || undefined,
        endDate: form.endDate || undefined,
        isActive: form.isActive,
      }

      if (activeCourse) {
        const updated = await courseService.update(activeCourse.id, payload)
        setNotice('Đã lưu thay đổi khóa học.')
        setActiveCourse({
          ...updated,
          teacherName: teacherNameMap.get(updated.teacherId) || activeCourse.teacherName,
        })
        setForm({
          name: updated.name,
          teacherId: updated.teacherId,
          description: updated.description || '',
          cefrTarget: updated.cefrTarget || '',
          startDate: updated.startDate || '',
          endDate: updated.endDate || '',
          isActive: updated.isActive,
        })
        await load()
      } else {
        const created = await courseService.create(payload)
        setNotice('Đã tạo khóa học mới thành công.')
        setActiveCourse({
          ...created,
          teacherName: teacherNameMap.get(created.teacherId),
        })
        setForm({
          name: created.name,
          teacherId: created.teacherId,
          description: created.description || '',
          cefrTarget: created.cefrTarget || '',
          startDate: created.startDate || '',
          endDate: created.endDate || '',
          isActive: created.isActive,
        })
        await load()
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu khóa học.')
    } finally {
      setSaving(false)
    }
  }

  // ── Bật / Tắt trạng thái nhanh ─────────────────────────────
  const handleToggleActive = async (course: Course) => {
    if (!canManage) return
    setError('')
    setNotice('')
    try {
      await courseService.setActive(course.id, !course.isActive)
      setNotice(
        course.isActive
          ? 'Đã khóa khóa học thành công.'
          : 'Đã mở khóa khóa học thành công.'
      )
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể thay đổi trạng thái khóa học.')
    }
  }

  // ── Xử lý Xóa khóa học ─────────────────────────────────────
  const handleDelete = (course: Course) => {
    if (!canManage) return
    setDeleting(course)
  }

  const confirmDelete = async () => {
    if (!deleting || !canManage) return
    setIsDeleting(true)
    setError('')
    try {
      await courseService.remove(deleting.id)
      setNotice(`Đã xóa khóa học "${deleting.name}".`)
      if (currentView === 'detail' && activeCourse?.id === deleting.id) {
        setCurrentView('list')
        setActiveCourse(null)
      }
      if (courses.length === 1 && page > 0) {
        setPage(p => p - 1)
      } else {
        await load()
      }
      setDeleting(null)
    } catch (err) {
      const msg = err instanceof Error ? err.message : ''
      if (
        msg.includes('dependent') ||
        msg.includes('9009') ||
        msg.includes('409') ||
        msg.includes('dữ liệu') ||
        msg.includes('liên quan')
      ) {
        setError(
          'Không thể xóa khóa học vì đã có học viên, bài tập hoặc tài liệu giảng dạy liên kết. Hãy chuyển trạng thái sang "Tạm ngưng" thay vì xóa.'
        )
      } else {
        setError(msg || 'Không thể xóa khóa học.')
      }
    } finally {
      setIsDeleting(false)
    }
  }

  // ── Render Chế độ Chi tiết & Sửa (Unified Detail-Edit View) ─
  if (currentView === 'detail') {
    return (
      <div className="cm-page">
        <MessageComponent type="error" message={error} onClose={() => setError('')} />
        <MessageComponent type="success" message={notice} onClose={() => setNotice('')} />

        <CourseDetailView
          course={activeCourse}
          form={form}
          errors={formErrors}
          saving={saving}
          canManage={canManage}
          role={role}
          teachers={teachers}
          onBack={handleBack}
          onChange={setForm}
          onSubmit={handleSubmit}
        />
      </div>
    )
  }

  // ── Render Chế độ Danh sách (List View) ─────────────────────
  return (
    <div className="cm-page">
      <MessageComponent type="error" message={error} onClose={() => setError('')} />
      <MessageComponent type="success" message={notice} onClose={() => setNotice('')} />

      {/* ── Header Toolbar ─────────────────────────────────── */}
      <div className="cm-header">
        <div className="cm-header-left">
          <span className="cm-eyebrow">
            {role === 'ADMIN' ? 'Hệ thống Quản lý Đào tạo' : 'Lớp học Giảng dạy'}
          </span>
          <div className="cm-title-row">
            <h1 className="cm-title">
              {role === 'ADMIN' ? 'Quản lý khóa học' : 'Khóa học phụ trách'}
            </h1>
            <span className="cm-count-badge">{total} khóa</span>
          </div>
        </div>

        <div className="cm-toolbar">
          {/* Ô tìm kiếm */}
          <label className="cm-search-wrap">
            <Search size={16} />
            <input
              value={searchInput}
              onChange={e => setSearchInput(e.target.value)}
              placeholder="Tìm theo tên khóa học..."
              aria-label="Tìm kiếm khóa học"
            />
          </label>

          {/* Lọc Trạng thái */}
          <select
            className="cm-select"
            value={status}
            onChange={e => {
              setPage(0)
              setStatus(e.target.value as StatusFilter)
            }}
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="active">Đang mở</option>
            <option value="inactive">Tạm ngưng</option>
          </select>

          {/* Lọc Trình độ CEFR */}
          <select
            className="cm-select"
            value={cefrFilter}
            onChange={e => {
              setPage(0)
              setCefrFilter(e.target.value as CefrFilter)
            }}
          >
            <option value="all">Tất cả cấp độ</option>
            <option value="A1">CEFR A1</option>
            <option value="A2">CEFR A2</option>
            <option value="B1">CEFR B1</option>
            <option value="B2">CEFR B2</option>
            <option value="C1">CEFR C1</option>
            <option value="C2">CEFR C2</option>
          </select>

          {/* Lọc theo Giáo viên (chỉ dành cho ADMIN) */}
          {canManage && (
            <select
              className="cm-select"
              value={teacherFilter}
              onChange={e => {
                setPage(0)
                setTeacherFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))
              }}
            >
              <option value="all">Tất cả giáo viên</option>
              {teachers.map(t => (
                <option key={t.id} value={t.id}>
                  {t.fullName}
                </option>
              ))}
            </select>
          )}

          {/* Nút Làm mới */}
          <Button
            variant="outline"
            size="icon"
            onClick={() => void load()}
            disabled={loading}
            title="Làm mới danh sách"
            aria-label="Làm mới danh sách"
          >
            <RefreshCw size={16} className={loading ? 'cm-spin' : ''} />
          </Button>

          {/* Nút Thêm khóa học (Chỉ ADMIN) */}
          {canManage && (
            <Button variant="primary" icon={<Plus size={16} />} onClick={openCreate}>
              Thêm khóa học
            </Button>
          )}
        </div>
      </div>

      {/* ── Table Card ─────────────────────────────────────── */}
      <div className="cm-card">
        <div className="cm-table-wrap">
          <table className="cm-table">
            <thead>
              <tr>
                <th style={{ width: 80 }}>Mã khóa</th>
                <th>Khóa học</th>
                <th>Mục tiêu</th>
                <th>Giáo viên phụ trách</th>
                <th>Thời gian đào tạo</th>
                <th>Trạng thái</th>
                <th style={{ width: 90, textAlign: 'center' }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 5 }, (_, i) => (
                  <tr key={i} className="cm-skeleton-row">
                    <td><span className="cm-sk cm-sk-code" /></td>
                    <td><span className="cm-sk cm-sk-text" /></td>
                    <td><span className="cm-sk cm-sk-badge" /></td>
                    <td><span className="cm-sk cm-sk-teacher" /></td>
                    <td><span className="cm-sk cm-sk-date" /></td>
                    <td><span className="cm-sk cm-sk-toggle" /></td>
                    <td><span className="cm-sk cm-sk-actions" /></td>
                  </tr>
                ))
              ) : filteredCourses.length === 0 ? (
                <tr>
                  <td colSpan={7}>
                    <div className="cm-empty">
                      <GraduationCap size={36} />
                      <strong>Chưa có khóa học nào</strong>
                      <span>
                        {search || status !== 'all' || cefrFilter !== 'all'
                          ? 'Không tìm thấy khóa học khớp với bộ lọc.'
                          : canManage
                          ? 'Hãy nhấn "Thêm khóa học" để tạo lớp học đầu tiên.'
                          : 'Bạn chưa được phân công phụ trách khóa học nào.'}
                      </span>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredCourses.map(course => {
                  const tName = teacherNameMap.get(course.teacherId) || course.teacherName || `GV #${course.teacherId}`
                  const initial = tName.charAt(0).toUpperCase()
                  const cefrClass = course.cefrTarget
                    ? `cm-cefr-${course.cefrTarget.toLowerCase()}`
                    : 'cm-cefr-none'

                  return (
                    <tr key={course.id} className="cm-tr">
                      <td>
                        <span className="cm-code-badge">#CRS-{course.id}</span>
                      </td>
                      <td>
                        <button
                          className="cm-course-cell"
                          type="button"
                          onClick={() => openDetail(course)}
                        >
                          <strong>{course.name}</strong>
                          <span>{course.description || 'Chưa có phần mô tả ngắn'}</span>
                        </button>
                      </td>
                      <td>
                        <span className={`cm-cefr-badge ${cefrClass}`}>
                          {course.cefrTarget || 'Chưa định'}
                        </span>
                      </td>
                      <td>
                        <div className="cm-teacher-cell">
                          <div className="cm-teacher-avatar">{initial}</div>
                          <span>{tName}</span>
                        </div>
                      </td>
                      <td>
                        <div className="cm-date-cell">
                          <span>Bắt đầu: {course.startDate || '—'}</span>
                          <span>Kết thúc: {course.endDate || '—'}</span>
                        </div>
                      </td>
                      <td>
                        {course.isActive ? (
                          <span className="badge-vocab-published">Hoạt động</span>
                        ) : (
                          <span className="badge-vocab-draft">Tạm ngưng</span>
                        )}
                      </td>
                      <td className="cm-cell-center">
                        <div className="users-row-actions cm-cell-center">
                          {/* Nút Khóa / Mở khóa (Hủy kích hoạt / Kích hoạt) */}
                          {canManage && (
                            <button
                              type="button"
                              className={`users-action-icon-btn ${course.isActive ? 'warning' : 'success'}`}
                              title={course.isActive ? 'Hủy kích hoạt (Khóa)' : 'Kích hoạt (Mở khóa)'}
                              aria-label={course.isActive ? 'Hủy kích hoạt (Khóa)' : 'Kích hoạt (Mở khóa)'}
                              onClick={() => void handleToggleActive(course)}
                            >
                              {course.isActive ? <Lock size={15} /> : <Unlock size={15} />}
                            </button>
                          )}
                          <button
                            type="button"
                            className="users-action-icon-btn"
                            title={canManage ? 'Chỉnh sửa khóa học' : 'Xem chi tiết'}
                            aria-label={canManage ? 'Chỉnh sửa khóa học' : 'Xem chi tiết'}
                            onClick={() => openDetail(course)}
                          >
                            {canManage ? <Edit3 size={15} /> : <Eye size={15} />}
                          </button>
                          {canManage && (
                            <button
                              type="button"
                              className="users-action-icon-btn danger"
                              title="Xóa khóa học"
                              aria-label="Xóa khóa học"
                              onClick={() => handleDelete(course)}
                            >
                              <Trash2 size={15} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* ── Phân trang Component dùng chung ───────────────── */}
        <Pagination
          page={page}
          totalPages={totalPages}
          totalElements={total}
          itemName="khóa học"
          loading={loading}
          size={size}
          onPageChange={setPage}
          onSizeChange={newSize => {
            setSize(newSize)
            setPage(0)
          }}
        />
      </div>

      {/* ── Modal xác nhận xóa dùng chung ───────────────────── */}
      <ConfirmDeleteModal
        isOpen={deleting !== null}
        title="Xác nhận xóa khóa học"
        itemName={deleting ? `khóa học "${deleting.name}"` : ''}
        isDeleting={isDeleting}
        onConfirm={() => void confirmDelete()}
        onCancel={() => {
          if (!isDeleting) setDeleting(null)
        }}
      />
    </div>
  )
}
