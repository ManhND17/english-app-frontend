import { useCallback, useEffect, useMemo, useState } from 'react'
import { Filter, GraduationCap, Lock, Plus, RefreshCw, Search, Unlock, User } from 'lucide-react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import Button from '../components/common/Button'
import KpiCard from '../components/common/KpiCard'
import MessageComponent from '../components/MessageComponent'
import Pagination from '../components/common/Pagination'
import CourseFormModal from '../components/courses/CourseFormModal'
import CourseTableRow from '../components/courses/CourseTableRow'
import CourseFilterPanel from '../components/courses/CourseFilterPanel'
import { countFilters, matchesFilters, readFilters, rememberListUrl, writeFilters, type CourseListFilters } from '../components/courses/courseListFilters'
import { courseService } from '../services/courseService'
import type { Course, UserSummary } from '../types'
import ScrollArea from '../components/common/ScrollArea'
import { useDebouncedSearch } from '../hooks/useDebouncedSearch'

export interface CourseManagementPageProps {
  role: 'ADMIN' | 'TEACHER'
}

const PAGE_SIZES = [10, 20, 50, 100]
const COLUMN_COUNT = 6
/** Lists are filtered on the page, so all courses are loaded at once (a school has far fewer than this). */
const LOAD_LIMIT = 1000

