import { useCallback, useEffect, useMemo, useState } from 'react'
import { BookOpenCheck, BookOpenText, ClipboardList, FileCheck, Headphones, Hourglass, Mic, Pencil, Plus, RefreshCw, Search, SpellCheck, Trash2, TrendingUp, Users, Volume2 } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import Button from '../components/common/Button'
import ConfirmDeleteModal from '../components/common/ConfirmDeleteModal'
import CourseSelect from '../components/common/CourseSelect'
import KpiCard from '../components/common/KpiCard'
import MessageComponent from '../components/MessageComponent'
import Pagination from '../components/common/Pagination'
import AssignmentFormModal from '../components/assignments/AssignmentFormModal'
import DeadlineBadge from '../components/assignments/DeadlineBadge'
import { assignmentService } from '../services/assignmentService'
import { courseService } from '../services/courseService'
import { learningTargetService } from '../services/learningTargetService'
import { skillExerciseService } from '../services/skillExerciseService'
import type { SkillExerciseCatalogItem } from '../skillExerciseTypes'
import type { Assignment, AssignmentSummary, Course, ModuleType, SpeakingScenario, Topic } from '../types'
import { describeAssignmentTarget, moduleTypeLabels } from '../utils/assignment'
import ScrollArea from '../components/common/ScrollArea'
import { useDebouncedSearch } from '../hooks/useDebouncedSearch'

const MODULE_ICONS: Record<ModuleType, JSX.Element> = {
  VOCABULARY: <BookOpenCheck size={17} />,
  PRONUNCIATION: <Volume2 size={17} />,
  SPEAKING: <Mic size={17} />,
  READING: <BookOpenText size={17} />,
  LISTENING: <Headphones size={17} />,
  GRAMMAR: <SpellCheck size={17} />,
}

