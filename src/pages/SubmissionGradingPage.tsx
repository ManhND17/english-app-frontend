import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { BellRing, CalendarClock, CalendarPlus, CheckCircle2, ClipboardList, FileCheck, Hourglass, Inbox, ListFilter, PenLine, RefreshCw, UserX } from 'lucide-react'
import Button from '../components/common/Button'
import CourseSelect from '../components/common/CourseSelect'
import SelectMenu, { type SelectMenuOption } from '../components/common/SelectMenu'
import DeadlineBadge from '../components/assignments/DeadlineBadge'
import KpiCard from '../components/common/KpiCard'
import MessageComponent from '../components/MessageComponent'
import Pagination from '../components/common/Pagination'
import GradeSubmissionModal from '../components/assignments/GradeSubmissionModal'
import GrantExtensionModal from '../components/assignments/GrantExtensionModal'
import PendingExtensionsModal from '../components/assignments/PendingExtensionsModal'
import { AssignmentReminderModal } from './AnnouncementManagementPage'
import SubmissionStatusBadge from '../components/assignments/SubmissionStatusBadge'
import { announcementService, reminderResultText } from '../services/notificationService'
import { assignmentService } from '../services/assignmentService'
import { courseService } from '../services/courseService'
import type { Assignment, AssignmentSubmission, AssignmentSubmissionStatus, Course, PendingStudent, VocabularyAssignmentProgress } from '../types'
import { formatScore, moduleTypeLabels, submissionStatusLabels } from '../utils/assignment'
import { formatDateTime } from '../utils/format'
import { toast } from '../lib/toast'
import ScrollArea from '../components/common/ScrollArea'
import { usePagination } from '../hooks/usePagination'

/** Students shown in "Chưa nộp" before "Xem thêm". */
const PENDING_PREVIEW = 10

const initials = (name: string) => { const parts = name.trim().split(/\s+/); return (parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : name.slice(0, 2)).toUpperCase() }

