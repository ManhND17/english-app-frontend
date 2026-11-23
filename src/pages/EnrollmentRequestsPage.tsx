import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { CalendarDays, CheckCircle2, Clock, ExternalLink, GraduationCap, RefreshCw, Search, Sparkles, User, UserPlus, XCircle } from 'lucide-react'
import Button from '../components/common/Button'
import KpiCard from '../components/common/KpiCard'
import MessageComponent from '../components/MessageComponent'
import EnrollmentRequestPanel from '../components/students/EnrollmentRequestPanel'
import { courseInitials, coursePlanLabel, courseStatusLabel } from '../components/courses/courseDisplay'
import { useDebouncedSearch } from '../hooks/useDebouncedSearch'
import { toast } from '../lib/toast'
import { adminService } from '../services/adminService'
import { courseService } from '../services/courseService'
import { enrollmentService } from '../services/enrollmentService'
import type { AdminCourseSuggestions, Course, UserProfile } from '../types'
import { formatDate } from '../utils/format'

type Tab = 'queue' | 'suggestions'

export default function EnrollmentRequestsPage() {
  const location = useLocation()
  const navigate = useNavigate()

  const searchParams = useMemo(() => new URLSearchParams(location.search), [location.search])
  const urlTab: Tab = searchParams.get('tab') === 'suggestions' ? 'suggestions' : 'queue'
  const urlCourseId = Number(searchParams.get('courseId')) || undefined
  const urlStudentId = Number(searchParams.get('studentId')) || undefined

  const [tab, setTab] = useState<Tab>(urlTab)
  const [courses, setCourses] = useState<Course[]>([])
  const [pendingCount, setPendingCount] = useState<number | null>(null)
  const [approvedCount, setApprovedCount] = useState<number | null>(null)
  const [rejectedCount, setRejectedCount] = useState<number | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    setTab(urlTab)
  }, [urlTab])

  const loadCourses = useCallback(() => {
    courseService.listForAdmin({ size: 200 })
      .then(result => setCourses(result.content || []))
      .catch(err => setError(err instanceof Error ? err.message : 'Không tải được danh sách khóa học.'))
  }, [])

  const loadCounts = useCallback(async () => {
    try {
      const [pending, approved, rejected] = await Promise.all([
        enrollmentService.listForAdmin({ status: 'PENDING', size: 1 }),
        enrollmentService.listForAdmin({ status: 'APPROVED', size: 1 }),
        enrollmentService.listForAdmin({ status: 'REJECTED', size: 1 }),
      ])
      setPendingCount(pending.totalElements)
      setApprovedCount(approved.totalElements)
      setRejectedCount(rejected.totalElements)
    } catch {
      // Counts stay as loaded or placeholder if transient failure
    }
  }, [])

  useEffect(() => {
    loadCourses()
    void loadCounts()
  }, [loadCourses, loadCounts])

  const switchTab = (next: Tab) => {
    setTab(next)
    const params = new URLSearchParams(location.search)
    if (next === 'suggestions') params.set('tab', 'suggestions')
    else params.delete('tab')
    const query = params.toString()
    navigate(query ? `/enrollment-requests?${query}` : '/enrollment-requests', { replace: true })
  }

  return (
    <div className="sm-page er-page">
      <MessageComponent type="error" message={error} onClose={() => setError('')} />

      <div className="sm-kpi-grid er-kpi-grid">
        <KpiCard
          icon={<Clock size={18} />}
          label="Chờ xét duyệt"
          value={pendingCount != null ? String(pendingCount) : '—'}
          sub="Yêu cầu vào khóa học từ học viên"
        />
        <KpiCard
          icon={<CheckCircle2 size={18} />}
          label="Đã duyệt"
          value={approvedCount != null ? String(approvedCount) : '—'}
          sub="Đã ghi danh vào khóa học"
        />
        <KpiCard
          icon={<XCircle size={18} />}
          label="Đã từ chối"
          value={rejectedCount != null ? String(rejectedCount) : '—'}
          sub="Có lý do phản hồi học viên"
        />
      </div>

      <section className="sm-card sm-list-card">
        <div className="sm-subnav-bar">
          <div className="sm-subnav-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'queue'}
              className={`sm-subnav-tab ${tab === 'queue' ? 'active' : ''}`}
              onClick={() => switchTab('queue')}
            >
              <span>Yêu cầu vào khóa học</span>
              {pendingCount != null && <span className="sm-subnav-badge">{pendingCount}</span>}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'suggestions'}
              className={`sm-subnav-tab ${tab === 'suggestions' ? 'active' : ''}`}
              onClick={() => switchTab('suggestions')}
            >
              <span>Gợi ý khóa học cho học viên</span>
            </button>
          </div>
        </div>

        {tab === 'queue' ? (
          <EnrollmentRequestPanel
            courses={courses}
            initialCourseId={urlCourseId}
            onApproved={() => void loadCounts()}
            onMutated={() => void loadCounts()}
            onPendingCountChange={count => setPendingCount(count)}
          />
        ) : (
          <CourseSuggestionsTab
            initialStudentId={urlStudentId}
            onEnrolled={() => void loadCounts()}
          />
        )}
      </section>
    </div>
  )
}

