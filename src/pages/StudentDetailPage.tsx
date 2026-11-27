import { useCallback, useEffect, useState } from 'react'
import { BookOpen, BookOpenText, CalendarDays, ClipboardCheck, ClipboardList, Clock, Flame, GraduationCap, LayoutDashboard, Mail, Map as MapIcon, MessageSquare, Mic, PenLine, Pencil, Phone, UserMinus, Volume2 } from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import Button from '../components/common/Button'
import ConfirmDeleteModal from '../components/common/ConfirmDeleteModal'
import MessageComponent from '../components/MessageComponent'
import ScrollArea from '../components/common/ScrollArea'
import DeadlineBadge from '../components/assignments/DeadlineBadge'
import SubmissionStatusBadge from '../components/assignments/SubmissionStatusBadge'
import EditStudentStatusModal from '../components/students/EditStudentStatusModal'
import StudentStatusBadge from '../components/students/StudentStatusBadge'
import FinalAssessmentCard from '../components/students/FinalAssessmentCard'
import RoadmapHistoryCard from '../components/students/RoadmapHistoryCard'
import StudentTestsTab from '../components/students/StudentTestsTab'
import StudentActivityCard from '../components/students/StudentActivityCard'
import StudentPronunciationTab from '../components/students/StudentPronunciationTab'
import StudentSkillPracticeTab from '../components/students/StudentSkillPracticeTab'
import StudentSpeakingTab from '../components/students/StudentSpeakingTab'
import StudentVocabularyTab from '../components/students/StudentVocabularyTab'
import { LevelCard, RoadmapCard, StudyTimeCard } from '../components/students/StudentProgressCards'
import { assignmentProgress, formatAverageScore, isStudentActive } from '../components/students/studentDisplay'
import { courseService } from '../services/courseService'
import type { Assignment, Course, CourseStudentDetail, CourseStudentStatus, ProgressRange, TeacherStudentProgress } from '../types'
import { formatScore, getDeadlineState, moduleTypeLabels } from '../utils/assignment'
import { formatDate, formatDateTime, formatNumber } from '../utils/format'

type Tab = 'overview' | 'vocabulary' | 'pronunciation' | 'speaking' | 'skills' | 'assignments' | 'roadmap' | 'tests'

const TABS: { key: Tab; label: string; icon: JSX.Element }[] = [
  { key: 'overview', label: 'Tổng quan', icon: <LayoutDashboard size={15} /> },
  { key: 'vocabulary', label: 'Từ vựng', icon: <BookOpen size={15} /> },
  { key: 'pronunciation', label: 'Phát âm', icon: <Volume2 size={15} /> },
  { key: 'speaking', label: 'Luyện nói', icon: <Mic size={15} /> },
  { key: 'skills', label: 'Bài luyện kỹ năng', icon: <BookOpenText size={15} /> },
  { key: 'assignments', label: 'Bài tập', icon: <ClipboardList size={15} /> },
  { key: 'roadmap', label: 'Trình độ & lộ trình', icon: <MapIcon size={15} /> },
  { key: 'tests', label: 'Bài kiểm tra', icon: <ClipboardCheck size={15} /> },
]

export interface StudentDetailPageProps {
  /** Without a course (admin, from user management) the page shows only learning data, not the course parts. */
  courseId?: number
  studentId: number
  role: 'ADMIN' | 'TEACHER'
}

/**
 * One student on a full page: profile and learning progress, plus the enrollment and the course's assignments when
 * opened from a course.
 */
