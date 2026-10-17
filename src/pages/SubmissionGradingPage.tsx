import { useCallback, useEffect, useMemo, useState } from 'react'
import { CheckCircle2, ClipboardList, FileCheck, Hourglass, Inbox, ListFilter, PenLine, RefreshCw, UserX } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import Button from '../components/common/Button'
import CourseSelect from '../components/common/CourseSelect'
import SelectMenu, { type SelectMenuOption } from '../components/common/SelectMenu'
import DeadlineBadge from '../components/assignments/DeadlineBadge'
import KpiCard from '../components/common/KpiCard'
import MessageComponent from '../components/MessageComponent'
import Pagination from '../components/common/Pagination'
import GradeSubmissionModal from '../components/assignments/GradeSubmissionModal'
import SubmissionStatusBadge from '../components/assignments/SubmissionStatusBadge'
import { assignmentService } from '../services/assignmentService'
import { courseService } from '../services/courseService'
import type { Assignment, AssignmentSubmission, AssignmentSubmissionStatus, Course, VocabularyAssignmentProgress } from '../types'
import { formatScore, moduleTypeLabels, submissionStatusLabels } from '../utils/assignment'
import { formatDateTime } from '../utils/format'
import ScrollArea from '../components/common/ScrollArea'

const initials = (name: string) => { const parts = name.trim().split(/\s+/); return (parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : name.slice(0, 2)).toUpperCase() }

