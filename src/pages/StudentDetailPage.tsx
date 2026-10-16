import { useCallback, useEffect, useState } from 'react'
import { CalendarDays, ClipboardCheck, ClipboardList, Clock, Flame, GraduationCap, Hash, Mail, PenLine, Pencil, Phone, Star, UserMinus, Zap } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import Button from '../components/common/Button'
import ConfirmDeleteModal from '../components/common/ConfirmDeleteModal'
import KpiCard from '../components/common/KpiCard'
import MessageComponent from '../components/MessageComponent'
import ScrollArea from '../components/common/ScrollArea'
import DeadlineBadge from '../components/assignments/DeadlineBadge'
import SubmissionStatusBadge from '../components/assignments/SubmissionStatusBadge'
import EditStudentStatusModal from '../components/students/EditStudentStatusModal'
import StudentStatusBadge from '../components/students/StudentStatusBadge'
import { RoadmapCard, SkillsCard, StudyTimeCard, TodayCard } from '../components/students/StudentProgressCards'
import { assignmentProgress, formatAverageScore, isStudentActive, studentInitials, studentName } from '../components/students/studentDisplay'
import { courseService } from '../services/courseService'
import type { Assignment, Course, CourseStudentDetail, CourseStudentStatus, ProgressRange, TeacherStudentProgress } from '../types'
import { formatScore, getDeadlineState, moduleTypeLabels } from '../utils/assignment'
import { formatDate, formatDateTime, formatNumber } from '../utils/format'

export interface StudentDetailPageProps {
  courseId: number
  studentId: number
  role: 'ADMIN' | 'TEACHER'
}