/** `fixedCourseId`: inside a course page, the course is fixed, the picker hidden and links stay in that page. */
export default function AssignmentManagementPage({ fixedCourseId }: { fixedCourseId?: number } = {}) {
  const location = useLocation()
  const navigate = useNavigate()
  const initialQuery = useMemo(() => new URLSearchParams(location.search), [location.search])
  const initialCourseId = fixedCourseId ?? (Number(initialQuery.get('courseId')) || '')
  const [courses, setCourses] = useState<Course[]>([])
  const [courseId, setCourseId] = useState<number | ''>(initialCourseId)
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [topics, setTopics] = useState<Topic[]>([])
  const [scenarios, setScenarios] = useState<SpeakingScenario[]>([])
  const [exercises, setExercises] = useState<SkillExerciseCatalogItem[]>([])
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
  /** undefined = closed, null = new assignment. `?new=1` (e.g. from the overview) opens the form on load. */
  const [editing, setEditing] = useState<Assignment | null | undefined>(() => (initialQuery.get('new') === '1' ? null : undefined))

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
    void Promise.allSettled([learningTargetService.listTopics(), learningTargetService.listScenarios(),
      skillExerciseService.catalog()]).then(([topicResult, scenarioResult, exerciseResult]) => {
      if (topicResult.status === 'fulfilled') setTopics(topicResult.value)
      if (scenarioResult.status === 'fulfilled') setScenarios(scenarioResult.value)
      if (exerciseResult.status === 'fulfilled') setExercises(exerciseResult.value.content || [])
    })
  }, [])

  useDebouncedSearch(searchInput, value => { setPage(0); setSearch(value) })

  useEffect(() => {
    if (courseId && !fixedCourseId) navigate(`/assignments?courseId=${courseId}`, { replace: true })
  }, [courseId, fixedCourseId, navigate])

  // KPI cards count every assignment of the course: unlike the list, they ignore the search and the page.
  const [summary, setSummary] = useState<AssignmentSummary | null>(null)

  const loadAssignments = useCallback(async () => {
    if (!courseId) { setAssignments([]); setTotalElements(0); setTotalPages(0); setSummary(null); return }
    setLoading(true)
    setError('')
    try {
      const [result, courseSummary] = await Promise.all([
        assignmentService.list(courseId, { page, size, keyword: search || undefined }),
        // The KPI cards are secondary: if their summary fails, the list still shows.
        assignmentService.summary(courseId).catch(() => null),
      ])
      setSummary(courseSummary)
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

  const expected = summary?.expected ?? 0
  const submitRate = summary && expected > 0 ? Math.round(summary.submitted / expected * 100) : null

  const openForm = (assignment?: Assignment) => setEditing(assignment ?? null)

  const onSaved = (saved: Assignment, created: boolean) => {
    setEditing(undefined)
    setNotice(created ? `Đã giao bài tập "${saved.title}" cho học viên.` : `Đã cập nhật bài tập "${saved.title}".`)
    if (created && page !== 0) setPage(0)
    else void loadAssignments()
  }
  const openSubmissions = (assignment: Assignment) => navigate(fixedCourseId
    ? `/courses/${courseId}/grading?assignmentId=${assignment.id}`
    : `/submissions?courseId=${courseId}&assignmentId=${assignment.id}`)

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

      <div className="sm-kpi-grid">
        <KpiCard icon={<ClipboardList size={18} />} label="Bài tập đã giao" value={summary ? String(summary.total) : loading ? '…' : '—'} sub={summary ? `${summary.open} bài còn hạn nộp` : ''} />
        <KpiCard icon={<Users size={18} />} label="Học viên đang học" value={summary ? String(summary.activeStudents) : loading ? '…' : '—'} sub="Nhận bài tập được giao" />
        <KpiCard icon={<Hourglass size={18} />} label="Bài nộp chờ chấm" value={summary ? String(summary.pendingGrading) : loading ? '…' : '—'} sub="Chưa có điểm" />
        <KpiCard icon={<TrendingUp size={18} />} label="Tỷ lệ nộp bài" value={!summary ? (loading ? '…' : '—') : submitRate === null ? '—' : `${submitRate}%`} sub={summary && expected > 0 ? `${summary.submitted}/${expected} lượt nộp` : 'Chưa có bài tập'} progress={submitRate ?? undefined} />
      </div>

      <section className="sm-card sm-list-card">
        <div className="sm-list-toolbar">
          <div className="sm-toolbar-filters">
            {!fixedCourseId && <CourseSelect courses={courses} value={courseId} onChange={value => { setPage(0); setCourseId(value) }} />}
            <label className="sm-search-wrap">
              <Search size={15} />
              <input value={searchInput} onChange={event => setSearchInput(event.target.value)} placeholder="Tìm theo tên bài tập..." aria-label="Tìm kiếm bài tập" />
            </label>
          </div>
          <div className="sm-list-actions">
            <Button variant="outline" size="icon" title="Làm mới" aria-label="Làm mới" disabled={!courseId || loading} onClick={() => void loadAssignments()}>
              <RefreshCw size={15} className={loading ? 'cm-spin' : ''} />
            </Button>
            <Button variant="primary" icon={<Plus size={16} />} disabled={!courseId} onClick={() => openForm()}>Giao bài tập</Button>
          </div>
        </div>

        <ScrollArea direction="horizontal" className="sm-table-wrap">
          <table className="sm-table sm-student-table as-table as-assignments-table">
            <thead>
              <tr>
                <th>Bài tập</th>
                <th>Nội dung giao</th>
                <th>Hạn nộp</th>
                <th>Tiến độ nộp bài</th>
                <th className="as-col-pending">Chờ chấm</th>
                <th className="sm-col-actions">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? Array.from({ length: 4 }, (_, index) => (
                <tr key={index} className="cm-skeleton-row">{Array.from({ length: 6 }, (_, cell) => <td key={cell}><span className="cm-sk cm-sk-text" /></td>)}</tr>
              )) : !courseId ? (
                <tr><td colSpan={6}><div className="sm-empty"><ClipboardList size={32} /><strong>Chưa chọn khóa học</strong><span>Chọn một khóa học bạn phụ trách để xem và giao bài tập.</span></div></td></tr>
              ) : assignments.length === 0 ? (
                <tr><td colSpan={6}><div className="sm-empty"><ClipboardList size={32} /><strong>{search ? 'Không tìm thấy bài tập phù hợp' : 'Chưa có bài tập nào'}</strong><span>{search ? 'Thử từ khóa khác.' : 'Bấm "Giao bài tập" để giao bài cho học viên trong khóa.'}</span></div></td></tr>
              ) : assignments.map(assignment => {
                const stats = assignment.submissionStats
                const percent = stats && stats.activeStudents > 0 ? Math.min(100, Math.round(stats.submittedCount / stats.activeStudents * 100)) : 0
                const pending = stats ? Math.max(0, stats.submittedCount - stats.gradedCount) : 0
                const hasSubmissions = (stats?.submittedCount ?? 0) > 0
                const target = describeAssignmentTarget(assignment, topics, scenarios, exercises)
                return (
                  <tr key={assignment.id} className="sm-row">
                    <td>
                      <button type="button" className="sm-student-cell" title="Xem bài nộp & chấm điểm" onClick={() => openSubmissions(assignment)}>
                        <span className="as-module-icon" aria-hidden="true">{MODULE_ICONS[assignment.moduleType]}</span>
                        <span className="sm-student-meta cm-course-meta">
                          <strong title={assignment.title}>{assignment.title}</strong>
                          <span title={assignment.description || undefined}>{assignment.description || 'Chưa có hướng dẫn'}</span>
                        </span>
                      </button>
                    </td>
                    <td data-label="Nội dung giao">
                      <div className="as-target-cell">
                        <span className="as-module">{moduleTypeLabels[assignment.moduleType]}</span>
                        <span title={target}>{target}</span>
                      </div>
                    </td>
                    <td data-label="Hạn nộp"><DeadlineBadge deadlineAt={assignment.deadlineAt} /></td>
                    <td data-label="Tiến độ nộp bài">
                      {stats ? (
                        <div className="as-progress">
                          <div className="as-progress-head"><strong>{stats.submittedCount}/{stats.activeStudents}</strong><span>{percent}%</span></div>
                          <div className="as-progress-track"><i style={{ width: `${percent}%` }} /></div>
                          {stats.lateCount > 0 && <span className="as-progress-note">{stats.lateCount} bài nộp trễ</span>}
                        </div>
                      ) : '—'}
                    </td>
                    <td className="as-col-pending" data-label="Chờ chấm">{pending > 0 ? <span className="as-pending">{pending}</span> : <span className="cm-muted">0</span>}</td>
                    <td className="as-col-actions">
                      <div className="sm-actions-wrap">
                        <Button variant="ghost" size="icon" className="app-btn--sm" title="Chấm bài" aria-label="Chấm bài" onClick={() => openSubmissions(assignment)}><FileCheck size={15} /></Button>
                        <Button variant="ghost" size="icon" className="app-btn--sm" title="Chỉnh sửa" aria-label="Chỉnh sửa" onClick={() => openForm(assignment)}><Pencil size={15} /></Button>
                        <Button variant="ghost" size="icon" className="app-btn--sm cc-danger-button" title={hasSubmissions ? 'Đã có bài nộp, không thể xóa' : 'Xóa'} aria-label="Xóa" disabled={hasSubmissions} onClick={() => requestDelete(assignment)}><Trash2 size={15} /></Button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </ScrollArea>

        {courseId !== '' && totalElements > 0 && <Pagination page={page} totalPages={totalPages} totalElements={totalElements} itemName="bài tập" loading={loading} size={size} onPageChange={setPage} onSizeChange={newSize => { setSize(newSize); setPage(0) }} />}
      </section>

      {editing !== undefined && courseId !== '' && (
        <AssignmentFormModal courseId={courseId} assignment={editing} topics={topics} scenarios={scenarios} onClose={() => setEditing(undefined)} onSaved={onSaved} />
      )}

      <ConfirmDeleteModal isOpen={deleting !== null} title="Xác nhận xóa bài tập" itemName={deleting?.title || ''} isDeleting={isDeleting} onConfirm={() => void confirmDelete()} onCancel={() => { if (!isDeleting) setDeleting(null) }} />
    </div>
  )
}