export default function SubmissionGradingPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const query = useMemo(() => new URLSearchParams(location.search), [location.search])
  const [courses, setCourses] = useState<Course[]>([])
  const [courseId, setCourseId] = useState<number | ''>(() => Number(query.get('courseId')) || '')
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [assignmentId, setAssignmentId] = useState<number | ''>(() => Number(query.get('assignmentId')) || '')
  const [status, setStatus] = useState<AssignmentSubmissionStatus | ''>('')
  const [submissions, setSubmissions] = useState<AssignmentSubmission[]>([])
  const [page, setPage] = useState(0)
  const [size, setSize] = useState(10)
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState(0)
  const [loadingAssignments, setLoadingAssignments] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [grading, setGrading] = useState<number | null>(null)
  const [wordProgress, setWordProgress] = useState<VocabularyAssignmentProgress | null>(null)

  useEffect(() => {
    courseService.listForTeacher({ size: 100 })
      .then(result => {
        const list = result.content || []
        setCourses(list)
        setCourseId(current => current || list[0]?.id || '')
      })
      .catch(err => setError(err instanceof Error ? err.message : 'Không thể tải danh sách khóa học.'))
  }, [])

  const loadAssignments = useCallback(async () => {
    if (!courseId) { setAssignments([]); return }
    setLoadingAssignments(true)
    try {
      const list = (await assignmentService.list(courseId, { size: 100 })).content || []
      setAssignments(list)
      setAssignmentId(current => (current && list.some(item => item.id === current) ? current : list[0]?.id || ''))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách bài tập.')
    } finally {
      setLoadingAssignments(false)
    }
  }, [courseId])

  useEffect(() => { void loadAssignments() }, [loadAssignments])

  useEffect(() => {
    if (!courseId) return
    navigate(`/submissions?courseId=${courseId}${assignmentId ? `&assignmentId=${assignmentId}` : ''}`, { replace: true })
  }, [assignmentId, courseId, navigate])

  const loadSubmissions = useCallback(async () => {
    if (!courseId || !assignmentId) { setSubmissions([]); setTotalElements(0); setTotalPages(0); return }
    setLoading(true)
    setError('')
    try {
      const result = await assignmentService.listSubmissions(courseId, assignmentId, { page, size, status: status || undefined })
      setSubmissions(result.content || [])
      setTotalPages(result.totalPages)
      setTotalElements(result.totalElements)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách bài nộp.')
    } finally {
      setLoading(false)
    }
  }, [assignmentId, courseId, page, size, status])

  useEffect(() => { void loadSubmissions() }, [loadSubmissions])

  const assignment = assignments.find(item => item.id === assignmentId)
  const stats = assignment?.submissionStats
  const vocabularyAssignment = assignment?.moduleType === 'VOCABULARY'

  const loadWordProgress = useCallback(async () => {
    if (!courseId || !assignmentId || !vocabularyAssignment) { setWordProgress(null); return }
    try {
      setWordProgress(await assignmentService.getVocabularyProgress(courseId, assignmentId))
    } catch (err) {
      setWordProgress(null)
      setError(err instanceof Error ? err.message : 'Không thể tải tiến độ học viên.')
    }
  }, [assignmentId, courseId, vocabularyAssignment])

  useEffect(() => { void loadWordProgress() }, [loadWordProgress])

  const notSubmitted = wordProgress?.students.filter(student => !student.submissionStatus) ?? []

  const onGraded = (graded: AssignmentSubmission) => {
    const name = graded.studentInfo?.fullName || `học viên #${graded.studentId}`
    setGrading(null)
    setNotice(`Đã lưu điểm ${formatScore(graded.score)} cho ${name}. Học viên sẽ nhận được thông báo.`)
    void loadSubmissions()
    void loadAssignments()
    void loadWordProgress()
  }

  const busy = loading || loadingAssignments
  const pending = stats ? Math.max(0, stats.submittedCount - stats.gradedCount) : 0
  const statusOptions = useMemo<SelectMenuOption<AssignmentSubmissionStatus>[]>(() => [
    { value: 'SUBMITTED', label: submissionStatusLabels.SUBMITTED },
    { value: 'LATE', label: submissionStatusLabels.LATE },
    { value: 'GRADED', label: submissionStatusLabels.GRADED },
  ], [])
  const assignmentOptions = useMemo<SelectMenuOption<number>[]>(() => assignments.map(item => ({
    value: item.id,
    label: item.title,
    hint: `${moduleTypeLabels[item.moduleType]}${item.wordCount ? ` · ${item.wordCount} từ` : ''} · ${item.deadlineAt ? `Hạn ${formatDateTime(item.deadlineAt)}` : 'Không giới hạn'}`,
    badge: item.submissionStats && item.submissionStats.submittedCount > item.submissionStats.gradedCount ? `${item.submissionStats.submittedCount - item.submissionStats.gradedCount} chờ` : undefined,
  })), [assignments])

  return (
    <div className="sm-page">
      <MessageComponent type="error" message={error} onClose={() => setError('')} />
      <MessageComponent type="success" message={notice} onClose={() => setNotice('')} />

      <div className="sm-kpi-grid">
        <KpiCard icon={<Inbox size={18} />} progress={stats && stats.activeStudents > 0 ? stats.submittedCount / stats.activeStudents * 100 : undefined} label="Đã nộp" value={stats ? `${stats.submittedCount}/${stats.activeStudents}` : '—'} sub="Trên số học viên đang học" />
        <KpiCard icon={<Hourglass size={18} />} label="Chờ chấm" value={stats ? String(pending) : '—'} sub={stats && stats.lateCount > 0 ? `Trong đó ${stats.lateCount} bài nộp trễ` : 'Bài nộp chưa có điểm'} />
        <KpiCard icon={<CheckCircle2 size={18} />} progress={stats && stats.submittedCount > 0 ? stats.gradedCount / stats.submittedCount * 100 : undefined} label="Đã chấm" value={stats ? String(stats.gradedCount) : '—'} sub="Đã gửi điểm" />
        <KpiCard icon={<UserX size={18} />} label="Chưa nộp" value={stats ? String(stats.notSubmittedCount) : '—'} sub="Học viên" />
      </div>

      <section className="sm-card sm-list-card">
        <div className="sm-list-toolbar">
          <div className="sm-toolbar-filters as-grading-filters">
            <CourseSelect courses={courses} value={courseId} onChange={value => { setPage(0); setAssignmentId(''); setCourseId(value) }} />
            <div className="as-assignment-select">
              <SelectMenu label="Chọn bài tập" icon={<ClipboardList size={16} />} placeholder={loadingAssignments ? 'Đang tải bài tập…' : 'Chọn bài tập'} options={assignmentOptions} value={assignmentId} disabled={!courseId || loadingAssignments} noOptionsText="Khóa học chưa có bài tập" onChange={value => { setPage(0); setAssignmentId(value) }} />
            </div>
            <div className="as-status-select">
              <SelectMenu
                label="Lọc theo trạng thái"
                icon={<ListFilter size={16} />}
                options={statusOptions}
                value={status}
                emptyOption="Tất cả trạng thái"
                disabled={!assignmentId}
                onChange={value => { setPage(0); setStatus(value) }}
              />
            </div>
          </div>
          <div className="sm-list-actions">
            {assignment && <span className="as-deadline-label">Hạn nộp <DeadlineBadge deadlineAt={assignment.deadlineAt} /></span>}
            <Button variant="outline" size="icon" title="Làm mới" aria-label="Làm mới" disabled={!assignmentId || busy} onClick={() => { void loadSubmissions(); void loadAssignments(); void loadWordProgress() }}>
              <RefreshCw size={15} className={busy ? 'cm-spin' : ''} />
            </Button>
          </div>
        </div>

        <ScrollArea direction="horizontal" className="sm-table-wrap">
          <table className="sm-table sm-student-table as-table">
            <thead>
              <tr>
                <th>Học viên</th>
                <th>Nộp lúc</th>
                <th className="sm-col-status">Trạng thái</th>
                <th>Điểm</th>
                <th>Nhận xét</th>
                <th className="sm-col-actions">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? Array.from({ length: 4 }, (_, index) => (
                <tr key={index} className="cm-skeleton-row">{Array.from({ length: 6 }, (_, cell) => <td key={cell}><span className="cm-sk cm-sk-text" /></td>)}</tr>
              )) : !assignmentId ? (
                <tr><td colSpan={6}><div className="sm-empty"><ClipboardList size={32} /><strong>{courseId && !loadingAssignments && assignments.length === 0 ? 'Khóa học chưa có bài tập' : 'Chưa chọn bài tập'}</strong><span>Chọn khóa học và bài tập để xem bài nộp của học viên.</span></div></td></tr>
              ) : submissions.length === 0 ? (
                <tr><td colSpan={6}><div className="sm-empty"><FileCheck size={32} /><strong>{status ? `Không có bài nộp "${submissionStatusLabels[status]}"` : 'Chưa có học viên nộp bài'}</strong><span>Bài nộp sẽ xuất hiện khi học viên hoàn thành bài tập trên ứng dụng.</span></div></td></tr>
              ) : submissions.map(submission => {
                const name = submission.studentInfo?.fullName || `Học viên #${submission.studentId}`
                const graded = submission.status === 'GRADED'
                return (
                  <tr key={submission.id} className="sm-row">
                    <td>
                      <button type="button" className="sm-student-cell" title={graded ? 'Chấm lại' : 'Chấm điểm'} onClick={() => setGrading(submission.id)}>
                        <span className="sm-avatar" aria-hidden="true">{initials(name)}</span>
                        <span className="sm-student-meta">
                          <strong>{name}</strong>
                          <span>{submission.studentInfo?.email || '—'}</span>
                        </span>
                      </button>
                    </td>
                    <td className="sm-student-date">{formatDateTime(submission.submittedAt)}</td>
                    <td><SubmissionStatusBadge status={submission.status} /></td>
                    <td className="as-score-cell">{graded ? formatScore(submission.score) : <span className="cm-muted">—</span>}</td>
                    <td>
                      <div className="as-comment-cell">
                        {submission.teacherCommentText ? <span title={submission.teacherCommentText}>{submission.teacherCommentText}</span> : !submission.teacherAudioCommentUrl && <span className="as-muted">Chưa có nhận xét</span>}
                        {submission.teacherAudioCommentUrl && <span className="as-audio-tag">Có nhận xét audio</span>}
                      </div>
                    </td>
                    <td>
                      <div className="sm-actions-wrap">
                        <Button variant={graded ? 'outline' : 'primary'} size="sm" icon={<PenLine size={14} />} onClick={() => setGrading(submission.id)}>
                          {graded ? 'Chấm lại' : 'Chấm điểm'}
                        </Button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </ScrollArea>

        {assignmentId !== '' && totalElements > 0 && <Pagination page={page} totalPages={totalPages} totalElements={totalElements} itemName="bài nộp" loading={loading} size={size} onPageChange={setPage} onSizeChange={newSize => { setSize(newSize); setPage(0) }} />}
      </section>

      {wordProgress && (
        <section className="sm-card sm-list-card as-pending-card">
          <div className="as-pending-head">
            <h3>Chưa nộp <span className={`as-missing-count${notSubmitted.length === 0 ? ' as-missing-count--none' : ''}`}>{notSubmitted.length}</span></h3>
          </div>
          <ScrollArea direction="horizontal" className="sm-table-wrap">
            <table className="sm-table sm-student-table as-table">
              <thead>
                <tr>
                  <th>Học viên</th>
                  <th>Số từ đã xong</th>
                  <th>Cần chơi lại</th>
                  <th>Chơi gần nhất</th>
                </tr>
              </thead>
              <tbody>
                {notSubmitted.length === 0 ? (
                  <tr><td colSpan={4}><div className="sm-empty"><CheckCircle2 size={32} /><strong>Tất cả học viên đã nộp bài</strong><span>Không còn học viên nào đang làm dở bài tập này.</span></div></td></tr>
                ) : notSubmitted.map(student => {
                  const percent = wordProgress.total > 0 ? Math.round(student.done / wordProgress.total * 100) : 0
                  return (
                    <tr key={student.studentId} className="sm-row">
                      <td>
                        <div className="sm-student-cell as-student-static">
                          <span className="sm-avatar" aria-hidden="true">{initials(student.fullName)}</span>
                          <span className="sm-student-meta"><strong>{student.fullName}</strong></span>
                        </div>
                      </td>
                      <td>
                        <div className="sm-progress" title={`${student.done}/${wordProgress.total} từ`}>
                          <div className="sm-progress-track"><i style={{ width: `${percent}%` }} /></div>
                          <span>{student.done}/{wordProgress.total}</span>
                        </div>
                      </td>
                      <td>
                        {student.replayNeeded > 0
                          ? <span className="as-replay-tag" title="Từ đã chơi trước khi giao bài, phải chơi lại mới được tính">{student.replayNeeded} từ</span>
                          : <span className="cm-muted">—</span>}
                      </td>
                      <td className="sm-student-date">{student.lastPlayedAt ? formatDateTime(student.lastPlayedAt) : <span className="cm-muted">Chưa chơi</span>}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </ScrollArea>
        </section>
      )}

      {grading !== null && assignment && courseId !== '' && (
        <GradeSubmissionModal courseId={courseId} assignment={assignment} submissionId={grading} onClose={() => setGrading(null)} onGraded={onGraded} />
      )}
    </div>
  )
}