/** One student of a course on a full page: profile, enrollment, assignments of the course and learning progress. */
export default function StudentDetailPage({ courseId, studentId, role }: StudentDetailPageProps) {
  const navigate = useNavigate()
  const [student, setStudent] = useState<CourseStudentDetail | null>(null)
  const [course, setCourse] = useState<Course | null>(null)
  const [assignments, setAssignments] = useState<Assignment[] | null>(null)
  const [progress, setProgress] = useState<TeacherStudentProgress | null>(null)
  const [range, setRange] = useState<ProgressRange>('30d')
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [progressError, setProgressError] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [editing, setEditing] = useState(false)
  const [removing, setRemoving] = useState(false)
  const [isRemoving, setIsRemoving] = useState(false)


  const loadStudent = useCallback(async () => {
    setLoadError('')
    try {
      const [detail, list] = await Promise.all([
        courseService.getStudent(courseId, studentId),
        courseService.getStudentAssignments(courseId, studentId),
      ])
      setStudent(detail)
      setAssignments(list.content || [])
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Không thể tải thông tin học viên.')
    } finally {
      setLoading(false)
    }
  }, [courseId, studentId])

  useEffect(() => { void loadStudent() }, [loadStudent])

  useEffect(() => {
    let cancelled = false
    courseService.getById(courseId)
      .then(result => { if (!cancelled) setCourse(result) })
      .catch(() => { /* the course name is optional on this page */ })
    return () => { cancelled = true }
  }, [courseId])

  useEffect(() => {
    let cancelled = false
    setProgressError('')
    courseService.getStudentProgress(studentId, range)
      .then(result => { if (!cancelled) setProgress(result) })
      .catch(err => { if (!cancelled) setProgressError(err instanceof Error ? err.message : 'Không tải được số liệu học tập.') })
    return () => { cancelled = true }
  }, [studentId, range])

  if (loading && !student) return <div className="cf-page cf-page--wide"><div className="cc-loading">Đang tải hồ sơ học viên…</div></div>
  if (!student) return <div className="cf-page cf-page--wide"><MessageComponent inline type="error" message={loadError || 'Không tìm thấy học viên trong khóa học.'} /></div>

  const active = isStudentActive(student)
  const done = assignmentProgress(student)
  const stats = student.studentProgress
  const info = student.studentInfo
  const courseName = course?.name || `Khóa #${courseId}`
  const graded = (assignments ?? []).filter(item => item.mySubmission?.status === 'GRADED').length
  const waiting = (assignments ?? []).filter(item => item.mySubmission && item.mySubmission.status !== 'GRADED').length
  const missing = (assignments ?? []).filter(item => !item.mySubmission && getDeadlineState(item.deadlineAt) === 'overdue').length

  const confirmRemove = async () => {
    setIsRemoving(true)
    try {
      await courseService.removeStudent(courseId, studentId)
      navigate(`/students?courseId=${courseId}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể loại học viên khỏi khóa học.')
      setRemoving(false)
    } finally {
      setIsRemoving(false)
    }
  }

  const onStatusSaved = (status: CourseStudentStatus) => {
    setStudent(current => current ? { ...current, status } : current)
    setEditing(false)
    setNotice(`Đã chuyển ${studentName(student)} sang trạng thái "${status === 'ACTIVE' ? 'Đang học' : 'Tạm ngưng'}".`)
  }

  return (
    <div className="cf-page cf-page--wide sd-page">
      <MessageComponent type="error" message={error} onClose={() => setError('')} />
      <MessageComponent type="success" message={notice} onClose={() => setNotice('')} />

      <section className="cm-hero sd-hero">
        {info?.avatarUrl
          ? <img className="sd-avatar-img" src={info.avatarUrl} alt="" />
          : <span className="sm-avatar sd-avatar" aria-hidden="true">{studentInitials(student)}</span>}
        <div className="cm-hero-info">
          <h1>{studentName(student)}</h1>
          <span className="cm-drawer-tags">
            <span className="cm-hero-code">HV-{studentId}</span>
            <StudentStatusBadge active={active} />
            {progress?.profile?.cefr && <span className="cm-level">CEFR {progress.profile.cefr}</span>}
          </span>
          <ul className="sd-contact">
            <li><Mail size={14} /> {info?.email || '—'}</li>
            <li><Phone size={14} /> {info?.phone || 'Chưa có số điện thoại'}</li>
            <li><GraduationCap size={14} /> {courseName}</li>
          </ul>
        </div>
        <div className="sd-hero-actions">
          <Button variant="outline" icon={<Pencil size={15} />} onClick={() => setEditing(true)}>Sửa trạng thái</Button>
          <Button variant="ghost" className="cc-danger-button" icon={<UserMinus size={16} />} onClick={() => setRemoving(true)}>Loại khỏi khóa</Button>
        </div>
      </section>

      <div className="sm-kpi-grid sd-kpi-grid">
        <KpiCard icon={<ClipboardCheck size={18} />} label="Bài tập đã nộp" value={`${done.done}/${done.total}`} progress={done.total > 0 ? done.percent : undefined} sub={done.total > 0 ? `${done.percent}% bài tập của khóa` : 'Khóa chưa có bài tập'} />
        <KpiCard icon={<Star size={18} />} label="Điểm trung bình" value={formatAverageScore(student)} sub={graded > 0 ? `Từ ${graded} bài đã chấm` : 'Chưa có bài được chấm'} />
        <KpiCard icon={<Zap size={18} />} label="Tổng XP" value={formatNumber(stats?.totalXp ?? 0)} sub="Từ mọi hoạt động học" />
        <KpiCard icon={<Flame size={18} />} label="Chuỗi học" value={`${stats?.currentStreak ?? 0} ngày`} sub={`Kỷ lục ${stats?.longestStreak ?? 0} ngày`} />
        <KpiCard icon={<Clock size={18} />} label="Thời gian học" value={`${formatNumber(stats?.totalStudyMinutes ?? 0)} phút`} sub={stats?.lastActivityDate ? `Học gần nhất ${formatDate(stats.lastActivityDate)}` : 'Chưa có hoạt động'} />
      </div>

      <div className="cm-page-grid sd-grid">
        <div className="cm-page-main">
          <section className="cc-form-card sd-card sd-card--flush">
            <div className="sd-card-head sd-card-head--padded">
              <h2 className="cm-section-title"><ClipboardList size={17} /> Bài tập trong khóa</h2>
              <span className="sd-head-meta">
                {graded} đã chấm · {waiting} chờ chấm{missing > 0 && <> · <span className="sd-missing">{missing} quá hạn chưa nộp</span></>}
              </span>
            </div>
            <ScrollArea direction="horizontal" className="sm-table-wrap">
              <table className="sm-table sm-student-table as-table sd-assignment-table">
                <thead>
                  <tr>
                    <th>Bài tập</th>
                    <th>Hạn nộp</th>
                    <th className="sm-col-status">Trạng thái</th>
                    <th>Nộp lúc</th>
                    <th>Điểm</th>
                    {role === 'TEACHER' && <th className="sm-col-actions">Thao tác</th>}
                  </tr>
                </thead>
                <tbody>
                  {assignments === null ? (
                    <tr><td colSpan={6}><span className="cm-muted">Đang tải bài tập…</span></td></tr>
                  ) : assignments.length === 0 ? (
                    <tr><td colSpan={6}><div className="sm-empty"><ClipboardList size={28} /><strong>Khóa học chưa có bài tập</strong></div></td></tr>
                  ) : assignments.map(item => {
                    const submission = item.mySubmission
                    const overdue = !submission && getDeadlineState(item.deadlineAt) === 'overdue'
                    return (
                      <tr key={item.id} className="sm-row">
                        <td>
                          <div className="sd-assignment-cell">
                            <strong title={item.title}>{item.title}</strong>
                            <span>{moduleTypeLabels[item.moduleType]}{item.wordCount ? ` · ${item.wordCount} từ` : ''}</span>
                          </div>
                        </td>
                        <td><DeadlineBadge deadlineAt={item.deadlineAt} /></td>
                        <td>
                          {submission ? <SubmissionStatusBadge status={submission.status} />
                            : <span className={`as-badge ${overdue ? 'sd-badge--overdue' : 'sd-badge--todo'}`}>{overdue ? 'Quá hạn' : 'Chưa nộp'}</span>}
                        </td>
                        <td className="sm-student-date">{submission?.submittedAt ? formatDateTime(submission.submittedAt) : '—'}</td>
                        <td className="as-score-cell">{submission?.status === 'GRADED' ? formatScore(submission.score) : <span className="cm-muted">—</span>}</td>
                        {role === 'TEACHER' && (
                          <td>
                            <div className="sm-actions-wrap">
                              {submission && (
                                <Button variant={submission.status === 'GRADED' ? 'outline' : 'primary'} size="sm" icon={<PenLine size={14} />}
                                  onClick={() => navigate(`/submissions?courseId=${courseId}&assignmentId=${item.id}`)}>
                                  {submission.status === 'GRADED' ? 'Xem' : 'Chấm'}
                                </Button>
                              )}
                            </div>
                          </td>
                        )}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </ScrollArea>
          </section>

          {progress ? <StudyTimeCard data={progress} range={range} onRangeChange={setRange} />
            : <section className="cc-form-card sd-card"><p className="sm-muted">{progressError || 'Đang tải số liệu học tập…'}</p></section>}
        </div>

        <aside className="cm-page-side">
          <section className="cc-form-card sd-card">
            <h2 className="cm-section-title"><Hash size={17} /> Thông tin ghi danh</h2>
            <dl className="sm-info-list">
              <div><dt><GraduationCap size={15} /> Khóa học</dt><dd title={courseName}>{courseName}</dd></div>
              <div><dt><CalendarDays size={15} /> Ngày tham gia lớp</dt><dd>{formatDate(student.joinedAt)}</dd></div>
              <div><dt><CalendarDays size={15} /> Tạo tài khoản</dt><dd>{formatDate(info?.createdAt)}</dd></div>
              <div><dt><Clock size={15} /> Học gần nhất</dt><dd>{formatDate(stats?.lastActivityDate)}</dd></div>
              <div><dt><Flame size={15} /> Lượt đóng băng chuỗi</dt><dd>{stats?.streakFreezeCount ?? 0}</dd></div>
            </dl>
          </section>
          {progress && <TodayCard data={progress} />}
          {progress && <SkillsCard data={progress} />}
          {progress && <RoadmapCard data={progress} />}
        </aside>
      </div>

      {editing && (
        <EditStudentStatusModal student={student} courseId={courseId} onClose={() => setEditing(false)} onSaved={onStatusSaved} />
      )}
      <ConfirmDeleteModal
        isOpen={removing}
        title="Loại học viên khỏi khóa"
        itemName={`${studentName(student)} khỏi khóa "${courseName}"`}
        isDeleting={isRemoving}
        onConfirm={() => void confirmRemove()}
        onCancel={() => { if (!isRemoving) setRemoving(false) }}
      />
    </div>
  )
}
