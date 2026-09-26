import { useCallback, useEffect, useMemo, useState } from 'react'
import { GraduationCap, Lock, Plus, RefreshCw, Search, Unlock, User } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import Button from '../components/common/Button'
import ConfirmDeleteModal from '../components/common/ConfirmDeleteModal'
import KpiCard from '../components/common/KpiCard'
import MessageComponent from '../components/MessageComponent'
import Pagination from '../components/common/Pagination'
import CourseFormModal from '../components/courses/CourseFormModal'
import CourseTableRow from '../components/courses/CourseTableRow'
import CourseToggleDialog from '../components/courses/CourseToggleDialog'
import { CEFR_LEVELS } from '../components/courses/courseDisplay'
import { courseService } from '../services/courseService'
import type { CefrLevel, Course, UserSummary } from '../types'
import ScrollArea from '../components/common/ScrollArea'

export interface CourseManagementPageProps {
  role: 'ADMIN' | 'TEACHER'
}

type StatusFilter = 'all' | 'active' | 'inactive'
type CefrFilter = 'all' | CefrLevel
const COLUMN_COUNT = 6

export default function CourseManagementPage({ role }: CourseManagementPageProps) {
  const canManage = role === 'ADMIN'
  const navigate = useNavigate()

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

  /** undefined = popup closed, null = create, Course = edit */
  const [formTarget, setFormTarget] = useState<Course | null | undefined>(undefined)
  const [deleting, setDeleting] = useState<Course | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [toggling, setToggling] = useState<Course | null>(null)
  const [isToggling, setIsToggling] = useState(false)

  useEffect(() => {
    if (!canManage) return
    void courseService.getTeachers().then(setTeachers)
  }, [canManage])

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const result = canManage
        ? await courseService.listForAdmin({ page, size, teacherId: teacherFilter === 'all' ? undefined : teacherFilter })
        : await courseService.listForTeacher({ page, size })
      setCourses(result.content || [])
      setTotalPages(result.totalPages || 0)
      setTotal(result.totalElements || 0)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách khóa học.')
    } finally {
      setLoading(false)
    }
  }, [canManage, page, size, teacherFilter])

  useEffect(() => { void load() }, [load])

  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(searchInput.trim().toLowerCase()), 300)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  // The course list API has no search/status/CEFR params yet, so these filters apply to the loaded page.
  const visibleCourses = useMemo(() => courses.filter(course => {
    if (search && !`${course.name} ${course.description ?? ''} ${course.teacher?.fullName ?? ''}`.toLowerCase().includes(search)) return false
    if (status === 'active' && !course.isActive) return false
    if (status === 'inactive' && course.isActive) return false
    if (cefrFilter !== 'all' && course.cefrTarget !== cefrFilter) return false
    return true
  }), [cefrFilter, courses, search, status])

  const stats = useMemo(() => {
    const active = courses.filter(course => course.isActive).length
    const teacherIds = new Set(courses.map(course => course.teacher?.id).filter((id): id is number => id !== undefined))
    return { active, inactive: courses.length - active, teachers: teacherIds.size }
  }, [courses])

  const replaceCourse = (updated: Course) => {
    setCourses(current => current.map(item => (item.id === updated.id ? updated : item)))
  }

  const openDetail = (course: Course) => navigate(`/courses/${course.id}`, { state: { course } })
  const onSaved = (saved: Course, created: boolean) => {
    setFormTarget(undefined)
    setNotice(created ? `Đã tạo khóa học "${saved.name}".` : `Đã lưu thay đổi cho "${saved.name}".`)
    if (created) void load()
    else replaceCourse(saved)
  }

  const confirmToggle = async () => {
    if (!toggling) return
    setIsToggling(true)
    try {
      const updated = await courseService.setActive(toggling.id, !toggling.isActive)
      replaceCourse({ ...toggling, ...updated, isActive: !toggling.isActive })
      setNotice(toggling.isActive ? `Đã tạm ngưng khóa học "${toggling.name}".` : `Đã mở lại khóa học "${toggling.name}".`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể đổi trạng thái khóa học.')
    } finally {
      setIsToggling(false)
      setToggling(null)
    }
  }

  const confirmDelete = async () => {
    if (!deleting) return
    setIsDeleting(true)
    try {
      await courseService.remove(deleting.id)
      setNotice(`Đã xóa khóa học "${deleting.name}".`)
      if (courses.length === 1 && page > 0) setPage(page - 1)
      else await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể xóa khóa học.')
    } finally {
      setIsDeleting(false)
      setDeleting(null)
    }
  }

  const filtersActive = Boolean(search) || status !== 'all' || cefrFilter !== 'all'

  return (
    <div className="sm-page">
      <MessageComponent type="error" message={error} onClose={() => setError('')} />
      <MessageComponent type="success" message={notice} onClose={() => setNotice('')} />

      <div className="sm-kpi-grid">
        <KpiCard icon={<GraduationCap size={18} />} label={canManage ? 'Tổng khóa học' : 'Khóa học phụ trách'} value={String(total)} sub={canManage ? 'Toàn hệ thống' : 'Được phân công cho bạn'} />
        <KpiCard icon={<Unlock size={18} />} label="Đang mở" value={String(stats.active)} sub="Trong danh sách đang hiển thị" />
        <KpiCard icon={<Lock size={18} />} label="Tạm ngưng" value={String(stats.inactive)} sub="Trong danh sách đang hiển thị" />
        <KpiCard icon={<User size={18} />} label="Giáo viên phụ trách" value={String(stats.teachers)} sub="Trong danh sách đang hiển thị" />
      </div>

      <section className="sm-card sm-list-card">
        <div className="sm-list-toolbar">
          <div className="sm-toolbar-filters">
            <label className="sm-search-wrap">
              <Search size={15} />
              <input value={searchInput} onChange={event => setSearchInput(event.target.value)} placeholder="Tìm tên khóa, mô tả, giáo viên..." aria-label="Tìm kiếm khóa học" />
            </label>
            <select className="cm-select" value={status} aria-label="Lọc theo trạng thái" onChange={event => setStatus(event.target.value as StatusFilter)}>
              <option value="all">Tất cả trạng thái</option>
              <option value="active">Đang mở</option>
              <option value="inactive">Tạm ngưng</option>
            </select>
            <select className="cm-select" value={cefrFilter} aria-label="Lọc theo trình độ" onChange={event => setCefrFilter(event.target.value as CefrFilter)}>
              <option value="all">Tất cả trình độ</option>
              {CEFR_LEVELS.map(level => <option key={level.value} value={level.value}>CEFR {level.value}</option>)}
            </select>
            {canManage && (
              <select className="cm-select" value={teacherFilter} aria-label="Lọc theo giáo viên" onChange={event => { setPage(0); setTeacherFilter(event.target.value === 'all' ? 'all' : Number(event.target.value)) }}>
                <option value="all">Tất cả giáo viên</option>
                {teachers.map(teacher => <option key={teacher.id} value={teacher.id}>{teacher.fullName}</option>)}
              </select>
            )}
          </div>
          <div className="sm-list-actions">
            <Button variant="outline" size="icon" title="Làm mới" aria-label="Làm mới danh sách khóa học" disabled={loading} onClick={() => void load()}>
              <RefreshCw size={15} className={loading ? 'cm-spin' : ''} />
            </Button>
            {canManage && <Button variant="primary" icon={<Plus size={16} />} onClick={() => setFormTarget(null)}>Thêm khóa học</Button>}
          </div>
        </div>

        <ScrollArea direction="horizontal" className="sm-table-wrap">
          <table className="sm-table sm-student-table">
            <thead>
              <tr>
                <th>Khóa học</th>
                <th>Trình độ</th>
                <th>Giáo viên</th>
                <th>Thời gian</th>
                <th className="sm-col-status">Trạng thái</th>
                <th className="sm-col-actions">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? Array.from({ length: 5 }, (_, index) => (
                <tr key={index} className="cm-skeleton-row">
                  <td><span className="cm-sk cm-sk-text" /></td><td><span className="cm-sk cm-sk-badge" /></td><td><span className="cm-sk cm-sk-teacher" /></td>
                  <td><span className="cm-sk cm-sk-date" /></td><td><span className="cm-sk cm-sk-badge" /></td><td><span className="cm-sk cm-sk-actions" /></td>
                </tr>
              )) : visibleCourses.length === 0 ? (
                <tr><td colSpan={COLUMN_COUNT}><div className="sm-empty"><GraduationCap size={32} />
                  <strong>{filtersActive ? 'Không có khóa học phù hợp' : 'Chưa có khóa học nào'}</strong>
                  <span>{filtersActive ? 'Thử đổi từ khóa hoặc bộ lọc.' : canManage ? 'Bấm "Thêm khóa học" để tạo lớp học đầu tiên.' : 'Bạn chưa được phân công phụ trách khóa học nào.'}</span>
                </div></td></tr>
              ) : visibleCourses.map(course => (
                <CourseTableRow key={course.id} course={course} canManage={canManage} onView={openDetail} onEdit={setFormTarget} onToggleActive={setToggling} onDelete={setDeleting} />
              ))}
            </tbody>
          </table>
        </ScrollArea>

        {total > 0 && (
          <Pagination page={page} totalPages={totalPages} totalElements={total} itemName="khóa học" loading={loading} size={size} onPageChange={setPage} onSizeChange={newSize => { setSize(newSize); setPage(0) }} />
        )}
      </section>

      {formTarget !== undefined && (
        <CourseFormModal course={formTarget} teachers={teachers} onClose={() => setFormTarget(undefined)} onSaved={onSaved} />
      )}

      <CourseToggleDialog course={toggling} busy={isToggling} onConfirm={() => void confirmToggle()} onCancel={() => { if (!isToggling) setToggling(null) }} />

      <ConfirmDeleteModal
        isOpen={deleting !== null}
        title="Xóa khóa học"
        itemName={deleting ? `khóa học "${deleting.name}"` : ''}
        isDeleting={isDeleting}
        onConfirm={() => void confirmDelete()}
        onCancel={() => { if (!isDeleting) setDeleting(null) }}
      />
    </div>
  )
}
