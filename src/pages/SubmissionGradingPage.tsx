import { useCallback, useEffect, useMemo, useState } from 'react'
import { CheckCircle2, ClipboardList, FileCheck, Hourglass, Inbox, PenLine, RefreshCw, UserX } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import Button from '../components/common/Button'
import CourseSelect from '../components/common/CourseSelect'
import KpiCard from '../components/common/KpiCard'
import MessageComponent from '../components/MessageComponent'
import Pagination from '../components/common/Pagination'
import DeadlineBadge from '../components/assignments/DeadlineBadge'
import GradeSubmissionModal from '../components/assignments/GradeSubmissionModal'
import SubmissionStatusBadge from '../components/assignments/SubmissionStatusBadge'
import { assignmentService } from '../services/assignmentService'
import { courseService } from '../services/courseService'
import type { Assignment, AssignmentSubmission, AssignmentSubmissionStatus, Course } from '../types'
import { formatScore, moduleTypeLabels, submissionStatusLabels } from '../utils/assignment'
import { formatDateTime } from '../utils/format'
import ScrollArea from '../components/common/ScrollArea'

const statusFilters: AssignmentSubmissionStatus[] = ['SUBMITTED', 'LATE', 'GRADED']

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

  const onGraded = (graded: AssignmentSubmission) => {
    const name = graded.studentInfo?.fullName || `học viên #${graded.studentId}`
    setGrading(null)
    setNotice(`Đã lưu điểm ${formatScore(graded.score)} cho ${name}. Học viên sẽ nhận được thông báo.`)
    void loadSubmissions()
    void loadAssignments()
  }

  const busy = loading || loadingAssignments

  return (
    <div className="sm-page">
      <MessageComponent type="error" message={error} onClose={() => setError('')} />
      <MessageComponent type="success" message={notice} onClose={() => setNotice('')} />

      <div className="sm-card">
        <div className="sm-toolbar">
          <div className="sm-toolbar-filters">
            <CourseSelect courses={courses} value={courseId} onChange={value => { setPage(0); setAssignmentId(''); setCourseId(value) }} />
            <div className="sm-filter-group">
              <ClipboardList size={16} className="sm-filter-icon" />
              <select className="cm-select as-assignment-select" value={assignmentId} disabled={!courseId || loadingAssignments} aria-label="Chọn bài tập" onChange={event => { setPage(0); setAssignmentId(event.target.value ? Number(event.target.value) : '') }}>
                <option value="">{loadingAssignments ? 'Đang tải bài tập…' : '-- Chọn bài tập --'}</option>
                {assignments.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
              </select>
            </div>
            <select className="cm-select as-status-select" value={status} disabled={!assignmentId} aria-label="Lọc theo trạng thái" onChange={event => { setPage(0); setStatus(event.target.value as AssignmentSubmissionStatus | '') }}>
              <option value="">Tất cả trạng thái</option>
              {statusFilters.map(option => <option key={option} value={option}>{submissionStatusLabels[option]}</option>)}
            </select>
          </div>
          <Button variant="outline" size="sm" icon={<RefreshCw size={15} />} disabled={!assignmentId || busy} onClick={() => { void loadSubmissions(); void loadAssignments() }}>Làm mới</Button>
        </div>
      </div>

      {assignment && (
        <div className="sm-card as-assignment-summary">
          <div>
            <strong>{assignment.title}</strong>
            <span>{moduleTypeLabels[assignment.moduleType]}</span>
          </div>
          <DeadlineBadge deadlineAt={assignment.deadlineAt} />
        </div>
      )}

      <div className="sm-kpi-grid as-kpi-grid">
        <KpiCard icon={<Inbox size={18} />} progress={stats && stats.activeStudents > 0 ? stats.submittedCount / stats.activeStudents * 100 : undefined} label="Đã nộp" value={stats ? `${stats.submittedCount}/${stats.activeStudents}` : '—'} sub="Học viên đang học trong khóa" />
        <KpiCard icon={<Hourglass size={18} />} label="Chờ chấm" value={stats ? String(stats.submittedCount - stats.gradedCount) : '—'} sub={stats && stats.lateCount > 0 ? `Trong đó ${stats.lateCount} bài nộp trễ` : 'Bài nộp chưa có điểm'} />
        <KpiCard icon={<CheckCircle2 size={18} />} progress={stats && stats.submittedCount > 0 ? stats.gradedCount / stats.submittedCount * 100 : undefined} label="Đã chấm" value={stats ? String(stats.gradedCount) : '—'} sub="Đã gửi điểm cho học viên" />
        <KpiCard icon={<UserX size={18} />} label="Chưa nộp" value={stats ? String(stats.notSubmittedCount) : '—'} sub="Học viên chưa nộp bài" />
      </div>

      <div className="sm-card cc-table-card">
        <ScrollArea direction="horizontal" className="sm-table-wrap">
          <table className="sm-table cc-table as-table">
            <thead>
              <tr>
                <th>Học viên</th>
                <th>Nộp lúc</th>
                <th className="sm-col-status">Trạng thái</th>
                <th>Điểm</th>
                <th>Nhận xét</th>
                <th className="sm-col-actions as-col-actions">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? Array.from({ length: 4 }, (_, index) => (
                <tr key={index} className="cm-skeleton-row">
                  <td><span className="cm-sk cm-sk-teacher" /></td><td><span className="cm-sk cm-sk-date" /></td><td><span className="cm-sk cm-sk-badge" /></td>
                  <td><span className="cm-sk cm-sk-code" /></td><td><span className="cm-sk cm-sk-text" /></td><td><span className="cm-sk cm-sk-actions" /></td>
                </tr>
              )) : !assignmentId ? (
                <tr><td colSpan={6}><div className="sm-empty"><ClipboardList size={32} /><strong>{courseId && !loadingAssignments && assignments.length === 0 ? 'Khóa học chưa có bài tập' : 'Chưa chọn bài tập'}</strong><span>Chọn khóa học và bài tập để xem bài nộp của học viên.</span></div></td></tr>
              ) : submissions.length === 0 ? (
                <tr><td colSpan={6}><div className="sm-empty"><FileCheck size={32} /><strong>{status ? `Không có bài nộp "${submissionStatusLabels[status]}"` : 'Chưa có học viên nộp bài'}</strong><span>Bài nộp sẽ xuất hiện khi học viên hoàn thành bài tập trên ứng dụng.</span></div></td></tr>
              ) : submissions.map(submission => (
                <tr key={submission.id}>
                  <td>
                    <div className="as-student-cell">
                      <strong>{submission.studentInfo?.fullName || `Học viên #${submission.studentId}`}</strong>
                      {submission.studentInfo?.email && <span>{submission.studentInfo.email}</span>}
                    </div>
                  </td>
                  <td className="sm-student-date">{formatDateTime(submission.submittedAt)}</td>
                  <td><SubmissionStatusBadge status={submission.status} /></td>
                  <td className="as-score-cell">{submission.status === 'GRADED' ? formatScore(submission.score) : '—'}</td>
                  <td>
                    <div className="as-comment-cell">
                      {submission.teacherCommentText ? <span>{submission.teacherCommentText}</span> : !submission.teacherAudioCommentUrl && <span className="as-muted">Chưa có nhận xét</span>}
                      {submission.teacherAudioCommentUrl && <span className="as-audio-tag">Có nhận xét audio</span>}
                    </div>
                  </td>
                  <td>
                    <div className="sm-actions-wrap">
                      <Button variant={submission.status === 'GRADED' ? 'outline' : 'primary'} size="sm" icon={<PenLine size={14} />} onClick={() => setGrading(submission.id)}>
                        {submission.status === 'GRADED' ? 'Chấm lại' : 'Chấm điểm'}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollArea>
      </div>

      {assignmentId !== '' && <Pagination page={page} totalPages={totalPages} totalElements={totalElements} itemName="bài nộp" loading={loading} size={size} onPageChange={setPage} onSizeChange={newSize => { setSize(newSize); setPage(0) }} />}

      {grading !== null && assignment && courseId !== '' && (
        <GradeSubmissionModal courseId={courseId} assignment={assignment} submissionId={grading} onClose={() => setGrading(null)} onGraded={onGraded} />
      )}
    </div>
  )
}