/** `fixedCourseId`: inside a course page, the course is fixed, the picker hidden and the URL stays in that page. */
export default function SubmissionGradingPage({ fixedCourseId }: { fixedCourseId?: number } = {}) {
  const location = useLocation()
  const navigate = useNavigate()
  const query = useMemo(() => new URLSearchParams(location.search), [location.search])
  const [courses, setCourses] = useState<Course[]>([])
  const [courseId, setCourseId] = useState<number | ''>(() => fixedCourseId ?? (Number(query.get('courseId')) || ''))
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [assignmentId, setAssignmentId] = useState<number | ''>(() => Number(query.get('assignmentId')) || '')
  const [status, setStatus] = useState<AssignmentSubmissionStatus | ''>('')
  const [submissions, setSubmissions] = useState<AssignmentSubmission[]>([])
  const { page, size, setPage, setSize } = usePagination({ defaultSize: 10 })
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState(0)
  const [loadingAssignments, setLoadingAssignments] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  // A notification about a new submission links here with ?submissionId=…: open it straight away.
  const [grading, setGrading] = useState<number | null>(() => Number(query.get('submissionId')) || null)
  const [wordProgress, setWordProgress] = useState<VocabularyAssignmentProgress | null>(null)
  const [pendingStudents, setPendingStudents] = useState<PendingStudent[] | null>(null)
  const [remindingId, setRemindingId] = useState<number | null>(null)
  const [showAllPending, setShowAllPending] = useState(false)
  const [reminderOpen, setReminderOpen] = useState(false)
  const [pendingExtensionCount, setPendingExtensionCount] = useState(0)
  const [extensionModalOpen, setExtensionModalOpen] = useState(false)
  const [grantExtensionStudent, setGrantExtensionStudent] = useState<PendingStudent | null>(null)

  const loadPendingExtensions = useCallback(async () => {
    if (!courseId) { setPendingExtensionCount(0); return }
    try {
      const result = await assignmentService.listExtensions(courseId, {
        assignmentId: assignmentId || undefined,
        status: 'REQUESTED',
        size: 1,
      })
      setPendingExtensionCount(result.totalElements ?? (result.content ? result.content.length : 0))
    } catch {
      // Non-blocking
    }
  }, [courseId, assignmentId])

  useEffect(() => { void loadPendingExtensions() }, [loadPendingExtensions])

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

  // Following such a link while already on this page: switch to its course and assignment, then open it.
  useEffect(() => {
    const submissionId = Number(query.get('submissionId'))
    if (!submissionId) return
    const linkedCourse = Number(query.get('courseId'))
    const linkedAssignment = Number(query.get('assignmentId'))
    if (linkedCourse && !fixedCourseId) setCourseId(linkedCourse)
    if (linkedAssignment) setAssignmentId(linkedAssignment)
    setGrading(submissionId)
  }, [query])

  useEffect(() => {
    if (!courseId) return
    navigate(`/courses/${courseId}/grading${assignmentId ? `?assignmentId=${assignmentId}` : ''}`, { replace: true })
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

  const loadPendingStudents = useCallback(async () => {
    if (!assignmentId) { setPendingStudents(null); return }
    try {
      setPendingStudents(await announcementService.pendingStudents(assignmentId))
    } catch {
      setPendingStudents(null)
    }
  }, [assignmentId])

  useEffect(() => { void loadPendingStudents() }, [loadPendingStudents])

  // Every type of assignment lists who has not submitted; a word-list one adds each student's progress.
  const notSubmitted = pendingStudents ?? []
  const visiblePending = showAllPending ? notSubmitted : notSubmitted.slice(0, PENDING_PREVIEW)
  useEffect(() => { setShowAllPending(false) }, [assignmentId])
  const progressOf = (studentId: number) => wordProgress?.students.find(student => student.studentId === studentId)

  async function remindOne(student: PendingStudent) {
    if (!assignmentId) return
    setRemindingId(student.studentId)
    try {
      const result = await announcementService.remind({ assignmentId, studentIds: [student.studentId] })
      if (result.remindedCount > 0) toast.success(`Đã nhắc ${student.fullName} nộp bài.`)
      else toast.warning(`${student.fullName} vừa được nhắc trong giờ này.`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không gửi được lời nhắc.')
    } finally {
      setRemindingId(null)
    }
  }

  const onGraded = (graded: AssignmentSubmission) => {
    const name = graded.studentInfo?.fullName || `học viên #${graded.studentId}`
    setGrading(null)
    setNotice(`Đã lưu điểm ${formatScore(graded.score)} cho ${name}. Học viên sẽ nhận được thông báo.`)
    void loadSubmissions()
    void loadAssignments()
    void loadWordProgress()
  }

  const stats = assignment?.submissionStats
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

      {/* ── Toolbar on top: Course, assignment and status filters above KPI figures ── */}
      <section className="sm-card gp-toolbar">
        <div className="sm-list-toolbar">
          <div className="sm-toolbar-filters as-grading-filters">
            {!fixedCourseId && <CourseSelect courses={courses} value={courseId} onChange={value => { setPage(0); setAssignmentId(''); setCourseId(value) }} />}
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
            {courseId !== '' && (
              <Button
                variant={pendingExtensionCount > 0 ? 'secondary' : 'outline'}
                size="sm"
                icon={<CalendarClock size={15} />}
                title="Quản lý yêu cầu xin gia hạn"
                onClick={() => setExtensionModalOpen(true)}
              >
                Gia hạn{pendingExtensionCount > 0 ? ` (${pendingExtensionCount})` : ''}
              </Button>
            )}
            <Button variant="outline" size="icon" title="Làm mới" aria-label="Làm mới" disabled={!assignmentId || busy} onClick={() => { void loadSubmissions(); void loadAssignments(); void loadWordProgress(); void loadPendingStudents(); void loadPendingExtensions() }}>
              <RefreshCw size={15} className={busy ? 'cm-spin' : ''} />
            </Button>
          </div>
        </div>
      </section>

      <div className="sm-kpi-grid">
        <KpiCard icon={<Inbox size={18} />} progress={stats && stats.activeStudents > 0 ? stats.submittedCount / stats.activeStudents * 100 : undefined} label="Đã nộp" value={stats ? `${stats.submittedCount}/${stats.activeStudents}` : '—'} sub="Trên số học viên đang học" />
        <KpiCard icon={<Hourglass size={18} />} label="Chờ chấm" value={stats ? String(pending) : '—'} sub={stats && stats.lateCount > 0 ? `Trong đó ${stats.lateCount} bài nộp trễ` : 'Bài nộp chưa có điểm'} />
        <KpiCard icon={<CheckCircle2 size={18} />} progress={stats && stats.submittedCount > 0 ? stats.gradedCount / stats.submittedCount * 100 : undefined} label="Đã chấm" value={stats ? String(stats.gradedCount) : '—'} sub="Đã gửi điểm" />
        <KpiCard icon={<UserX size={18} />} label="Chưa nộp" value={stats ? String(stats.notSubmittedCount) : '—'} sub="Học viên" />
      </div>

      <div className="gp-main">
        <section className="sm-card sm-list-card gp-submissions">
          <div className="gp-card-head">
            <h3>Bài nộp{assignment && <small> · {assignment.title}</small>}</h3>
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
                    <td>
                      <SubmissionStatusBadge status={submission.status} />
                      {submission.late && <span className="as-badge as-badge--late">Trễ</span>}
                    </td>
                    <td className="as-score-cell">
                      {graded ? (
                        <div>
                          <strong>{formatScore(submission.score)}</strong>
                          {submission.scoreOverriddenByName && (
                            <small className="as-muted" title={`Điểm hệ thống: ${formatScore(submission.autoScore)} · Cập nhật bởi GV ${submission.scoreOverriddenByName}`}> (GV)</small>
                          )}
                        </div>
                      ) : <span className="cm-muted">—</span>}
                    </td>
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

        {assignmentId !== '' && totalElements > 0 && <Pagination page={page} totalPages={totalPages} totalElements={totalElements} itemName="bài nộp" loading={loading} size={size} onPageChange={setPage} onSizeChange={setSize} />}
        </section>

        {/* ── Table of students who have not submitted yet ── */}
        <section className="sm-card sm-list-card gp-pending-section">
          <div className="gp-card-head">
            <h3>Học viên chưa nộp {pendingStudents && <span className={`as-missing-count${notSubmitted.length === 0 ? ' as-missing-count--none' : ''}`}>{notSubmitted.length}</span>}</h3>
            {notSubmitted.length > 0 && (
              <Button variant="outline" size="sm" icon={<BellRing size={14} />} onClick={() => setReminderOpen(true)}>Nhắc tất cả</Button>
            )}
          </div>
          {!pendingStudents ? (
            <div className="sm-empty"><p className="cm-muted">Chọn bài tập để xem học viên chưa nộp.</p></div>
          ) : notSubmitted.length === 0 ? (
            <div className="sm-empty"><CheckCircle2 size={28} /><strong>Tất cả học viên đã nộp bài</strong></div>
          ) : (
            <>
              <ScrollArea direction="horizontal" className="sm-table-wrap">
                <table className="sm-table sm-student-table as-table">
                  <thead>
                    <tr>
                      <th>Học viên</th>
                      <th>{wordProgress ? 'Tiến độ từ vựng' : 'Trạng thái'}</th>
                      <th>{wordProgress ? 'Lần học gần nhất' : 'Hạn nộp'}</th>
                      <th className="sm-col-actions">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visiblePending.map(student => {
                      const progress = progressOf(student.studentId)
                      const percent = wordProgress && progress && wordProgress.total > 0 ? Math.round(progress.done / wordProgress.total * 100) : 0
                      return (
                        <tr key={student.studentId} className="sm-row">
                          <td>
                            <div className="sm-student-cell">
                              <span className="sm-avatar" aria-hidden="true">{initials(student.fullName)}</span>
                              <span className="sm-student-meta">
                                <strong>{student.fullName}</strong>
                                <span>{student.email}</span>
                              </span>
                            </div>
                          </td>
                          <td>
                            {wordProgress ? (
                              <div className="as-progress">
                                <div className="as-progress-head">
                                  <strong>{progress?.done ?? 0}/{wordProgress.total} từ</strong>
                                  <span>{percent}%</span>
                                </div>
                                <div className="as-progress-track"><i style={{ width: `${percent}%` }} /></div>
                              </div>
                            ) : (
                              <span className="as-badge sd-badge--todo">Chưa nộp</span>
                            )}
                          </td>
                          <td>
                            {wordProgress ? (
                              <span>
                                {progress?.lastPlayedAt ? `Chơi lúc ${formatDateTime(progress.lastPlayedAt)}` : 'Chưa chơi'}
                                {progress && progress.replayNeeded > 0 && (
                                  <span className="as-replay-tag" title="Từ đã chơi trước khi giao bài, phải chơi lại mới được tính"> · {progress.replayNeeded} từ cần chơi lại</span>
                                )}
                              </span>
                            ) : (
                              assignment?.deadlineAt ? <DeadlineBadge deadlineAt={assignment.deadlineAt} /> : <span className="cm-muted">Không giới hạn</span>
                            )}
                          </td>
                          <td className="sm-col-actions">
                            <div className="sm-actions-wrap">
                              <Button
                                variant="outline"
                                size="sm"
                                className="app-btn--sm"
                                title="Gia hạn nộp bài cho học viên này"
                                aria-label={`Gia hạn cho ${student.fullName}`}
                                onClick={() => setGrantExtensionStudent(student)}
                                icon={<CalendarPlus size={14} />}
                              >
                                Gia hạn
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                className="app-btn--sm as-remind-button"
                                title="Nhắc nộp bài"
                                aria-label={`Nhắc ${student.fullName} nộp bài`}
                                loading={remindingId === student.studentId}
                                disabled={remindingId !== null}
                                onClick={() => void remindOne(student)}
                                icon={<BellRing size={14} />}
                              >
                                Nhắc nộp
                              </Button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </ScrollArea>
              {notSubmitted.length > PENDING_PREVIEW && (
                <div className="gp-pending-more-wrap">
                  <button type="button" className="cm-link-button gp-pending-more" onClick={() => setShowAllPending(current => !current)}>
                    {showAllPending ? 'Thu gọn danh sách' : `Xem thêm ${notSubmitted.length - PENDING_PREVIEW} học viên chưa nộp`}
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </div>

      {reminderOpen && courseId !== '' && assignmentId !== '' && (
        <AssignmentReminderModal courses={courses} initialCourseId={courseId} initialAssignmentId={assignmentId}
          onClose={() => setReminderOpen(false)}
          onSent={result => {
            setReminderOpen(false)
            if (result.remindedCount > 0) toast.success(reminderResultText(result))
            else toast.warning(reminderResultText(result))
          }} />
      )}

      {extensionModalOpen && courseId !== '' && (
        <PendingExtensionsModal
          courseId={courseId}
          assignmentId={assignmentId || undefined}
          onClose={() => setExtensionModalOpen(false)}
          onResolved={() => {
            void loadPendingExtensions()
            void loadSubmissions()
            void loadPendingStudents()
          }}
        />
      )}

      {grantExtensionStudent && courseId !== '' && assignment && (
        <GrantExtensionModal
          courseId={courseId}
          assignmentId={assignment.id}
          assignmentTitle={assignment.title}
          assignmentDeadline={assignment.deadlineAt}
          studentId={grantExtensionStudent.studentId}
          studentName={grantExtensionStudent.fullName}
          onClose={() => setGrantExtensionStudent(null)}
          onSuccess={ext => {
            setGrantExtensionStudent(null)
            toast.success(`Đã gia hạn bài tập cho ${ext.studentName || grantExtensionStudent.fullName} đến ${formatDateTime(ext.requestedDeadline)}.`)
            void loadSubmissions()
            void loadPendingStudents()
          }}
        />
      )}

      {grading !== null && assignment && courseId !== '' && (
        <GradeSubmissionModal courseId={courseId} assignment={assignment} submissionId={grading} onClose={() => setGrading(null)} onGraded={onGraded} />
      )}
    </div>
  )
}
