import { type ReactNode, useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft, Award, BookOpen, CalendarDays, ClipboardList, FileText, NotebookTabs, Pencil, Trash2, Trophy, User, Users,
} from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import Button from '../components/common/Button'
import MessageComponent from '../components/MessageComponent'
import ConfirmDeleteModal from '../components/common/ConfirmDeleteModal'
import CourseFormModal from '../components/courses/CourseFormModal'
import CourseReviewsTab from '../components/courses/CourseReviewsTab'
import LeaderboardTab from '../components/courses/LeaderboardTab'
import WeeklyPlanTab from '../components/courses/WeeklyPlanTab'
import { courseInitials, coursePhase, coursePlanLabel, courseStatusLabel } from '../components/courses/courseDisplay'
import { lastListUrl } from '../components/courses/courseListFilters'
import { courseService } from '../services/courseService'
import type { Course, UserSummary } from '../types'
import { formatDate } from '../utils/format'
import AssignmentManagementPage from './AssignmentManagementPage'
import LearningLogPage from './LearningLogPage'
import ResourceManagementPage from './ResourceManagementPage'
import StudentManagementPage from './StudentManagementPage'
import SubmissionGradingPage from './SubmissionGradingPage'
import '../styles/resources.css'

export type CourseTab = 'overview' | 'students' | 'syllabus' | 'materials' | 'assignments' | 'grading' | 'activity' | 'reviews' | 'leaderboard'

const TABS: Record<'ADMIN' | 'TEACHER', Array<{ key: CourseTab; label: string; icon: ReactNode }>> = {
  ADMIN: [
    { key: 'students', label: 'Học viên', icon: <Users size={15} /> },
    { key: 'syllabus', label: 'Lộ trình', icon: <BookOpen size={15} /> },
    { key: 'materials', label: 'Tài liệu', icon: <FileText size={15} /> },
    { key: 'leaderboard', label: 'Bảng xếp hạng', icon: <Trophy size={15} /> },
  ],
  TEACHER: [
    { key: 'students', label: 'Học viên', icon: <Users size={15} /> },
    { key: 'syllabus', label: 'Lộ trình', icon: <BookOpen size={15} /> },
    { key: 'materials', label: 'Tài liệu', icon: <FileText size={15} /> },
    { key: 'assignments', label: 'Bài tập', icon: <ClipboardList size={15} /> },
    { key: 'activity', label: 'Nhật ký học tập', icon: <NotebookTabs size={15} /> },
    { key: 'leaderboard', label: 'Bảng xếp hạng', icon: <Trophy size={15} /> },
  ],
}

export interface CourseDetailPageProps {
  courseId: number
  role: 'ADMIN' | 'TEACHER'
  /** From the URL /courses/:id/:tab; a tab the role does not have falls back to the first tab. */
  tab?: string
}

const DESCRIPTION_PREVIEW_CHARS = 160

