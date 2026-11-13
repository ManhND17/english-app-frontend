import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, Users } from 'lucide-react'
import Pagination from '../common/Pagination'
import StudentStatusBadge from '../students/StudentStatusBadge'
import { assignmentProgress, formatAverageScore, isStudentActive, studentInitials, studentName, studentUserId } from '../students/studentDisplay'
import { courseService } from '../../services/courseService'
import type { CourseStudentDetail, CourseStudentStatus } from '../../types'
import { formatDate } from '../../utils/format'
import ScrollArea from '../common/ScrollArea'
import { useDebouncedSearch } from '../../hooks/useDebouncedSearch'
import { usePagination } from '../../hooks/usePagination'

export interface CourseStudentsSectionProps {
  courseId: number
}

type StatusFilter = 'ALL' | CourseStudentStatus

const COLUMN_COUNT = 5

/** Read-only enrollment list shown on the course detail page. */
export default function CourseStudentsSection({ courseId }: CourseStudentsSectionProps) {
  const navigate = useNavigate()
  const [students, setStudents] = useState<CourseStudentDetail[]>([])
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<StatusFilter>('ALL')
  const { page, size, setPage, setSize } = usePagination({ defaultSize: 10 })
  const [totalPages, setTotalPages] = useState(0)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useDebouncedSearch(searchInput, value => { setSearch(value); setPage(0) })

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const result = await courseService.getStudents(courseId, { page, size, keyword: search || undefined, status: status === 'ALL' ? undefined : status })
      setStudents(result.content || [])
      setTotalPages(result.totalPages || 0)
      setTotal(result.totalElements || 0)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách học viên.')
    } finally {
      setLoading(false)
    }
  }, [courseId, page, search, size, status])

  useEffect(() => { void load() }, [load])

  const filtered = Boolean(search) || status !== 'ALL'

  return (
    <section className="sm-card sm-list-card cm-students-section">
      <div className="sm-list-toolbar">
        <div className="cm-students-title">
          <h2 className="cm-section-title"><Users size={17} /> Học viên trong khóa</h2>
          <strong className="cm-count">{total}</strong>
        </div>
        <div className="sm-toolbar-filters">
          <label className="sm-search-wrap">
            <Search size={15} />
            <input value={searchInput} onChange={event => setSearchInput(event.target.value)} placeholder="Tìm tên hoặc email..." aria-label="Tìm học viên trong khóa" />
          </label>
          <select className="cm-select" value={status} aria-label="Lọc theo trạng thái" onChange={event => { setStatus(event.target.value as StatusFilter); setPage(0) }}>
            <option value="ALL">Tất cả trạng thái</option>
            <option value="ACTIVE">Đang học</option>
            <option value="INACTIVE">Tạm ngưng</option>
          </select>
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
            </tr>
          </thead>
          <tbody>
            {loading ? Array.from({ length: 4 }, (_, index) => (
              <tr key={index} className="cm-skeleton-row">
                <td><span className="cm-sk cm-sk-teacher" /></td><td><span className="cm-sk cm-sk-date" /></td>
                <td><span className="cm-sk cm-sk-text" /></td><td><span className="cm-sk cm-sk-code" /></td><td><span className="cm-sk cm-sk-badge" /></td>
              </tr>
            )) : error ? (
              <tr><td colSpan={COLUMN_COUNT}><div className="sm-empty"><Users size={28} /><strong>Không tải được học viên</strong><span>{error}</span></div></td></tr>
            ) : students.length === 0 ? (
              <tr><td colSpan={COLUMN_COUNT}><div className="sm-empty"><Users size={28} /><strong>{filtered ? 'Không có học viên phù hợp' : 'Khóa học chưa có học viên'}</strong></div></td></tr>
            ) : students.map(item => {
              const progress = assignmentProgress(item)
              const active = isStudentActive(item)
              return (
                <tr key={item.id} className={`sm-row${active ? '' : ' sm-row--inactive'}`}>
                  <td>
                    <button type="button" className="sm-student-cell" title="Xem hồ sơ học viên" onClick={() => navigate(`/students/${courseId}/${studentUserId(item)}`)}>
                      <span className="sm-avatar" aria-hidden="true">{studentInitials(item)}</span>
                      <span className="sm-student-meta"><strong>{studentName(item)}</strong><span>{item.studentInfo?.email || '—'}</span></span>
                    </button>
                  </td>
                  <td className="sm-student-date">{formatDate(item.joinedAt)}</td>
                  <td>
                    <div className="sm-progress" title={`${progress.done}/${progress.total} bài tập`}>
                      <div className="sm-progress-track"><i style={{ width: `${progress.percent}%` }} /></div>
                      <span>{progress.done}/{progress.total}</span>
                    </div>
                  </td>
                  <td className="sm-score">{formatAverageScore(item)}</td>
                  <td><StudentStatusBadge active={active} /></td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </ScrollArea>

      {total > 0 && (
        <Pagination page={page} totalPages={totalPages} totalElements={total} itemName="học viên" loading={loading} size={size} onPageChange={setPage} onSizeChange={setSize} />
      )}
    </section>
  )
}
