import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { GraduationCap, PauseCircle, RefreshCw, Search, Star, UserCheck, UserPlus, Users } from 'lucide-react'
import Button from '../components/common/Button'
import ConfirmDeleteModal from '../components/common/ConfirmDeleteModal'
import CourseSelect from '../components/common/CourseSelect'
import KpiCard from '../components/common/KpiCard'
import MessageComponent from '../components/MessageComponent'
import Pagination from '../components/common/Pagination'
import AddStudentModal from '../components/students/AddStudentModal'
import EditStudentStatusModal from '../components/students/EditStudentStatusModal'
import EnrollmentRequestPanel from '../components/students/EnrollmentRequestPanel'
import StudentTableRow from '../components/students/StudentTableRow'
import { studentName, studentUserId } from '../components/students/studentDisplay'
import { courseService } from '../services/courseService'
import { enrollmentService } from '../services/enrollmentService'
import type { Course, CourseStudentDetail, CourseStudentStatus, CourseStudentSummary } from '../types'
import ScrollArea from '../components/common/ScrollArea'
import { useDebouncedSearch } from '../hooks/useDebouncedSearch'
import { usePagination } from '../hooks/usePagination'

export interface StudentManagementPageProps {
  role: 'ADMIN' | 'TEACHER'
  /** Inside a course page: the course is fixed and the course picker is hidden. */
  fixedCourseId?: number
}

type StatusFilter = 'ALL' | CourseStudentStatus
type AdminStudentTab = 'students' | 'requests'

const COLUMN_COUNT = 6