export default function CourseDetailPage({ courseId, role, tab }: CourseDetailPageProps) {
  const location = useLocation()
  const navigate = useNavigate()
  const isAdmin = role === 'ADMIN'
  const passed = (location.state as { course?: Course } | null)?.course
  const [course, setCourse] = useState<Course | null>(passed?.id === courseId ? passed : null)
  const [loading, setLoading] = useState(!course)
  const [loadError, setLoadError] = useState('')
  const [notice, setNotice] = useState('')
  const [descriptionExpanded, setDescriptionExpanded] = useState(false)
  const [teachers, setTeachers] = useState<UserSummary[]>([])
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [isEditing, setIsEditing] = useState(false)

  const isProMax = course?.requiredPlan === 'PRO_MAX'
  const tabs = useMemo(() => {
    const list = [...TABS[role]]
    if (isProMax) {
      list.push({ key: 'reviews', label: 'Nhận xét', icon: <Award size={15} /> })
    }
    return list
  }, [role, isProMax])
  const isGrading = tab === 'grading' && role === 'TEACHER'
  const activeTab: CourseTab = isGrading
    ? 'assignments'
    : (tabs.some(item => item.key === tab) ? (tab as CourseTab) : 'students')
  const listPath = isAdmin ? '/courses' : '/my_courses'
  const backToList = () => navigate(lastListUrl(listPath))
  const openTab = (next: CourseTab) => navigate(`/courses/${courseId}/${next}`, { state: course ? { course } : undefined })

  useEffect(() => {
    let cancelled = false
    setLoadError('')
    const request = isAdmin ? courseService.getForAdmin(courseId) : courseService.getById(courseId)
    request
      .then(result => { if (!cancelled) setCourse(result) })
      .catch(err => { if (!cancelled) setLoadError(err instanceof Error ? err.message : 'Không thể tải khóa học.') })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [courseId, isAdmin])

  useEffect(() => {
    if (isAdmin) void courseService.getTeachers().then(setTeachers).catch(() => setTeachers([]))
  }, [isAdmin])

  const deleteCourse = async () => {
    if (!course) return
    setDeleting(true)
    try {
      await courseService.remove(course.id)
      navigate('/courses', { replace: true, state: { notice: `Đã xóa khóa học "${course.name}".` } })
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Không thể xóa khóa học.')
      setDeleting(false)
      setConfirmingDelete(false)
    }
  }

  if (loading && !course) return <div className="cf-page cf-page--wide"><div className="cc-loading">Đang tải khóa học…</div></div>
  if (!course) return <div className="cf-page cf-page--wide"><MessageComponent inline type="error" message={loadError || 'Không tìm thấy khóa học.'} /></div>

  const phase = coursePhase(course)

  return (
    <div className="cf-page cf-page--wide">
      <MessageComponent type="error" message={loadError} onClose={() => setLoadError('')} />
      <MessageComponent type="success" message={notice} onClose={() => setNotice('')} />

      <section className="cm-hero cd-hero">
        <div className="cd-hero-bar">
          <Button variant="ghost" size="sm" icon={<ArrowLeft size={15} />} onClick={backToList}>Danh sách khóa học</Button>
          {isAdmin && (
            <div className="cd-hero-actions">
              <Button variant="outline" size="sm" icon={<Pencil size={14} />} onClick={() => setIsEditing(true)}>Chỉnh sửa</Button>
              <Button variant="danger" size="sm" icon={<Trash2 size={14} />} onClick={() => setConfirmingDelete(true)}>Xóa khóa học</Button>
            </div>
          )}
        </div>

        <div className="cm-hero-main">
          <span className="cm-course-tile cm-course-tile--lg" aria-hidden="true">{courseInitials(course)}</span>
          <div className="cm-hero-info">
            <h1>{course.name}</h1>
            <span className="cm-drawer-tags">
              <span className="cm-hero-code">#CRS-{course.id}</span>
              {course.cefrTarget && <span className="cm-level">CEFR {course.cefrTarget}</span>}
              <span className="cm-level" title="Loại khóa học">Khóa học {coursePlanLabel(course.requiredPlan)}</span>
              {course.isActive
                ? <span className={`cm-course-status cm-course-status--${(course.status ?? 'DRAFT').toLowerCase()}`}>{courseStatusLabel(course.status)}</span>
                : <span className="sm-status sm-status--inactive"><i aria-hidden="true" />Tạm ngưng</span>}
              {course.maxStudents != null && <span className="cm-hero-code">Tối đa {course.maxStudents} học viên</span>}
            </span>
            <span className="cm-hero-code">
              <User size={13} /> {course.teacher ? `${course.teacher.fullName}${course.teacher.email ? ` (${course.teacher.email})` : ''}` : 'Chưa phân công giáo viên'}
            </span>
            {course.description && (
              <div className="cm-drawer-description-wrap">
                <p className={`cm-drawer-description${descriptionExpanded ? '' : ' cm-drawer-description--clamped'}`}>{course.description}</p>
                {course.description.length > DESCRIPTION_PREVIEW_CHARS && (
                  <button type="button" className="cm-link-button" onClick={() => setDescriptionExpanded(current => !current)}>
                    {descriptionExpanded ? 'Thu gọn' : 'Xem thêm'}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="cd-hero-progress">
          <div className="cm-hero-progress-head">
            <h2 className="cm-hero-progress-title">Tiến độ</h2>
            <span className={`cm-phase cm-phase--${phase.phase}`}>{phase.label}</span>
          </div>
          <div className="sm-progress sm-progress--lg" aria-label="Tiến độ đào tạo">
            <div className="sm-progress-track"><i style={{ width: `${phase.percent}%` }} /></div>
            <span>{phase.percent}%</span>
          </div>
          <dl className="cd-hero-dates">
            <div><dt><CalendarDays size={14} /> Đăng ký</dt><dd>{course.enrollmentOpenAt || course.enrollmentCloseAt
              ? `${formatDate(course.enrollmentOpenAt)} → ${formatDate(course.enrollmentCloseAt)}` : 'Không giới hạn'}</dd></div>
            <div><dt><CalendarDays size={14} /> Thời gian học</dt><dd>{formatDate(course.startDate)} → {formatDate(course.endDate)}</dd></div>
          </dl>
        </div>
      </section>

      <nav className="rs-tabs cd-tabs" role="tablist" aria-label="Mục của khóa học">
        {tabs.map(item => (
          <button key={item.key} type="button" role="tab" aria-selected={activeTab === item.key}
            className={`rs-tab${activeTab === item.key ? ' rs-tab--active' : ''}`} onClick={() => openTab(item.key)}>
            {item.icon} {item.label}
          </button>
        ))}
      </nav>

      {isGrading ? (
        <div className="cd-grading-view">
          <div className="cd-grading-bar">
            <Button variant="ghost" size="sm" icon={<ArrowLeft size={15} />} onClick={() => navigate(`/courses/${courseId}/assignments`)}>
              Quay lại danh sách bài tập
            </Button>
          </div>
          <SubmissionGradingPage key={`grading-${courseId}`} fixedCourseId={courseId} />
        </div>
      ) : (
        <>
          {activeTab === 'students' && <StudentManagementPage key={`students-${courseId}`} role={role} fixedCourseId={courseId} />}
          {activeTab === 'syllabus' && <WeeklyPlanTab key={`plan-${courseId}`} course={course} role={role} />}
          {activeTab === 'materials' && <ResourceManagementPage key={`materials-${courseId}`} role={role} fixedCourseId={courseId} fixedTab="materials" />}
          {activeTab === 'assignments' && <AssignmentManagementPage key={`assignments-${courseId}`} fixedCourseId={courseId} />}
          {activeTab === 'activity' && <LearningLogPage key={`activity-${courseId}`} fixedCourseId={courseId} />}
          {activeTab === 'reviews' && <CourseReviewsTab key={`reviews-${courseId}`} course={course} role={role} />}
          {activeTab === 'leaderboard' && <LeaderboardTab key={`leaderboard-${courseId}`} course={course} role={role} />}
        </>
      )}

      {isAdmin && isEditing && (
        <CourseFormModal
          course={course}
          teachers={teachers}
          onClose={() => setIsEditing(false)}
          onSaved={saved => {
            setCourse(saved)
            setIsEditing(false)
            setNotice('Đã lưu thay đổi khóa học thành công.')
          }}
        />
      )}

      <ConfirmDeleteModal
        isOpen={confirmingDelete}
        title="Xóa khóa học"
        itemName={`khóa học "${course.name}"`}
        isDeleting={deleting}
        onConfirm={() => void deleteCourse()}
        onCancel={() => { if (!deleting) setConfirmingDelete(false) }}
      />
    </div>
  )
}