export default function CourseManagementPage({ role }: CourseManagementPageProps) {
  const canManage = role === 'ADMIN'
  const navigate = useNavigate()
  const location = useLocation()

  const [courses, setCourses] = useState<Course[]>([])
  const [teachers, setTeachers] = useState<UserSummary[]>([])
  // Search, filters and paging live in the URL, so coming back from a course keeps them.
  const [searchParams, setSearchParams] = useSearchParams()
  const filters = useMemo(() => readFilters(searchParams), [searchParams])
  const search = (searchParams.get('q') ?? '').trim().toLowerCase()
  const page = Math.max(0, Number(searchParams.get('page')) - 1 || 0)
  const size = PAGE_SIZES.includes(Number(searchParams.get('size'))) ? Number(searchParams.get('size')) : 10
  const [searchInput, setSearchInput] = useState(searchParams.get('q') ?? '')
  const [filterOpen, setFilterOpen] = useState(false)
  const teacherFilter = canManage ? filters.teacher : 'all'

  const updateParams = useCallback((change: (params: URLSearchParams) => void) => {
    setSearchParams(current => {
      const next = new URLSearchParams(current)
      change(next)
      return next
    }, { replace: true })
  }, [setSearchParams])
  const setPage = (next: number) => updateParams(params => { if (next > 0) params.set('page', String(next + 1)); else params.delete('page') })
  const setSize = (next: number) => updateParams(params => { params.delete('page'); if (next !== 10) params.set('size', String(next)); else params.delete('size') })
  const applyFilters = (next: CourseListFilters) => updateParams(params => { writeFilters(params, next); params.delete('page') })

  useEffect(() => { rememberListUrl(`${location.pathname}${location.search}`) }, [location.pathname, location.search])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState((location.state as { notice?: string } | null)?.notice ?? '')
  const [creating, setCreating] = useState(false)


  useEffect(() => {
    if (!canManage) return
    void courseService.getTeachers().then(setTeachers)
  }, [canManage])

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const result = canManage
        ? await courseService.listForAdmin({ page: 0, size: LOAD_LIMIT, teacherId: teacherFilter === 'all' ? undefined : teacherFilter })
        : await courseService.listForTeacher({ page: 0, size: LOAD_LIMIT })
      setCourses(result.content || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách khóa học.')
    } finally {
      setLoading(false)
    }
  }, [canManage, teacherFilter])

  useEffect(() => { void load() }, [load])

  useDebouncedSearch(searchInput, value => {
    if (value.trim() === (searchParams.get('q') ?? '').trim()) return
    updateParams(params => { if (value.trim()) params.set('q', value.trim()); else params.delete('q'); params.delete('page') })
  })

  // The course list API has no filter params yet: every filter applies here, then the result is paged here.
  const filteredCourses = useMemo(() => courses.filter(course => {
    if (search && !`${course.name} ${course.description ?? ''} ${course.teacher?.fullName ?? ''}`.toLowerCase().includes(search)) return false
    return matchesFilters(course, filters)
  }), [courses, filters, search])

  const total = filteredCourses.length
  const totalPages = Math.ceil(total / size)
  const visibleCourses = filteredCourses.slice(page * size, page * size + size)

  const stats = useMemo(() => {
    const active = filteredCourses.filter(course => course.isActive).length
    const teacherIds = new Set(filteredCourses.map(course => course.teacher?.id).filter((id): id is number => id !== undefined))
    return { active, inactive: filteredCourses.length - active, teachers: teacherIds.size }
  }, [filteredCourses])

  const resetFilters = () => {
    setSearchInput('')
    setSearchParams(new URLSearchParams(), { replace: true })
  }

  const openDetail = (course: Course) => navigate(`/courses/${course.id}/overview`, { state: { course } })

  const filterCount = countFilters(filters, canManage)
  const filtersActive = Boolean(search) || filterCount > 0

  return (
    <div className="sm-page">
      <MessageComponent type="error" message={error} onClose={() => setError('')} />
      <MessageComponent type="success" message={notice} onClose={() => setNotice('')} />

      <div className="sm-kpi-grid">
        <KpiCard icon={<GraduationCap size={18} />} label={canManage ? 'Tổng khóa học' : 'Khóa học phụ trách'} value={String(total)} sub={filtersActive ? 'Theo bộ lọc' : canManage ? 'Toàn hệ thống' : 'Được phân công cho bạn'} />
        <KpiCard icon={<Unlock size={18} />} label="Đang mở" value={String(stats.active)} sub={filtersActive ? 'Theo bộ lọc' : 'Tất cả khóa học'} />
        <KpiCard icon={<Lock size={18} />} label="Tạm ngưng" value={String(stats.inactive)} sub={filtersActive ? 'Theo bộ lọc' : 'Tất cả khóa học'} />
        <KpiCard icon={<User size={18} />} label="Giáo viên phụ trách" value={String(stats.teachers)} sub={filtersActive ? 'Theo bộ lọc' : 'Tất cả khóa học'} />
      </div>

      <section className="sm-card sm-list-card">
        <div className="cm-toolbar-top">
          <label className="cm-search-wrap">
            <Search size={15} />
            <input
              value={searchInput}
              onChange={event => setSearchInput(event.target.value)}
              placeholder="Tìm theo tên khóa học..."
              aria-label="Tìm kiếm khóa học"
            />
          </label>
          <div className="cm-toolbar-actions">
            {filtersActive && <button type="button" className="cm-reset-btn" onClick={resetFilters}>Xóa bộ lọc</button>}
            <Button
              variant="outline"
              size="icon"
              title="Bộ lọc nâng cao"
              aria-label="Bộ lọc nâng cao"
              aria-pressed={filterOpen}
              className={`cm-filter-toggle${filterOpen ? ' cm-filter-toggle--open' : ''}`}
              onClick={() => setFilterOpen(open => !open)}
            >
              <Filter size={16} />
              {filterCount > 0 && <span className="cm-filter-count">{filterCount}</span>}
            </Button>
            <Button
              variant="outline"
              size="icon"
              title="Làm mới"
              aria-label="Làm mới danh sách khóa học"
              disabled={loading}
              onClick={() => void load()}
            >
              <RefreshCw size={15} className={loading ? 'cm-spin' : ''} />
            </Button>
            {canManage && (
              <Button
                variant="primary"
                icon={<Plus size={16} />}
                onClick={() => setCreating(true)}
              >
                Thêm khóa học
              </Button>
            )}
          </div>
        </div>

        {filterOpen && <CourseFilterPanel value={filters} teachers={canManage ? teachers : undefined} onApply={applyFilters} />}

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
                  <span>{filtersActive ? 'Thử đổi từ khóa hoặc bộ lọc.' : canManage ? 'Bấm "Thêm khóa học" để tạo khóa học đầu tiên.' : 'Bạn chưa được phân công phụ trách khóa học nào.'}</span>
                </div></td></tr>
              ) : visibleCourses.map(course => (
                <CourseTableRow key={course.id} course={course} onView={openDetail} />
              ))}
            </tbody>
          </table>
        </ScrollArea>

        {total > 0 && (
          <Pagination page={page} totalPages={totalPages} totalElements={total} itemName="khóa học" loading={loading} size={size} onPageChange={setPage} onSizeChange={setSize} />
        )}
      </section>

      {canManage && creating && (
        <CourseFormModal
          course={null}
          teachers={teachers}
          onClose={() => setCreating(false)}
          onSaved={saved => {
            setCreating(false)
            setNotice(`Đã tạo khóa học "${saved.name}".`)
            void load()
          }}
        />
      )}

    </div>
  )
}