export default function StudentManagementPage({ role, fixedCourseId }: StudentManagementPageProps) {
  // Only admins change or remove an enrollment; the course's teacher reads the list (enforced again by the backend).
  const canManage = role === 'ADMIN'
  // Only admins add students to a course.
  const canEnroll = role === 'ADMIN'
  const location = useLocation()
  const navigate = useNavigate()
  // Deep link from the course drawer: /students?courseId=12
  const requestedCourseId = fixedCourseId ?? (Number(new URLSearchParams(location.search).get('courseId')) || undefined)

  const [courses, setCourses] = useState<Course[]>([])
  const [courseId, setCourseId] = useState<number | ''>('')
  const [loadingCourses, setLoadingCourses] = useState(true)

  const [students, setStudents] = useState<CourseStudentDetail[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL')
  const { page, size, setPage, setSize } = usePagination({ defaultSize: 10 })
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState(0)

  const [editing, setEditing] = useState<CourseStudentDetail | null>(null)
  const [deleting, setDeleting] = useState<CourseStudentDetail | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [adding, setAdding] = useState(false)
  const [adminTab, setAdminTab] = useState<AdminStudentTab>('students')
  const [pendingCount, setPendingCount] = useState<number>(0)

  useEffect(() => {
    let mounted = true
    setLoadingCourses(true)
    const request = role === 'ADMIN' ? courseService.listForAdmin({ size: 100 }) : courseService.listForTeacher({ size: 100 })
    request
      .then(result => {
        if (!mounted) return
        const list = result.content || []
        setCourses(list)
        setCourseId(list.find(course => course.id === requestedCourseId)?.id ?? list[0]?.id ?? '')
      })
      .catch(err => { if (mounted) setError(err instanceof Error ? err.message : 'Không thể tải danh sách khóa học.') })
      .finally(() => { if (mounted) setLoadingCourses(false) })
    return () => { mounted = false }
  }, [requestedCourseId, role])

  useDebouncedSearch(searchInput, value => { setSearch(value); setPage(0) })

  const fetchStudents = useCallback(async () => {
    if (!courseId) { setStudents([]); setTotalElements(0); setTotalPages(0); return }
    setLoading(true)
    setError('')
    try {
      const result = await courseService.getStudents(courseId, {
        page,
        size,
        keyword: search || undefined,
        status: statusFilter === 'ALL' ? undefined : statusFilter,
      })
      setStudents(result.content || [])
      setTotalPages(result.totalPages || 0)
      setTotalElements(result.totalElements || 0)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách học viên.')
    } finally {
      setLoading(false)
    }
  }, [courseId, page, size, search, statusFilter])

  useEffect(() => { void fetchStudents() }, [fetchStudents])

  const currentCourse = useMemo(() => courses.find(course => course.id === courseId), [courses, courseId])

  // KPI cards count the whole course: unlike the list, they ignore the search and the status filter.
  const [summary, setSummary] = useState<CourseStudentSummary | null>(null)
  const loadSummary = useCallback(() => {
    if (!courseId) { setSummary(null); return }
    courseService.getStudentSummary(courseId).then(setSummary).catch(() => setSummary(null))
  }, [courseId])
  useEffect(() => { loadSummary() }, [loadSummary])

  const loadPendingCount = useCallback(() => {
    if (!canManage || !courseId) { setPendingCount(0); return }
    enrollmentService.listForAdmin({ status: 'PENDING', courseId: Number(courseId), size: 1 })
      .then(result => setPendingCount(result.totalElements || 0))
      .catch(() => setPendingCount(0))
  }, [canManage, courseId])
  useEffect(() => { loadPendingCount() }, [loadPendingCount])

  const confirmDelete = async () => {
    if (!deleting) return
    setIsDeleting(true)
    try {
      await courseService.removeStudent(deleting.courseId || Number(courseId), studentUserId(deleting))
      setNotice(`Đã loại ${studentName(deleting)} khỏi khóa học.`)
      setDeleting(null)
      loadSummary()
      if (students.length === 1 && page > 0) setPage(page - 1)
      else await fetchStudents()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể loại học viên khỏi khóa học.')
      setDeleting(null)
    } finally {
      setIsDeleting(false)
    }
  }

  const onStatusSaved = (student: CourseStudentDetail, status: CourseStudentStatus) => {
    const updated = { ...student, status }
    setStudents(current => current.map(item => (item.id === student.id ? updated : item)))
    setEditing(null)
    loadSummary()
    setNotice(`Đã chuyển ${studentName(student)} sang trạng thái "${status === 'ACTIVE' ? 'Đang học' : 'Tạm ngưng'}".`)
    // A status filter may now exclude this row; reload so the list and totals stay correct.
    if (statusFilter !== 'ALL') void fetchStudents()
  }

  const openStudent = (student: CourseStudentDetail) => navigate(`/students/${student.courseId || courseId}/${studentUserId(student)}`)

  const noCourses = !loadingCourses && courses.length === 0

  return (
    <div className="sm-page">
      <MessageComponent type="error" message={error} onClose={() => setError('')} />
      <MessageComponent type="success" message={notice} onClose={() => setNotice('')} />

      <div className="sm-kpi-grid">
        <KpiCard icon={<Users size={18} />} label="Tổng học viên" value={summary ? String(summary.total) : '—'} sub={currentCourse ? currentCourse.name : 'Chưa chọn khóa học'} />
        <KpiCard icon={<UserCheck size={18} />} label="Đang học" value={summary ? String(summary.active) : '—'} sub="Trong khóa học" />
        <KpiCard icon={<PauseCircle size={18} />} label="Tạm ngưng" value={summary ? String(summary.inactive) : '—'} sub="Trong khóa học" />
        <KpiCard icon={<Star size={18} />} label="Điểm trung bình" value={summary?.averageScore != null ? summary.averageScore.toFixed(1) : '—'}
          sub={summary?.gradedStudents ? `Từ ${summary.gradedStudents} học viên có bài đã chấm` : 'Chưa có bài được chấm'} />
      </div>

      <section className="sm-card sm-list-card">
        {canManage && (
          <div className="sm-subnav-bar">
            <div className="sm-subnav-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={adminTab === 'students'}
                className={`sm-subnav-tab ${adminTab === 'students' ? 'active' : ''}`}
                onClick={() => setAdminTab('students')}
              >
                <span>Danh sách học viên</span>
                {summary != null && <span className="sm-subnav-badge">{summary.total}</span>}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={adminTab === 'requests'}
                className={`sm-subnav-tab ${adminTab === 'requests' ? 'active' : ''}`}
                onClick={() => setAdminTab('requests')}
              >
                <span>Yêu cầu vào khóa học</span>
                <span className="sm-subnav-badge">{pendingCount}</span>
              </button>
            </div>
          </div>
        )}

        {canManage && adminTab === 'requests' ? (
          <EnrollmentRequestPanel
            courses={courses}
            fixedCourseId={courseId ? Number(courseId) : undefined}
            onApproved={() => { void fetchStudents(); loadSummary() }}
            onMutated={loadPendingCount}
            onPendingCountChange={setPendingCount}
          />
        ) : (
          <>
            <div className="sm-list-toolbar">
              <div className="sm-toolbar-filters">
                {!fixedCourseId && <CourseSelect courses={courses} value={courseId} disabled={loadingCourses} onChange={value => { setCourseId(value); setPage(0) }} />}
                <label className="sm-search-wrap">
                  <Search size={15} />
                  <input value={searchInput} onChange={event => setSearchInput(event.target.value)} placeholder="Tìm tên hoặc email học viên..." aria-label="Tìm kiếm học viên" />
                </label>
                <select className="cm-select" value={statusFilter} aria-label="Lọc theo trạng thái" onChange={event => { setStatusFilter(event.target.value as StatusFilter); setPage(0) }}>
                  <option value="ALL">Tất cả trạng thái</option>
                  <option value="ACTIVE">Đang học</option>
                  <option value="INACTIVE">Tạm ngưng</option>
                </select>
              </div>
              <div className="sm-list-actions">
                <Button variant="outline" size="icon" title="Làm mới" aria-label="Làm mới danh sách học viên" disabled={loading || !courseId} onClick={() => void fetchStudents()}>
                  <RefreshCw size={15} className={loading ? 'cm-spin' : ''} />
                </Button>
                {canEnroll && (
                  <Button variant="primary" icon={<UserPlus size={16} />} disabled={loadingCourses || courses.length === 0} onClick={() => setAdding(true)}>
                    Thêm học viên
                  </Button>
                )}
              </div>
            </div>

            <ScrollArea direction="horizontal" className="sm-table-wrap">
              <table className="sm-table sm-student-table">
                <thead>
                  <tr>
                    <th>Học viên</th>
                    <th>Ngày tham gia</th>
                    <th>Bài tập</th>
                    <th>Điểm TB</th>
                    <th className="sm-col-status">Trạng thái</th>
                    <th className="sm-col-actions">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {loading || loadingCourses ? Array.from({ length: 5 }, (_, index) => (
                    <tr key={index} className="cm-skeleton-row">
                      <td><span className="cm-sk cm-sk-teacher" /></td><td><span className="cm-sk cm-sk-date" /></td><td><span className="cm-sk cm-sk-text" /></td>
                      <td><span className="cm-sk cm-sk-code" /></td><td><span className="cm-sk cm-sk-badge" /></td><td><span className="cm-sk cm-sk-actions" /></td>
                    </tr>
                  )) : noCourses ? (
                    <tr><td colSpan={COLUMN_COUNT}><div className="sm-empty"><GraduationCap size={32} /><strong>Chưa có khóa học nào</strong><span>Cần có khóa học trước khi quản lý học viên.</span></div></td></tr>
                  ) : students.length === 0 ? (
                    <tr><td colSpan={COLUMN_COUNT}><div className="sm-empty"><Users size={32} /><strong>{search || statusFilter !== 'ALL' ? 'Không có học viên phù hợp' : 'Khóa học chưa có học viên'}</strong><span>{search || statusFilter !== 'ALL' ? 'Thử đổi từ khóa hoặc bộ lọc trạng thái.' : canEnroll ? 'Bấm "Thêm học viên" để ghi danh học viên vào khóa.' : 'Quản trị viên sẽ thêm học viên vào khóa.'}</span></div></td></tr>
                  ) : students.map(item => (
                    <StudentTableRow key={item.id} item={item} canManage={canManage} onView={openStudent} onEdit={setEditing} onDelete={setDeleting} />
                  ))}
                </tbody>
              </table>
            </ScrollArea>

            {totalElements > 0 && (
              <Pagination page={page} totalPages={totalPages} totalElements={totalElements} itemName="học viên" loading={loading} size={size} onPageChange={setPage} onSizeChange={setSize} />
            )}
          </>
        )}
      </section>

      {adding && (
        <AddStudentModal
          courses={courses}
          defaultCourseId={courseId}
          onClose={() => setAdding(false)}
          onAdded={(targetCourseId, student) => {
            setAdding(false)
            setNotice(`Đã thêm ${student.fullName} vào khóa học.`)
            if (targetCourseId === courseId) { void fetchStudents(); loadSummary(); loadPendingCount() }
            else { setCourseId(targetCourseId); setPage(0) }
          }}
        />
      )}

      {editing && courseId !== '' && (
        <EditStudentStatusModal student={editing} courseId={editing.courseId || courseId} onClose={() => setEditing(null)} onSaved={status => onStatusSaved(editing, status)} />
      )}

      <ConfirmDeleteModal
        isOpen={deleting !== null}
        title="Loại học viên khỏi khóa"
        itemName={deleting ? `${studentName(deleting)} khỏi khóa "${currentCourse?.name ?? ''}"` : ''}
        isDeleting={isDeleting}
        onConfirm={() => void confirmDelete()}
        onCancel={() => { if (!isDeleting) setDeleting(null) }}
      />
    </div>
  )
}
