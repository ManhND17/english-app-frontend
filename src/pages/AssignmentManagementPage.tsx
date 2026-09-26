import { useCallback, useEffect, useMemo, useState } from 'react'
import { ClipboardList, FileCheck, Hourglass, Pencil, Plus, RefreshCw, Search, Trash2, Users } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import Button from '../components/common/Button'
import ConfirmDeleteModal from '../components/common/ConfirmDeleteModal'
import CourseSelect from '../components/common/CourseSelect'
import KpiCard from '../components/common/KpiCard'
import MessageComponent from '../components/MessageComponent'
import Pagination from '../components/common/Pagination'
import DeadlineBadge from '../components/assignments/DeadlineBadge'
import { assignmentService } from '../services/assignmentService'
import { courseService } from '../services/courseService'
import { learningTargetService } from '../services/learningTargetService'
import type { Assignment, Course, SpeakingScenario, Topic } from '../types'
import { describeAssignmentTarget, moduleTypeLabels } from '../utils/assignment'
import ScrollArea from '../components/common/ScrollArea'

export default function AssignmentManagementPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const initialCourseId = useMemo(() => Number(new URLSearchParams(location.search).get('courseId')) || '', [location.search])
  const [courses, setCourses] = useState<Course[]>([])
  const [courseId, setCourseId] = useState<number | ''>(initialCourseId)
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [topics, setTopics] = useState<Topic[]>([])
  const [scenarios, setScenarios] = useState<SpeakingScenario[]>([])
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [size, setSize] = useState(10)
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState((location.state as { notice?: string } | null)?.notice || '')
  const [deleting, setDeleting] = useState<Assignment | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  useEffect(() => {
    void (async () => {
      try {
        const list = (await courseService.listForTeacher({ size: 100 })).content || []
        setCourses(list)
        setCourseId(current => current || list[0]?.id || '')
        if (list.length === 0) setLoading(false)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Không thể tải danh sách khóa học.')
        setLoading(false)
      }
    })()
    void Promise.allSettled([learningTargetService.listTopics(), learningTargetService.listScenarios()]).then(([topicResult, scenarioResult]) => {
      if (topicResult.status === 'fulfilled') setTopics(topicResult.value)
      if (scenarioResult.status === 'fulfilled') setScenarios(scenarioResult.value)
    })
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => { setPage(0); setSearch(searchInput.trim()) }, 350)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  useEffect(() => {
    if (courseId) navigate(`/assignments?courseId=${courseId}`, { replace: true })
  }, [courseId, navigate])

  const loadAssignments = useCallback(async () => {
    if (!courseId) { setAssignments([]); setTotalElements(0); setTotalPages(0); return }
    setLoading(true)
    setError('')
    try {
      const result = await assignmentService.list(courseId, { page, size, keyword: search || undefined })
      setAssignments(result.content || [])
      setTotalPages(result.totalPages)
      setTotalElements(result.totalElements)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách bài tập.')
    } finally {
      setLoading(false)
    }
  }, [courseId, page, search, size])

  useEffect(() => { void loadAssignments() }, [loadAssignments])

  const currentCourse = courses.find(course => course.id === courseId)
  const activeStudents = assignments[0]?.submissionStats?.activeStudents ?? 0
  const pendingOnPage = assignments.reduce((sum, item) => {
    const stats = item.submissionStats
    return sum + (stats ? stats.submittedCount - stats.gradedCount : 0)
  }, 0)

  const openForm = (assignment?: Assignment) => navigate(
    assignment ? `/assignments/${assignment.id}/edit?courseId=${courseId}` : `/assignments/new?courseId=${courseId}`,
    { state: { courseName: currentCourse?.name, assignment } },
  )
  const openSubmissions = (assignment: Assignment) => navigate(`/submissions?courseId=${courseId}&assignmentId=${assignment.id}`)

  const requestDelete = (assignment: Assignment) => {
    if ((assignment.submissionStats?.submittedCount ?? 0) > 0) {
      setError(`Bài tập "${assignment.title}" đã có bài nộp nên không thể xóa.`)
      return
    }
    setDeleting(assignment)
  }

  const confirmDelete = async () => {
    if (!deleting || !courseId) return
    setIsDeleting(true)
    setError('')
    try {
      await assignmentService.remove(courseId, deleting.id)
      setNotice(`Đã xóa bài tập "${deleting.title}".`)
      setDeleting(null)
      if (assignments.length === 1 && page > 0) setPage(page - 1)
      else await loadAssignments()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể xóa bài tập.')
      setDeleting(null)
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <div className="sm-page">
      <MessageComponent type="error" message={error} onClose={() => setError('')} />
      <MessageComponent type="success" message={notice} onClose={() => setNotice('')} />

      <div className="sm-card">
        <div className="sm-toolbar">
          <div className="sm-toolbar-filters">
            <CourseSelect courses={courses} value={courseId} onChange={value => { setPage(0); setCourseId(value) }} />
            <label className="sm-search-wrap">
              <Search size={15} />
              <input value={searchInput} onChange={event => setSearchInput(event.target.value)} placeholder="Tìm theo tên bài tập..." aria-label="Tìm kiếm bài tập" />
            </label>
          </div>
          <div className="as-toolbar-actions">
            <Button variant="outline" size="icon" icon={<RefreshCw size={15} />} title="Làm mới" aria-label="Làm mới" disabled={!courseId || loading} onClick={() => void loadAssignments()} />
            <Button variant="primary" icon={<Plus size={16} />} disabled={!courseId} onClick={() => openForm()}>Giao bài tập mới</Button>
          </div>
        </div>
      </div>

      <div className="sm-kpi-grid">
        <KpiCard icon={<ClipboardList size={18} />} label="Bài tập đã giao" value={String(totalElements)} sub={currentCourse?.name || 'Chưa chọn khóa học'} />
        <KpiCard icon={<Users size={18} />} label="Học viên đang học" value={String(activeStudents)} sub="Trạng thái ACTIVE trong khóa" />
        <KpiCard icon={<Hourglass size={18} />} label="Bài nộp chờ chấm" value={String(pendingOnPage)} sub="Trong các bài tập ở trang này" />
      </div>

      <div className="sm-card cc-table-card">
        <ScrollArea direction="horizontal" className="sm-table-wrap">
          <table className="sm-table cc-table as-table">
            <thead>
              <tr>
                <th className="sm-col-id">#ID</th>
                <th>Bài tập</th>
                <th>Nội dung giao</th>
                <th>Hạn nộp</th>
                <th>Tiến độ nộp bài</th>
                <th className="sm-col-actions as-col-actions">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? Array.from({ length: 4 }, (_, index) => (
                <tr key={index} className="cm-skeleton-row">
                  <td><span className="cm-sk cm-sk-code" /></td><td><span className="cm-sk cm-sk-text" /></td><td><span className="cm-sk cm-sk-teacher" /></td>
                  <td><span className="cm-sk cm-sk-date" /></td><td><span className="cm-sk cm-sk-text" /></td><td><span className="cm-sk cm-sk-actions" /></td>
                </tr>
              )) : !courseId ? (
                <tr><td colSpan={6}><div className="sm-empty"><ClipboardList size={32} /><strong>Chưa chọn khóa học</strong><span>Chọn một khóa học bạn phụ trách để xem và giao bài tập.</span></div></td></tr>
              ) : assignments.length === 0 ? (
                <tr><td colSpan={6}><div className="sm-empty"><ClipboardList size={32} /><strong>{search ? 'Không tìm thấy bài tập phù hợp' : 'Chưa có bài tập nào'}</strong><span>{search ? 'Thử từ khóa khác.' : 'Bấm "Giao bài tập mới" để giao bài cho học viên trong khóa.'}</span></div></td></tr>
              ) : assignments.map(assignment => {
                const stats = assignment.submissionStats
                const percent = stats && stats.activeStudents > 0 ? Math.min(100, Math.round(stats.submittedCount / stats.activeStudents * 100)) : 0
                return (
                  <tr key={assignment.id}>
                    <td className="sm-col-id">#{assignment.id}</td>
                    <td>
                      <div className="as-title-cell">
                        <strong>{assignment.title}</strong>
                        {assignment.description && <span>{assignment.description}</span>}
                      </div>
                    </td>
                    <td>
                      <div className="as-target-cell">
                        <span className={`as-module as-module--${assignment.moduleType.toLowerCase()}`}>{moduleTypeLabels[assignment.moduleType]}</span>
                        <span>{describeAssignmentTarget(assignment, topics, scenarios)}</span>
                      </div>
                    </td>
                    <td><DeadlineBadge deadlineAt={assignment.deadlineAt} /></td>
                    <td>
                      {stats ? (
                        <div className="as-progress">
                          <div className="as-progress-track"><i style={{ width: `${percent}%` }} /></div>
                          <span>{stats.submittedCount}/{stats.activeStudents} đã nộp · {stats.gradedCount} đã chấm{stats.lateCount > 0 ? ` · ${stats.lateCount} trễ` : ''}</span>
                        </div>
                      ) : '—'}
                    </td>
                    <td>
                      <div className="sm-actions-wrap">
                        <Button variant="outline" size="icon" className="app-btn--sm" title="Xem bài nộp & chấm điểm" onClick={() => openSubmissions(assignment)}><FileCheck size={15} /></Button>
                        <Button variant="outline" size="icon" className="app-btn--sm" title="Chỉnh sửa" onClick={() => openForm(assignment)}><Pencil size={15} /></Button>
                        <Button variant="ghost" size="icon" className="app-btn--sm cc-danger-button" title={(stats?.submittedCount ?? 0) > 0 ? 'Đã có bài nộp, không thể xóa' : 'Xóa'} disabled={(stats?.submittedCount ?? 0) > 0} onClick={() => requestDelete(assignment)}><Trash2 size={15} /></Button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </ScrollArea>
      </div>

      {courseId !== '' && <Pagination page={page} totalPages={totalPages} totalElements={totalElements} itemName="bài tập" loading={loading} size={size} onPageChange={setPage} onSizeChange={newSize => { setSize(newSize); setPage(0) }} />}

      <ConfirmDeleteModal isOpen={deleting !== null} title="Xác nhận xóa bài tập" itemName={deleting?.title || ''} isDeleting={isDeleting} onConfirm={() => void confirmDelete()} onCancel={() => { if (!isDeleting) setDeleting(null) }} />
    </div>
  )
}
