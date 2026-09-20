import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  GraduationCap,
  Plus,
  RefreshCw,
  Search,
  Users,
  X,
} from 'lucide-react'
import Button from '../components/common/Button'
import Pagination from '../components/common/Pagination'
import ConfirmDeleteModal from '../components/common/ConfirmDeleteModal'
import KpiCard from '../components/common/KpiCard'
import StudentTableRow from '../components/students/StudentTableRow'
import StudentDetailView from '../components/students/StudentDetailView'
import { courseService } from '../services/courseService'
import type { Course, CourseStudentDetail, UserSummary } from '../types'

export interface StudentManagementPageProps {
  role: 'ADMIN' | 'TEACHER'
}

export default function StudentManagementPage({ role }: StudentManagementPageProps) {
  const canManage = true // Cả Teacher phụ trách và Admin đều có quyền quản lý học viên

  // View state: 'list' hoặc 'detail' (chuyển trang toàn phần giống Topic)
  const [currentView, setCurrentView] = useState<'list' | 'detail'>('list')
  const [activeStudent, setActiveStudent] = useState<CourseStudentDetail | null>(null)

  // Danh sách khóa học
  const [courses, setCourses] = useState<Course[]>([])
  const [selectedCourseId, setSelectedCourseId] = useState<number | ''>('')
  const [loadingCourses, setLoadingCourses] = useState(true)

  // Danh sách học viên
  const [students, setStudents] = useState<CourseStudentDetail[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  // Bộ lọc
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL')

  // Phân trang
  const [page, setPage] = useState(0)
  const [size, setSize] = useState(10)
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState(0)

  // Thêm học viên form state (trong Detail View)
  const [targetCourseId, setTargetCourseId] = useState<number | ''>('')
  const [candidateSearch, setCandidateSearch] = useState('')
  const [candidateKeyword, setCandidateKeyword] = useState('')
  const [studentCandidates, setStudentCandidates] = useState<UserSummary[]>([])
  const [selectedCandidate, setSelectedCandidate] = useState<UserSummary | null>(null)
  const [loadingCandidates, setLoadingCandidates] = useState(false)
  const [adding, setAdding] = useState(false)

  // Modal xác nhận loại học viên
  const [deletingStudent, setDeletingStudent] = useState<CourseStudentDetail | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  // 1. Tải danh sách khóa học
  useEffect(() => {
    let isMounted = true
    const loadCourses = async () => {
      setLoadingCourses(true)
      try {
        const res = role === 'ADMIN'
          ? await courseService.listForAdmin({ size: 100 })
          : await courseService.listForTeacher({ size: 100 })
        if (isMounted) {
          const list = res.content || []
          setCourses(list)
          if (list.length > 0) {
            setSelectedCourseId(list[0].id)
            setTargetCourseId(list[0].id)
          }
        }
      } catch (err) {
        if (isMounted) {
          setError(err instanceof Error ? err.message : 'Không thể tải danh sách khóa học.')
        }
      } finally {
        if (isMounted) setLoadingCourses(false)
      }
    }
    void loadCourses()
    return () => {
      isMounted = false
    }
  }, [role])

  // Debounce search 350ms
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim())
      setPage(0)
    }, 350)
    return () => clearTimeout(timer)
  }, [search])

  useEffect(() => {
    const timer = window.setTimeout(() => setCandidateKeyword(candidateSearch.trim()), 300)
    return () => window.clearTimeout(timer)
  }, [candidateSearch])

  useEffect(() => {
    if (currentView !== 'detail' || activeStudent || !targetCourseId || !candidateKeyword) {
      setStudentCandidates([])
      setLoadingCandidates(false)
      return
    }
    let mounted = true
    setLoadingCandidates(true)
    void courseService.searchStudentCandidates(Number(targetCourseId), { keyword: candidateKeyword, size: 10 })
      .then(result => { if (mounted) setStudentCandidates(result.content || []) })
      .catch(err => { if (mounted) setError(err instanceof Error ? err.message : 'Khong the tim hoc vien.') })
      .finally(() => { if (mounted) setLoadingCandidates(false) })
    return () => { mounted = false }
  }, [activeStudent, candidateKeyword, currentView, targetCourseId])

  // 2. Tải danh sách học viên theo khóa học đang chọn
  const fetchStudents = useCallback(async () => {
    if (!selectedCourseId) {
      setStudents([])
      setTotalElements(0)
      setTotalPages(0)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const res = await courseService.getStudents(Number(selectedCourseId), {
        page,
        size,
        keyword: debouncedSearch || undefined,
        status: statusFilter === 'ALL' ? undefined : statusFilter,
      })
      setStudents(res.content || [])
      setTotalPages(res.totalPages || 0)
      setTotalElements(res.totalElements || 0)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách học viên.')
    } finally {
      setLoading(false)
    }
  }, [selectedCourseId, page, size, debouncedSearch, statusFilter])

  useEffect(() => {
    if (selectedCourseId) {
      void fetchStudents()
    }
  }, [fetchStudents, selectedCourseId])

  // Map thông tin khóa học hiện tại
  const currentCourse = useMemo(() => {
    return courses.find(c => c.id === Number(selectedCourseId))
  }, [courses, selectedCourseId])

  // ── Navigation Handlers (Chuyển trang View giống Topic) ─────
  const openCreate = () => {
    setActiveStudent(null)
    setTargetCourseId(selectedCourseId || (courses[0]?.id ?? ''))
    setCandidateSearch('')
    setCandidateKeyword('')
    setStudentCandidates([])
    setSelectedCandidate(null)
    setCurrentView('detail')
  }

  const openDetail = (student: CourseStudentDetail) => {
    setActiveStudent(student)
    setCurrentView('detail')
  }

  const handleBack = () => {
    if (adding) return
    setCurrentView('list')
    setActiveStudent(null)
    setCandidateSearch('')
    setCandidateKeyword('')
    setStudentCandidates([])
    setSelectedCandidate(null)
  }

  // Xử lý loại học viên khỏi khóa
  const handleRemoveStudent = async () => {
    if (!deletingStudent) return
    const courseId = deletingStudent.courseId || selectedCourseId
    if (!courseId) return
    setIsDeleting(true)
    try {
      const studentId = deletingStudent.studentInfo?.id || deletingStudent.id
      await courseService.removeStudent(Number(courseId), studentId)
      setNotice('Đã loại học viên khỏi khóa học.')
      setDeletingStudent(null)
      if (currentView === 'detail' && activeStudent?.id === deletingStudent.id) {
        handleBack()
      }
      await fetchStudents()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể xóa học viên.')
    } finally {
      setIsDeleting(false)
    }
  }

  // Xử lý thêm học viên vào khóa
  const handleAddStudent = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const cId = targetCourseId || selectedCourseId
    if (!cId || !selectedCandidate) {
      setError('Hãy tìm và chọn một học viên trước khi thêm vào khóa.')
      return
    }
    const sId = selectedCandidate.id
    if (isNaN(sId) || sId <= 0) {
      setError('Mã học viên (ID) phải là số nguyên dương.')
      return
    }
    setAdding(true)
    setError(null)
    try {
      await courseService.addStudent(Number(cId), sId)
      setNotice('Đã thêm học viên vào khóa học thành công.')
      setCandidateSearch('')
      setCandidateKeyword('')
      setStudentCandidates([])
      setSelectedCandidate(null)
      setCurrentView('list')
      if (Number(cId) === Number(selectedCourseId)) {
        void fetchStudents()
      } else {
        setSelectedCourseId(Number(cId))
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể thêm học viên vào khóa học.')
    } finally {
      setAdding(false)
    }
  }

  // Thống kê nhanh
  const stats = useMemo(() => {
    const total = totalElements
    const activeCount = students.filter(s => s.status === 'ACTIVE').length
    const scores = students
      .map(s => s.studentProgress?.averageScore)
      .filter((sc): sc is number => sc != null)
    const avgScore = scores.length > 0
      ? (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1)
      : '—'
    return { total, activeCount, avgScore }
  }, [totalElements, students])

  // ── Render Màn hình Xem chi tiết & Thêm mới (Unified View) ──
  if (currentView === 'detail') {
    return (
      <div className="sm-page">
        {notice && (
          <div className="sm-banner sm-banner--notice">
            <CheckCircle2 size={16} />
            <span>{notice}</span>
            <button type="button" className="sm-banner-close" onClick={() => setNotice(null)} aria-label="Đóng thông báo">
              <X size={14} />
            </button>
          </div>
        )}

        {error && (
          <div className="sm-banner sm-banner--error">
            <AlertCircle size={16} />
            <span>{error}</span>
            <button type="button" className="sm-banner-close" onClick={() => setError(null)} aria-label="Đóng thông báo lỗi">
              <X size={14} />
            </button>
          </div>
        )}

        <StudentDetailView
          student={activeStudent}
          courseName={currentCourse?.name}
          courses={courses}
          targetCourseId={targetCourseId}
          candidateSearch={candidateSearch}
          studentCandidates={studentCandidates}
          selectedCandidate={selectedCandidate}
          loadingCandidates={loadingCandidates}
          adding={adding}
          canManage={canManage}
          onBack={handleBack}
          onCourseChange={setTargetCourseId}
          onCandidateSearchChange={value => { setCandidateSearch(value); setSelectedCandidate(null) }}
          onCandidateSelect={candidate => { setSelectedCandidate(candidate); setCandidateSearch(`${candidate.fullName} — ${candidate.email}`); setStudentCandidates([]) }}
          onSubmitAdd={handleAddStudent}
          onDeleteStudent={student => setDeletingStudent(student)}
        />

        {/* Modal Xác nhận loại học viên */}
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
      </div>
    )
  }

  // ── Render Màn hình Danh sách học viên (List View) ─────────
  return (
    <div className="sm-page">
      {/* ── Header ─────────────────────────────────────────── */}
      <div className="sm-header">
        <div className="sm-header-left">
          <p className="sm-eyebrow">ĐÀO TẠO & HỌC VIÊN</p>
          <div className="sm-title-row">
            <Users size={24} className="sm-title-icon" />
            <h1 className="sm-title">Quản lý học viên</h1>
            <span className="sm-count-badge">{totalElements} học viên</span>
          </div>
        </div>

        <div className="sm-toolbar">
          {canManage && (
            <Button
              variant="primary"
              icon={<Plus size={16} />}
              onClick={openCreate}
              disabled={loadingCourses || courses.length === 0}
            >
              Thêm học viên vào khóa
            </Button>
          )}
        </div>
      </div>

      {/* ── KPI Row ────────────────────────────────────────── */}
      <div className="sm-kpi-grid">
        <KpiCard
          label="Tổng học viên khóa hiện tại"
          value={String(stats.total)}
          sub={currentCourse ? `Khóa: ${currentCourse.name}` : 'Chưa chọn khóa'}
        />
        <KpiCard
          label="Đang học (Hoạt động)"
          value={String(stats.activeCount)}
          sub="Học viên đang hoạt động"
        />
        <KpiCard
          label="Điểm trung bình lớp"
          value={stats.avgScore}
          sub="Đánh giá từ bài tập & kiểm tra"
        />
        <KpiCard
          label="Tổng số khóa học"
          value={String(courses.length)}
          sub={role === 'ADMIN' ? 'Toàn hệ thống' : 'Khóa học bạn phụ trách'}
        />
      </div>

      {/* ── Thông báo ──────────────────────────────────────── */}
      {notice && (
        <div className="sm-banner sm-banner--notice">
          <CheckCircle2 size={16} />
          <span>{notice}</span>
          <button type="button" className="sm-banner-close" onClick={() => setNotice(null)} aria-label="Đóng thông báo">
            <X size={14} />
          </button>
        </div>
      )}

      {error && (
        <div className="sm-banner sm-banner--error">
          <AlertCircle size={16} />
          <span>{error}</span>
          <button type="button" className="sm-banner-close" onClick={() => setError(null)} aria-label="Đóng thông báo lỗi">
            <X size={14} />
          </button>
        </div>
      )}

      {/* ── Thanh công cụ lọc & tìm kiếm ─────────────────────── */}
      <div className="sm-card">
        <div className="sm-toolbar">
          <div className="sm-toolbar-filters">
            {/* Chọn khóa học */}
            <div className="sm-filter-group">
              <GraduationCap size={16} className="sm-filter-icon" />
              <select
                className="cm-select sm-course-select"
                value={selectedCourseId}
                onChange={e => {
                  setSelectedCourseId(e.target.value ? Number(e.target.value) : '')
                  setPage(0)
                }}
                disabled={loadingCourses}
              >
                {courses.length === 0 ? (
                  <option value="">(Không có khóa học nào)</option>
                ) : (
                  courses.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name} {c.cefrTarget ? `[CEFR ${c.cefrTarget}]` : ''}
                    </option>
                  ))
                )}
              </select>
            </div>

            {/* Ô tìm kiếm */}
            <div className="sm-search-wrap">
              <Search size={15} />
              <input
                placeholder="Tìm tên, email học viên..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                aria-label="Tìm kiếm học viên"
              />
            </div>

            {/* Lọc trạng thái */}
            <select
              className="cm-select"
              value={statusFilter}
              onChange={e => {
                setStatusFilter(e.target.value as 'ALL' | 'ACTIVE' | 'INACTIVE')
                setPage(0)
              }}
            >
              <option value="ALL">Tất cả trạng thái</option>
              <option value="ACTIVE">Đang hoạt động</option>
              <option value="INACTIVE">Tạm ngưng</option>
            </select>
          </div>

          <Button
            variant="outline"
            size="icon"
            onClick={() => void fetchStudents()}
            disabled={loading || !selectedCourseId}
            title="Làm mới"
            aria-label="Làm mới danh sách học viên"
          >
            <RefreshCw size={15} className={loading ? 'cm-spin' : ''} />
          </Button>
        </div>
      </div>

      {/* ── Bảng danh sách học viên ──────────────────────────── */}
      <div className="sm-card">
        <div className="sm-table-wrap">
          <table className="sm-table">
            <thead>
              <tr>
                <th className="sm-col-id">#ID</th>
                <th>Học viên</th>
                <th>Email</th>
                <th>Khóa học</th>
                <th>Ngày tham gia</th>
                <th>Bài nộp</th>
                <th>Điểm TB</th>
                <th className="sm-col-status">Trạng thái</th>
                <th className="sm-col-actions">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 5 }, (_, i) => (
                  <tr key={i} className="cm-skeleton-row">
                    <td><span className="cm-sk cm-sk-code" /></td>
                    <td><span className="cm-sk cm-sk-text" /></td>
                    <td><span className="cm-sk cm-sk-text" /></td>
                    <td><span className="cm-sk cm-sk-text" /></td>
                    <td><span className="cm-sk cm-sk-date" /></td>
                    <td><span className="cm-sk cm-sk-badge" /></td>
                    <td><span className="cm-sk cm-sk-badge" /></td>
                    <td><span className="cm-sk cm-sk-badge" /></td>
                    <td><span className="cm-sk cm-sk-actions" /></td>
                  </tr>
                ))
              ) : courses.length === 0 ? (
                <tr>
                  <td colSpan={9}>
                    <div className="sm-empty">
                      <GraduationCap size={32} />
                      <strong>Chưa có khóa học nào</strong>
                      <span>Vui lòng tạo hoặc tham gia khóa học trước khi xem danh sách học viên.</span>
                    </div>
                  </td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={9}>
                    <div className="sm-empty">
                      <Users size={32} />
                      <strong>Không tìm thấy học viên nào</strong>
                      <span>{debouncedSearch ? 'Không có học viên khớp với từ khóa tìm kiếm.' : 'Khóa học này hiện chưa có học viên nào.'}</span>
                    </div>
                  </td>
                </tr>
              ) : (
                students.map(item => (
                  <StudentTableRow
                    key={item.id}
                    item={item}
                    courseName={currentCourse?.name}
                    canManage={canManage}
                    onView={openDetail}
                    onDelete={student => setDeletingStudent(student)}
                  />
                ))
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
      </div>

      {/* ── Modal Xác nhận loại học viên ─────────────────────── */}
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
    </div>
  )
}