export default function StudentDetailPage({ courseId, studentId, role }: StudentDetailPageProps) {
  const inCourse = courseId !== undefined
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
  // The open tab lives in the URL (?tab=), so a reload or a shared link keeps it.
  const [searchParams, setSearchParams] = useSearchParams()
  const tabs = inCourse ? TABS : TABS.filter(item => item.key !== 'assignments')
  const tab: Tab = tabs.some(item => item.key === searchParams.get('tab')) ? searchParams.get('tab') as Tab : 'overview'
  const selectTab = (next: Tab) => setSearchParams(params => {
    const updated = new URLSearchParams(params)
    if (next === 'overview') updated.delete('tab')
    else updated.set('tab', next)
    return updated
  }, { replace: true })


  const loadStudent = useCallback(async () => {
    if (courseId === undefined) {
      setLoading(false)
      return
    }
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
    if (courseId === undefined) return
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

  if (inCourse) {
    if (loading && !student) return <div className="cf-page cf-page--wide"><div className="cc-loading">Đang tải hồ sơ học viên…</div></div>
    if (!student) return <div className="cf-page cf-page--wide"><MessageComponent inline type="error" message={loadError || 'Không tìm thấy học viên trong khóa học.'} /></div>
  } else {
    if (!progress && !progressError) return <div className="cf-page cf-page--wide"><div className="cc-loading">Đang tải hồ sơ học viên…</div></div>
    if (!progress) return <div className="cf-page cf-page--wide"><MessageComponent inline type="error" message={progressError} /></div>
  }

  // From a course the enrollment row has the profile and stats; without one the progress API carries them.
  const info = student?.studentInfo ?? progress?.student
  const stats = student?.studentProgress ?? progress?.stats
  const displayName = info?.fullName || `Học viên #${studentId}`
  const nameParts = displayName.trim().split(/\s+/)
  const initials = (nameParts.length > 1 ? nameParts[0][0] + nameParts[nameParts.length - 1][0] : nameParts[0].slice(0, 2)).toUpperCase()
  const active = student ? isStudentActive(student) : true
  const done = student ? assignmentProgress(student) : { done: 0, total: 0, percent: 0 }
  const courseName = course?.name || `Khóa #${courseId}`
  const graded = (assignments ?? []).filter(item => item.mySubmission?.status === 'GRADED').length
  const waiting = (assignments ?? []).filter(item => item.mySubmission && item.mySubmission.status !== 'GRADED').length
  const missing = (assignments ?? []).filter(item => !item.mySubmission && getDeadlineState(item.deadlineAt) === 'overdue').length

  const confirmRemove = async () => {
    if (courseId === undefined) return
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
    setNotice(`Đã chuyển ${displayName} sang trạng thái "${status === 'ACTIVE' ? 'Đang học' : 'Tạm ngưng'}".`)
  }

  return (
    <div className="cf-page cf-page--wide sd-page">
      <MessageComponent type="error" message={error} onClose={() => setError('')} />
      <MessageComponent type="success" message={notice} onClose={() => setNotice('')} />

      <section className="cm-hero sd-hero">
        <div className="sd-hero-top">
          {info?.avatarUrl
            ? <img className="sd-avatar-img" src={info.avatarUrl} alt="" />
            : <span className="sm-avatar sd-avatar" aria-hidden="true">{initials}</span>}
          <div className="cm-hero-info">
            <h1>{displayName}</h1>
            <span className="cm-drawer-tags">
              <span className="cm-hero-code">HV-{studentId}</span>
              {inCourse && <StudentStatusBadge active={active} />}
              {progress?.profile?.cefr && <span className="cm-level">CEFR {progress.profile.cefr}</span>}
            </span>
            <ul className="sd-contact">
              <li><Mail size={14} /> {info?.email || '—'}</li>
              <li><Phone size={14} /> {info?.phone || 'Chưa có số điện thoại'}</li>
            </ul>
          </div>
          {inCourse && (
            <div className="sd-hero-actions">
              <Button variant="outline" icon={<MessageSquare size={15} />} onClick={() => navigate(`/chat?studentId=${studentId}`)}>Nhắn tin</Button>
              <Button variant="outline" icon={<Pencil size={15} />} onClick={() => setEditing(true)}>Sửa trạng thái</Button>
              <Button variant="ghost" className="cc-danger-button" icon={<UserMinus size={16} />} onClick={() => setRemoving(true)}>Loại khỏi khóa</Button>
            </div>
          )}
        </div>
        <div className="sd-hero-details">
          <dl className="sd-hero-meta">
            {student && (
              <>
                <div className="sd-hero-meta-course"><dt><GraduationCap size={14} /> Khóa học</dt><dd title={courseName}>{courseName}</dd></div>
                <div><dt><CalendarDays size={14} /> Ngày tham gia khóa học</dt><dd>{formatDate(student.joinedAt)}</dd></div>
              </>
            )}
            <div><dt><CalendarDays size={14} /> Tạo tài khoản</dt><dd>{formatDate(info?.createdAt)}</dd></div>
            <div><dt><Clock size={14} /> Học gần nhất</dt><dd>{formatDate(stats?.lastActivityDate)}</dd></div>
            <div><dt><Flame size={14} /> Lượt đóng băng chuỗi</dt><dd>{stats?.streakFreezeCount ?? 0}</dd></div>
          </dl>
        </div>
      </section>

      <div className="sd-tabs-bar">
        <div className="rs-tabs sd-tabs" role="tablist" aria-label="Thông tin học tập">
          {tabs.map(item => (
            <button key={item.key} type="button" role="tab" aria-selected={tab === item.key}
              className={`rs-tab${tab === item.key ? ' rs-tab--active' : ''}`} onClick={() => selectTab(item.key)}>
              {item.icon} {item.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'overview' && (
        <div className="sd-tab-body">
          <section className="sd-stats" aria-label="Tổng quan học tập">
            {student && (<>
            <div className="sd-stat">
              <span className="sd-stat-label">Bài tập đã nộp</span>
              <strong className="sd-stat-value">{done.done}/{done.total}<small>bài</small></strong>
              <span className="sd-stat-sub">{done.total > 0 ? `${done.percent}% bài tập của khóa` : 'Khóa chưa có bài tập'}</span>
              {done.total > 0 && (
                <div className="sd-stat-bar" role="progressbar" aria-valuenow={done.percent} aria-valuemin={0} aria-valuemax={100} aria-label="Bài tập đã nộp">
                  <i style={{ width: `${done.percent}%` }} />
                </div>
              )}
            </div>
            <div className="sd-stat">
              <span className="sd-stat-label">Điểm trung bình</span>
              <strong className="sd-stat-value">{student && formatAverageScore(student)}{graded > 0 && <small>/ 100</small>}</strong>
              <span className="sd-stat-sub">{graded > 0 ? `Từ ${graded} bài đã chấm` : 'Chưa có bài được chấm'}</span>
            </div>
            </>)}
            <div className="sd-stat">
              <span className="sd-stat-label">Tổng XP</span>
              <strong className="sd-stat-value">{formatNumber(stats?.totalXp ?? 0)}<small>XP</small></strong>
              <span className="sd-stat-sub">Từ mọi hoạt động học</span>
            </div>
            <div className="sd-stat">
              <span className="sd-stat-label">Chuỗi học</span>
              <strong className="sd-stat-value">{stats?.currentStreak ?? 0}<small>ngày</small></strong>
              <span className="sd-stat-sub">Kỷ lục {stats?.longestStreak ?? 0} ngày</span>
            </div>
            <div className="sd-stat">
              <span className="sd-stat-label">Thời gian học</span>
              <strong className="sd-stat-value">{formatNumber(stats?.totalStudyMinutes ?? 0)}<small>phút</small></strong>
              <span className="sd-stat-sub">{stats?.lastActivityDate ? `Học gần nhất ${formatDate(stats.lastActivityDate)}` : 'Chưa có hoạt động'}</span>
            </div>
          </section>
          <StudentActivityCard studentId={studentId} />
          {progress ? <StudyTimeCard data={progress} range={range} onRangeChange={setRange} />
            : <section className="cc-form-card sd-card"><p className="sm-muted">{progressError || 'Đang tải số liệu học tập…'}</p></section>}
        </div>
      )}
      {tab === 'vocabulary' && <StudentVocabularyTab studentId={studentId} />}
      {tab === 'pronunciation' && <StudentPronunciationTab studentId={studentId} />}
      {tab === 'speaking' && <StudentSpeakingTab studentId={studentId} />}
      {tab === 'skills' && <StudentSkillPracticeTab studentId={studentId} />}
      {tab === 'assignments' && student && (
        <div className="sd-tab-body">
          <section className="cc-form-card sd-card sd-card--flush">
            <div className="sd-card-head sd-card-head--padded">
              <h2 className="cm-section-title"><ClipboardList size={17} /> Bài tập trong khóa <span className="sd-count">{done.total} bài</span>
                <span className="sd-count">{graded} đã chấm</span>
                <span className="sd-count">{waiting} chờ chấm</span>
                {missing > 0 && <span className="sd-count sd-count--danger">{missing} quá hạn</span>}</h2>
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
                                  onClick={() => navigate(`/courses/${courseId}/grading?assignmentId=${item.id}`)}>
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
        </div>
      )}
      {tab === 'roadmap' && (
        progress ? (
          <div className="sd-level-layout">
            <LevelCard data={progress} />
            <FinalAssessmentCard studentId={studentId} />
            <RoadmapCard data={progress} />
            <RoadmapHistoryCard studentId={studentId} />
          </div>
        ) : <section className="cc-form-card sd-card"><p className="sm-muted">{progressError || 'Đang tải trình độ và lộ trình…'}</p></section>
      )}

      {tab === 'tests' && <StudentTestsTab studentId={studentId} />}

      {editing && student && courseId !== undefined && (
        <EditStudentStatusModal student={student} courseId={courseId} onClose={() => setEditing(false)} onSaved={onStatusSaved} />
      )}
      <ConfirmDeleteModal
        isOpen={removing}
        title="Loại học viên khỏi khóa"
        itemName={`${displayName} khỏi khóa "${courseName}"`}
        isDeleting={isRemoving}
        onConfirm={() => void confirmRemove()}
        onCancel={() => { if (!isRemoving) setRemoving(false) }}
      />
    </div>
  )
}
