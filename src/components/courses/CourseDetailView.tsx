import { FormEvent } from 'react'
import { Activity, ArrowLeft, CalendarDays, Check, Hash, Info, ShieldCheck, Target, User } from 'lucide-react'
import KpiCard from '../common/KpiCard'
import Button from '../common/Button'
import CourseStudentList from './CourseStudentList'
import type { CefrLevel, Course, CoursePayload, UserSummary } from '../../types'

export interface CourseDetailViewProps {
  course: Course | null
  form: CoursePayload
  errors: Partial<Record<'name' | 'teacherId' | 'startDate' | 'endDate', string>>
  saving: boolean
  canManage: boolean
  role: 'ADMIN' | 'TEACHER'
  teachers: UserSummary[]
  onBack: () => void
  onChange: (form: CoursePayload) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
}

const CEFR_OPTIONS: { value: CefrLevel; label: string }[] = [
  { value: 'A1', label: 'A1 - Mới bắt đầu (Beginner)' },
  { value: 'A2', label: 'A2 - Sơ cấp (Elementary)' },
  { value: 'B1', label: 'B1 - Trung cấp (Intermediate)' },
  { value: 'B2', label: 'B2 - Trung cao cấp (Upper Intermediate)' },
  { value: 'C1', label: 'C1 - Cao cấp (Advanced)' },
  { value: 'C2', label: 'C2 - Thành thạo (Proficiency)' },
]

