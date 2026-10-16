import { useEffect, useState } from 'react'
import { ArrowLeft, CalendarDays, GraduationCap, Hash, Target, User } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import Button from '../components/common/Button'
import MessageComponent from '../components/MessageComponent'
import CourseStudentsSection from '../components/courses/CourseStudentsSection'
import { CEFR_LEVELS, courseInitials, coursePhase, coursePlanLabel } from '../components/courses/courseDisplay'
import { courseService } from '../services/courseService'
import type { Course } from '../types'
import { formatDate } from '../utils/format'

export interface CourseDetailPageProps {
  courseId: number
}

const DESCRIPTION_PREVIEW_CHARS = 160

export default function CourseDetailPage({ courseId }: CourseDetailPageProps) {
  const location = useLocation()
  const navigate = useNavigate()
  const passed = (location.state as { course?: Course } | null)?.course
  const [course, setCourse] = useState<Course | null>(passed?.id === courseId ? passed : null)
  const [loading, setLoading] = useState(!course)
  const [loadError, setLoadError] = useState('')
  const [descriptionExpanded, setDescriptionExpanded] = useState(false)

  useEffect(() => {
    let cancelled = false
    setLoadError('')
    courseService.getById(courseId)
      .then(result => { if (!cancelled) setCourse(result) })
      .catch(err => { if (!cancelled) setLoadError(err instanceof Error ? err.message : 'Không thể tải khóa học.') })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [courseId])

  const header = (
    <header className="cf-header">
      <h1>Chi tiết khóa học</h1>
      <div className="cf-header-actions">
        <Button variant="outline" icon={<ArrowLeft size={16} />} onClick={() => navigate('/courses')}>Quay lại</Button>
      </div>
    </header>
  )

  if (loading && !course) return <div className="cf-page cf-page--wide">{header}<div className="cc-loading">Đang tải khóa học…</div></div>
  if (!course) return <div className="cf-page cf-page--wide">{header}<MessageComponent inline type="error" message={loadError || 'Không tìm thấy khóa học.'} /></div>

  const phase = coursePhase(course)
  const level = CEFR_LEVELS.find(item => item.value === course.cefrTarget)

  return (
    <div className="cf-page cf-page--wide">
      {header}

      <section className="cm-hero">
        <span className="cm-course-tile cm-course-tile--lg" aria-hidden="true">{courseInitials(course)}</span>
        <div className="cm-hero-info">
          <h1>{course.name}</h1>
          <span className="cm-drawer-tags">
            <span className="cm-hero-code">#CRS-{course.id}</span>
            {course.cefrTarget && <span className="cm-level">CEFR {course.cefrTarget}</span>}
            <span className="cm-level" title="Loại lớp">Lớp {coursePlanLabel(course.requiredPlan)}</span>
            <span className={`sm-status ${course.isActive ? 'sm-status--active' : 'sm-status--inactive'}`}><i aria-hidden="true" />{course.isActive ? 'Đang mở' : 'Tạm ngưng'}</span>
          </span>
          {course.description && (
            <div className="cm-drawer-description-wrap">
              <p className={`cm-drawer-description${descriptionExpanded ? '' : ' cm-drawer-description--clamped'}`}>{course.description}</p>
              {course.description.length > DESCRIPTION_PREVIEW_CHARS && (
                <button type="button" className="cm-link-button" onClick={() => setDescriptionExpanded(current => !current)}>{descriptionExpanded ? 'Thu gọn' : 'Xem thêm'}</button>
              )}
            </div>
          )}
        </div>
      </section>

      <div className="cm-page-grid">
        <section className="cc-form-card cm-section cm-page-main">
          <h2 className="cm-section-title">Thông tin khóa học</h2>
          <dl className="sm-info-list">
            <div><dt><Hash size={15} /> Mã khóa học</dt><dd>#CRS-{course.id}</dd></div>
            <div><dt><User size={15} /> Giáo viên phụ trách</dt><dd>{course.teacher ? `${course.teacher.fullName} · ${course.teacher.email}` : 'Chưa phân công'}</dd></div>
            <div><dt><Target size={15} /> Trình độ mục tiêu</dt><dd>{level ? `${level.value} · ${level.label}` : 'Chưa đặt'}</dd></div>
            <div><dt><CalendarDays size={15} /> Ngày bắt đầu</dt><dd>{formatDate(course.startDate)}</dd></div>
            <div><dt><CalendarDays size={15} /> Ngày kết thúc</dt><dd>{formatDate(course.endDate)}</dd></div>
          </dl>
        </section>

        <aside className="cc-form-card cm-section cm-page-side">
          <div className="sm-drawer-section-head">
            <h2 className="cm-section-title"><GraduationCap size={17} /> Tiến độ đào tạo</h2>
          </div>
          <strong className={`cm-phase cm-phase--${phase.phase}`}>{phase.label}</strong>
          <div className="sm-progress sm-progress--lg">
            <div className="sm-progress-track"><i style={{ width: `${phase.percent}%` }} /></div>
            <span>{phase.percent}%</span>
          </div>
          <dl className="cm-date-list">
            <div><dt>Bắt đầu</dt><dd>{formatDate(course.startDate)}</dd></div>
            <div><dt>Kết thúc</dt><dd>{formatDate(course.endDate)}</dd></div>
          </dl>
        </aside>
      </div>

      <CourseStudentsSection courseId={course.id} />
    </div>
  )
}