interface CourseSuggestionsTabProps {
  initialStudentId?: number
  onEnrolled: () => void
}

function CourseSuggestionsTab({ initialStudentId, onEnrolled }: CourseSuggestionsTabProps) {
  const location = useLocation()
  const navigate = useNavigate()

  const [selectedStudentId, setSelectedStudentId] = useState<number | undefined>(initialStudentId)
  const [query, setQuery] = useState('')
  const [keyword, setKeyword] = useState('')
  const [searchResults, setSearchResults] = useState<UserProfile[]>([])
  const [searching, setSearching] = useState(false)

  const [suggestions, setSuggestions] = useState<AdminCourseSuggestions | null>(null)
  const [loadingSuggestions, setLoadingSuggestions] = useState(false)
  const [suggestionError, setSuggestionError] = useState('')
  const [addingCourseId, setAddingCourseId] = useState<number | null>(null)

  useDebouncedSearch(query, setKeyword)

  useEffect(() => {
    if (initialStudentId != null) {
      setSelectedStudentId(initialStudentId)
    }
  }, [initialStudentId])

  useEffect(() => {
    const trimmed = keyword.trim()
    if (!trimmed) {
      setSearchResults([])
      setSearching(false)
      return
    }
    let cancelled = false
    setSearching(true)
    adminService.listUsers({ keyword: trimmed, role: 'STUDENT', size: 8 })
      .then(page => {
        if (!cancelled) setSearchResults(page.content || [])
      })
      .catch(() => {
        if (!cancelled) setSearchResults([])
      })
      .finally(() => {
        if (!cancelled) setSearching(false)
      })
    return () => {
      cancelled = true
    }
  }, [keyword])

  const loadSuggestions = useCallback(async (studentId: number) => {
    setLoadingSuggestions(true)
    setSuggestionError('')
    try {
      const data = await enrollmentService.suggestions(studentId)
      setSuggestions(data)
    } catch (err) {
      setSuggestions(null)
      setSuggestionError(err instanceof Error ? err.message : 'Không tải được gợi ý khóa học cho học viên.')
    } finally {
      setLoadingSuggestions(false)
    }
  }, [])

  useEffect(() => {
    if (selectedStudentId != null) {
      void loadSuggestions(selectedStudentId)
    } else {
      setSuggestions(null)
    }
  }, [loadSuggestions, selectedStudentId])

  const pickStudent = (student: UserProfile) => {
    setSelectedStudentId(student.id)
    setQuery('')
    setSearchResults([])
    const params = new URLSearchParams(location.search)
    params.set('tab', 'suggestions')
    params.set('studentId', String(student.id))
    navigate(`/enrollment-requests?${params}`, { replace: true })
  }

  const clearStudent = () => {
    setSelectedStudentId(undefined)
    setSuggestions(null)
    setSuggestionError('')
    const params = new URLSearchParams(location.search)
    params.set('tab', 'suggestions')
    params.delete('studentId')
    navigate(`/enrollment-requests?${params}`, { replace: true })
  }

  const handleEnroll = async (courseId: number, courseName: string) => {
    if (!suggestions) return
    setAddingCourseId(courseId)
    try {
      await courseService.addStudent(courseId, suggestions.student.id)
      toast.success(`Đã thêm ${suggestions.student.fullName} vào khóa học "${courseName}".`)
      onEnrolled()
      await loadSuggestions(suggestions.student.id)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể thêm học viên vào khóa học.')
    } finally {
      setAddingCourseId(null)
    }
  }

  return (
    <div className="er-suggestions">
      <div className="sm-list-toolbar">
        <div className="er-student-picker">
          <label className="sm-search-wrap er-search-input">
            <Search size={15} aria-hidden="true" />
            <input
              value={query}
              placeholder="Tìm học viên theo tên hoặc email để gợi ý khóa học…"
              aria-label="Tìm học viên"
              onChange={event => setQuery(event.target.value)}
            />
          </label>
          {query.trim() !== '' && (
            <div className="er-search-dropdown" role="listbox" aria-label="Kết quả tìm học viên">
              {searching ? (
                <div className="er-search-hint">Đang tìm học viên…</div>
              ) : searchResults.length === 0 ? (
                <div className="er-search-hint">Không tìm thấy học viên phù hợp.</div>
              ) : (
                searchResults.map(user => (
                  <button
                    key={user.id}
                    type="button"
                    className="er-search-option"
                    onClick={() => pickStudent(user)}
                  >
                    <span className="sm-avatar" aria-hidden="true">
                      {user.fullName.trim().charAt(0).toUpperCase() || 'H'}
                    </span>
                    <span className="sm-student-meta">
                      <strong>{user.fullName}</strong>
                      <span>#{user.id} · {user.email}</span>
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        <div className="sm-list-actions">
          {selectedStudentId != null && (
            <>
              <Button variant="ghost" size="sm" onClick={clearStudent}>
                Đổi học viên
              </Button>
              <Button
                variant="outline"
                size="icon"
                title="Làm mới gợi ý"
                aria-label="Làm mới gợi ý"
                disabled={loadingSuggestions}
                onClick={() => void loadSuggestions(selectedStudentId)}
              >
                <RefreshCw size={15} className={loadingSuggestions ? 'cm-spin' : ''} />
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="er-suggestions-body">
        {suggestionError && (
          <MessageComponent inline type="error" message={suggestionError} />
        )}

        {selectedStudentId == null ? (
          <div className="sm-empty">
            <Sparkles size={32} />
            <strong>Chọn học viên để xem khóa học phù hợp</strong>
            <span>
              Tìm kiếm học viên ở thanh phía trên, hoặc mở từ thông báo kích hoạt gói để ghi danh vào khóa học nhanh theo gói và trình độ CEFR.
            </span>
          </div>
        ) : loadingSuggestions && !suggestions ? (
          <div className="er-loading-state">Đang phân tích gói và trình độ CEFR của học viên…</div>
        ) : suggestions ? (
          <>
            <div className="er-student-summary">
              <div className="er-student-cell">
                <span className="sm-avatar er-avatar-md" aria-hidden="true">
                  {suggestions.student.fullName.trim().charAt(0).toUpperCase() || 'H'}
                </span>
                <div className="sm-student-meta">
                  <strong>{suggestions.student.fullName}</strong>
                  <span>#{suggestions.student.id} · {suggestions.student.email}</span>
                </div>
              </div>
              <div className="er-tags">
                <span className="er-tag er-tag--plan">
                  Gói {coursePlanLabel(suggestions.student.currentPlan)}
                </span>
                <span className="er-tag er-tag--cefr">
                  {suggestions.student.cefrLevel
                    ? `CEFR ${suggestions.student.cefrLevel}`
                    : 'Chưa đánh giá CEFR'}
                </span>
                <span className={`er-tag ${suggestions.student.isActive ? 'er-tag--seats' : 'er-tag--danger'}`}>
                  {suggestions.student.isActive ? 'Đang hoạt động' : 'Ngừng hoạt động'}
                </span>
              </div>
            </div>

            {suggestions.student.currentPlan === 'BASIC' ? (
              <div className="sm-empty">
                <GraduationCap size={32} />
                <strong>Học viên đang dùng gói Basic</strong>
                <span>Chỉ học viên gói Premium hoặc Pro Max mới có thể tham gia khóa học.</span>
              </div>
            ) : suggestions.courses.length === 0 ? (
              <div className="sm-empty">
                <GraduationCap size={32} />
                <strong>Chưa có khóa học gợi ý phù hợp</strong>
                <span>
                  Không có khóa học đang mở đăng ký (hoặc đang học trong hạn) khớp với gói {coursePlanLabel(suggestions.student.currentPlan)}
                  {suggestions.student.cefrLevel ? ` và trình độ ±1 bậc của ${suggestions.student.cefrLevel}` : ''}.
                </span>
              </div>
            ) : (
              <div className="er-suggestion-grid">
                {suggestions.courses.map(course => (
                  <article key={course.id} className="er-suggestion-card">
                    <div className="er-suggestion-head">
                      <span className="cm-course-tile" aria-hidden="true">
                        {courseInitials({ id: course.id, name: course.name, isActive: true })}
                      </span>
                      <div className="er-suggestion-title-wrap">
                        <button
                          type="button"
                          className="er-course-link er-suggestion-name"
                          onClick={() => navigate(`/courses/${course.id}/students`)}
                        >
                          {course.name}
                        </button>
                        <div className="er-tags">
                          {course.cefrTarget && <span className="er-tag er-tag--cefr">CEFR {course.cefrTarget}</span>}
                          <span className="er-tag er-tag--plan">Khóa học {coursePlanLabel(course.requiredPlan)}</span>
                          <span className="er-tag">{courseStatusLabel(course.status)}</span>
                          <span className={`er-tag ${course.full ? 'er-tag--danger' : 'er-tag--seats'}`}>
                            {course.full ? 'Hết chỗ' : `Còn ${course.seatsLeft}/${course.maxStudents} chỗ`}
                          </span>
                          {course.requestStatus === 'PENDING' && (
                            <span className="er-tag er-tag--warning">Học viên đang chờ duyệt</span>
                          )}
                          {course.requestStatus === 'WAITLISTED' && (
                            <span className="er-tag er-tag--warning">Học viên trong danh sách chờ</span>
                          )}
                          {course.requestStatus === 'REJECTED' && (
                            <span className="er-tag">Từng từ chối trước đó</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="er-suggestion-meta">
                      <span>
                        <User size={13} aria-hidden="true" />
                        {course.teacher?.fullName ?? 'Chưa gán giáo viên'}
                      </span>
                      <span>
                        <CalendarDays size={13} aria-hidden="true" />
                        {formatDate(course.startDate)} → {formatDate(course.endDate)}
                      </span>
                      {course.enrollmentCloseAt && (
                        <span>
                          <Clock size={13} aria-hidden="true" />
                          Hạn ĐK: {formatDate(course.enrollmentCloseAt)}
                        </span>
                      )}
                    </div>

                    <div className="er-suggestion-actions">
                      <Button
                        variant="outline"
                        size="sm"
                        icon={<ExternalLink size={14} />}
                        onClick={() => navigate(`/courses/${course.id}/students`)}
                      >
                        Mở khóa học
                      </Button>
                      <Button
                        variant="primary"
                        size="sm"
                        icon={<UserPlus size={14} />}
                        disabled={course.full || !suggestions.student.isActive || addingCourseId !== null}
                        loading={addingCourseId === course.id}
                        loadingText="Đang thêm…"
                        onClick={() => void handleEnroll(course.id, course.name)}
                      >
                        Thêm vào khóa học
                      </Button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        ) : null}
      </div>
    </div>
  )
}