export default function CourseDetailView({
  course,
  form,
  errors,
  saving,
  canManage,
  role,
  teachers,
  onBack,
  onChange,
  onSubmit,
}: CourseDetailViewProps) {
  const update = (field: keyof CoursePayload, value: string | number | boolean) => {
    onChange({ ...form, [field]: value })
  }

  // Tìm thông tin giáo viên đang chọn
  const selectedTeacher = teachers.find(t => t.id === Number(form.teacherId))
  const teacherDisplayName = selectedTeacher
    ? selectedTeacher.fullName
    : course?.teacher?.fullName || (form.teacherId ? `Giáo viên #${form.teacherId}` : 'Chưa phân công')
  const teacherCode = form.teacherId ? `GV #${form.teacherId}` : ''

  return (
    <div className="cm-detail-page">
      {/* ── Top Header Navigation ─────────────────────────────── */}
      <div className="cm-detail-header">
        <div className="cm-detail-nav">
          <button className="cm-back-button" type="button" onClick={onBack}>
            <ArrowLeft size={16} />
            <span>{role === 'ADMIN' ? 'Danh sách khóa học' : 'Khóa học phụ trách'}</span>
          </button>
          <div className="cm-breadcrumb-divider">/</div>
          <span className="cm-breadcrumb-current">
            {course ? course.name : 'Thêm khóa học mới'}
          </span>
        </div>

        <div className="cm-header-actions">
          {course && (
            <Button variant="secondary" onClick={onBack} disabled={saving}>
              Quay lại
            </Button>
          )}

          {canManage && (
            <Button
              variant="primary"
              onClick={() => {
                const formEl = document.getElementById('cm-detail-form') as HTMLFormElement | null
                if (formEl) formEl.requestSubmit()
              }}
              loading={saving}
              loadingText="Đang lưu..."
              icon={<Check size={16} />}
            >
              Lưu thay đổi
            </Button>
          )}
        </div>
      </div>

      {/* ── KPI Row nếu là khóa học đã tồn tại ────────────────── */}
      {course && (
        <div className="cm-kpi-grid cm-course-kpis">
          <KpiCard
            icon={<Hash size={18} />}
            label="Mã khóa học"
            value={`#CRS-${course.id}`}
            sub="Mã định danh hệ thống"
          />
          <KpiCard
            icon={<Target size={18} />}
            label="Trình độ mục tiêu"
            value={course.cefrTarget ? `CEFR ${course.cefrTarget}` : 'Chưa đặt'}
            sub="Khung tham chiếu Châu Âu"
          />
          <KpiCard
            icon={<CalendarDays size={18} />}
            label="Thời gian đào tạo"
            value={course.startDate ? `${course.startDate}` : 'Chưa rõ'}
            sub={course.endDate ? `Đến ${course.endDate}` : 'Chưa định ngày kết thúc'}
          />
          <KpiCard
            icon={<Activity size={18} />}
            label="Trạng thái lớp"
            value={course.isActive ? 'Đang hoạt động' : 'Tạm ngưng'}
            sub={course.isActive ? 'Đang mở cho học viên' : 'Đang tạm ẩn'}
          />
        </div>
      )}

      {/* ── Form thông tin chi tiết (2 cột) ───────────────────── */}
      <form id="cm-detail-form" className="cm-form" onSubmit={onSubmit} noValidate>
        <div className="cm-form-grid">
          {/* Cột trái: Thông tin cơ bản + Trạng thái (60%) */}
          <div className="cm-form-main">
            <div className="cm-form-card">
              <div className="cm-card-title-row">
                <h2 className="cm-card-title">Thông tin khóa học</h2>
                <span className="cm-card-subtitle">
                  {course ? 'Xem và chỉnh sửa thông tin chi tiết của khóa học' : 'Nhập thông tin để mở lớp/khóa học mới'}
                </span>
              </div>

              {/* Tên khóa học */}
              <div className="cm-field">
                <label className="cm-label" htmlFor="course-name">
                  Tên khóa học <span className="cm-required">*</span>
                </label>
                <input
                  id="course-name"
                  className={`cm-input${errors.name ? ' cm-input--error' : ''}`}
                  maxLength={150}
                  value={form.name}
                  onChange={e => update('name', e.target.value)}
                  placeholder="Ví dụ: IELTS Master 6.5+, Tiếng Anh Giao Tiếp Công Sở..."
                  disabled={!canManage || saving}
                />
                {errors.name && <small className="cm-field-error">{errors.name}</small>}
              </div>

              {/* Mô tả khóa học */}
              <div className="cm-field">
                <label className="cm-label" htmlFor="course-description">
                  Mô tả khóa học <span className="cm-optional">(tuỳ chọn)</span>
                </label>
                <textarea
                  id="course-description"
                  className="cm-textarea"
                  value={form.description || ''}
                  onChange={e => update('description', e.target.value)}
                  placeholder="Giới thiệu mục tiêu đào tạo, chuẩn đầu ra và đối tượng học viên..."
                  disabled={!canManage || saving}
                />
              </div>

              {/* Cấp độ CEFR */}
              <div className="cm-field">
                <label className="cm-label" htmlFor="course-cefr">
                  Trình độ CEFR mục tiêu <span className="cm-optional">(khuyến nghị)</span>
                </label>
                <select
                  id="course-cefr"
                  className="cm-select"
                  value={form.cefrTarget || ''}
                  onChange={e => update('cefrTarget', (e.target.value as CefrLevel) || '')}
                  disabled={!canManage || saving}
                >
                  <option value="">-- Chọn trình độ CEFR --</option>
                  {CEFR_OPTIONS.map(opt => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Trạng thái phát hành */}
              <div className="cm-field">
                <label className="cm-label">Trạng thái phát hành</label>
                {canManage ? (
                  <div className="cm-status-toggle-container">
                    <label className="cm-toggle-wrap">
                      <input
                        className="cm-toggle-input"
                        type="checkbox"
                        checked={Boolean(form.isActive)}
                        disabled={saving}
                        onChange={e => update('isActive', e.target.checked)}
                      />
                      <span className="cm-toggle" aria-hidden="true" />
                      <span className="cm-toggle-text">
                        {form.isActive ? 'Đang hoạt động (Kích hoạt)' : 'Tạm ngưng (Ẩn lớp)'}
                      </span>
                    </label>
                    <p className="cm-toggle-desc">
                      {form.isActive
                        ? 'Khóa học này đang hiển thị mở cho học viên tham gia học tập.'
                        : 'Khóa học này đang tạm ngưng nhưng mọi dữ liệu vẫn được lưu trữ an toàn.'}
                    </p>
                  </div>
                ) : (
                  <div className="cm-status-readonly">
                    <span className={form.isActive ? 'cm-badge-active' : 'cm-badge-inactive'}>
                      {form.isActive ? 'Đang hoạt động' : 'Tạm ngưng'}
                    </span>
                  </div>
                )}
              </div>

              <div className="cm-form-tip">
                <Info size={16} className="cm-tip-icon" />
                <div>
                  <strong>Mẹo quản trị:</strong> Đặt tên khóa học kèm band điểm hoặc cấp độ rõ ràng giúp học viên dễ dàng định hướng lộ trình học phù hợp.
                </div>
              </div>
            </div>
          </div>

          {/* Cột phải: Giáo viên & Lịch đào tạo (40%) */}
          <div className="cm-form-side">
            <div className="cm-form-card">
              <div className="cm-card-title-row">
                <h2 className="cm-card-title">Phân công & Lịch học</h2>
                <span className="cm-card-subtitle">
                  Chỉ định giáo viên đứng lớp và thời gian khóa
                </span>
              </div>

              {/* Giáo viên phụ trách */}
              <div className="cm-field">
                <label className="cm-label" htmlFor="course-teacher">
                  Giáo viên phụ trách <span className="cm-required">*</span>
                </label>
                {canManage ? (
                  <>
                    <select
                      id="course-teacher"
                      className={`cm-select${errors.teacherId ? ' cm-input--error' : ''}`}
                      value={form.teacherId}
                      onChange={e => update('teacherId', e.target.value ? Number(e.target.value) : '')}
                      disabled={saving}
                    >
                      <option value="">-- Chọn giáo viên phụ trách --</option>
                      {teachers.map(t => (
                        <option key={t.id} value={t.id}>
                          {t.fullName} (GV #{t.id})
                        </option>
                      ))}
                    </select>
                    {errors.teacherId && <small className="cm-field-error">{errors.teacherId}</small>}
                  </>
                ) : (
                  <div className="cm-teacher-info-box">
                    <div className="cm-teacher-avatar">
                      {teacherDisplayName.charAt(0).toUpperCase()}
                    </div>
                    <div className="cm-teacher-meta">
                      <strong>{teacherDisplayName}</strong>
                      <span>{teacherCode || course?.teacher?.email || 'Giáo viên phụ trách lớp'}</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Ngày bắt đầu */}
              <div className="cm-field">
                <label className="cm-label" htmlFor="course-start-date">
                  Ngày bắt đầu (Khai giảng) <span className="cm-optional">(tuỳ chọn)</span>
                </label>
                <input
                  id="course-start-date"
                  type="date"
                  className={`cm-input${errors.startDate ? ' cm-input--error' : ''}`}
                  value={form.startDate || ''}
                  onChange={e => update('startDate', e.target.value)}
                  disabled={!canManage || saving}
                />
                {errors.startDate && <small className="cm-field-error">{errors.startDate}</small>}
              </div>

              {/* Ngày kết thúc */}
              <div className="cm-field">
                <label className="cm-label" htmlFor="course-end-date">
                  Ngày kết thúc (Bế giảng) <span className="cm-optional">(tuỳ chọn)</span>
                </label>
                <input
                  id="course-end-date"
                  type="date"
                  className={`cm-input${errors.endDate ? ' cm-input--error' : ''}`}
                  value={form.endDate || ''}
                  onChange={e => update('endDate', e.target.value)}
                  disabled={!canManage || saving}
                />
                {errors.endDate && <small className="cm-field-error">{errors.endDate}</small>}
              </div>

              {course && (
                <div style={{ paddingTop: 12, borderTop: '1px solid #f1f5f9', display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12, color: '#64748b' }}>
                  <span>Ngày tạo: {course.createdAt ? new Date(course.createdAt).toLocaleString('vi-VN') : '—'}</span>
                  <span>Cập nhật lần cuối: {course.updatedAt ? new Date(course.updatedAt).toLocaleString('vi-VN') : '—'}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </form>

      {/* ── Bảng chuyên biệt danh sách học viên trong khóa học ── */}
      <CourseStudentList
        courseId={course?.id}
        courseName={course?.name || form.name}
        canManageStudents={role === 'TEACHER' || canManage}
      />
    </div>
  )
}
