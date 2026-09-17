import { FormEvent } from 'react'
import {
  ArrowLeft,
  Award,
  BookOpen,
  Calendar,
  Check,
  GraduationCap,
  Info,
  Mail,
  Trash2,
  User,
} from 'lucide-react'
import KpiCard from '../common/KpiCard'
import Button from '../common/Button'
import type { Course, CourseStudentDetail } from '../../types'

export interface StudentDetailViewProps {
  student: CourseStudentDetail | null
  courseName?: string
  courses: Course[]
  targetCourseId: number | ''
  newStudentId: string
  adding: boolean
  canManage: boolean
  onBack: () => void
  onCourseChange: (courseId: number | '') => void
  onStudentIdChange: (studentId: string) => void
  onSubmitAdd: (e: FormEvent<HTMLFormElement>) => void
  onDeleteStudent: (student: CourseStudentDetail) => void
}

export default function StudentDetailView({
  student,
  courseName,
  courses,
  targetCourseId,
  newStudentId,
  adding,
  canManage,
  onBack,
  onCourseChange,
  onStudentIdChange,
  onSubmitAdd,
  onDeleteStudent,
}: StudentDetailViewProps) {
  const isCreate = student === null
  const info = student?.studentInfo
  const progress = student?.studentProgress
  const studentName = info?.fullName || (student ? `Học viên #${student.id}` : 'Thêm học viên mới')
  const initial = studentName.charAt(0).toUpperCase()
  const isStudentActive = student?.status === 'ACTIVE' || (student?.status as string) !== 'INACTIVE'

  return (
    <div className="cm-detail-page">
      {/* ── Top Header Navigation ─────────────────────────────── */}
      <div className="cm-detail-header">
        <div className="cm-detail-nav">
          <button className="cm-back-button" type="button" onClick={onBack}>
            <ArrowLeft size={16} />
            <span>Danh sách học viên</span>
          </button>
          <div className="cm-breadcrumb-divider">/</div>
          <span className="cm-breadcrumb-current">{studentName}</span>
        </div>

        <div className="cm-header-actions">
          <Button variant="secondary" onClick={onBack} disabled={adding}>
            Quay lại
          </Button>

          {isCreate ? (
            <Button
              variant="primary"
              onClick={() => {
                const formEl = document.getElementById('sm-add-form') as HTMLFormElement | null
                if (formEl) formEl.requestSubmit()
              }}
              loading={adding}
              loadingText="Đang thêm..."
              icon={<Check size={16} />}
            >
              Xác nhận thêm
            </Button>
          ) : (
            canManage && (
              <Button
                variant="danger"
                onClick={() => onDeleteStudent(student)}
                icon={<Trash2 size={16} />}
              >
                Loại khỏi khóa học
              </Button>
            )
          )}
        </div>
      </div>

      {/* ── CHẾ ĐỘ 1: XEM CHI TIẾT HỌC VIÊN ──────────────────── */}
      {!isCreate && student && (
        <>
          {/* KPI Row */}
          <div className="cm-kpi-grid">
            <KpiCard
              label="Mã học viên"
              value={`#HV-${info?.id || student.id}`}
              sub="Mã định danh hệ thống"
            />
            <KpiCard
              label="Khóa học tham gia"
              value={courseName || `Khóa #${student.courseId}`}
              sub="Lớp học hiện tại"
            />
            <KpiCard
              label="Tiến độ nộp bài"
              value={`${progress?.completedAssignments ?? 0} / ${progress?.totalAssignments ?? 0}`}
              sub="Bài tập đã hoàn thành"
            />
            <KpiCard
              label="Điểm trung bình"
              value={progress?.averageScore != null ? Number(progress.averageScore).toFixed(1) : 'Chưa có điểm'}
              sub="Đánh giá từ các bài kiểm tra"
            />
          </div>

          {/* Chi tiết 2 cột */}
          <div className="cm-form-grid">
            {/* Cột trái: Thông tin học viên */}
            <div className="cm-form-main">
              <div className="cm-form-card">
                <div className="cm-card-title-row">
                  <h2 className="cm-card-title">Hồ sơ học viên</h2>
                  <span className="cm-card-subtitle">
                    Thông tin tài khoản và trạng thái tham gia khóa học
                  </span>
                </div>

                {/* Header profile card */}
                <div className="sm-modal-profile">
                  <div className="sm-student-avatar-lg">{initial}</div>
                  <div className="sm-modal-profile-info">
                    <h3 className="sm-modal-profile-name">{studentName}</h3>
                    <span className="sm-modal-profile-id">
                      User ID: #{info?.id || student.id} • Email: {info?.email || '—'}
                    </span>
                  </div>
                  <div className="sm-modal-profile-status">
                    {isStudentActive ? (
                      <span className="badge-vocab-published">Hoạt động</span>
                    ) : (
                      <span className="badge-vocab-draft">Tạm ngưng</span>
                    )}
                  </div>
                </div>

                <div className="cm-field">
                  <label className="cm-label">Họ và tên học viên</label>
                  <input
                    className="cm-input"
                    value={studentName}
                    readOnly
                    disabled
                  />
                </div>

                <div className="cm-field">
                  <label className="cm-label">Địa chỉ Email</label>
                  <input
                    className="cm-input"
                    value={info?.email || '—'}
                    readOnly
                    disabled
                  />
                </div>

                <div className="cm-field">
                  <label className="cm-label">Trạng thái trong khóa học</label>
                  <div className="cm-status-readonly">
                    {isStudentActive ? (
                      <span className="badge-vocab-published">Hoạt động</span>
                    ) : (
                      <span className="badge-vocab-draft">Tạm ngưng</span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Cột phải: Khóa học & Đào tạo */}
            <div className="cm-form-side">
              <div className="cm-form-card">
                <div className="cm-card-title-row">
                  <h2 className="cm-card-title">Thông tin đào tạo</h2>
                  <span className="cm-card-subtitle">
                    Dữ liệu tham gia và đánh giá kết quả
                  </span>
                </div>

                <div className="cm-field">
                  <label className="cm-label">Khóa học ghi danh</label>
                  <div className="cm-teacher-info-box">
                    <div className="cm-teacher-avatar">
                      <GraduationCap size={16} />
                    </div>
                    <div className="cm-teacher-meta">
                      <strong>{courseName || `Khóa #${student.courseId}`}</strong>
                      <span>Mã lớp: #CRS-{student.courseId}</span>
                    </div>
                  </div>
                </div>

                <div className="cm-field">
                  <label className="cm-label">Ngày tham gia lớp</label>
                  <div className="cm-teacher-info-box">
                    <div className="cm-teacher-avatar">
                      <Calendar size={16} />
                    </div>
                    <div className="cm-teacher-meta">
                      <strong>{student.joinedAt ? new Date(student.joinedAt).toLocaleDateString('vi-VN') : '—'}</strong>
                      <span>Thời điểm ghi danh vào khóa</span>
                    </div>
                  </div>
                </div>

                <div className="cm-field">
                  <label className="cm-label">Kết quả bài tập</label>
                  <div className="cm-teacher-info-box">
                    <div className="cm-teacher-avatar">
                      <BookOpen size={16} />
                    </div>
                    <div className="cm-teacher-meta">
                      <strong>{progress?.completedAssignments ?? 0} / {progress?.totalAssignments ?? 0} bài tập</strong>
                      <span>Tỷ lệ hoàn thành nhiệm vụ được giao</span>
                    </div>
                  </div>
                </div>

                <div className="cm-field">
                  <label className="cm-label">Điểm đánh giá trung bình</label>
                  <div className="cm-teacher-info-box">
                    <div className="cm-teacher-avatar">
                      <Award size={16} />
                    </div>
                    <div className="cm-teacher-meta">
                      <strong className="sm-detail-card-val--highlight">
                        {progress?.averageScore != null ? Number(progress.averageScore).toFixed(1) : 'Chưa có điểm'}
                      </strong>
                      <span>Thang điểm 10</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* ── CHẾ ĐỘ 2: THÊM HỌC VIÊN MỚI VÀO KHÓA ─────────────── */}
      {isCreate && (
        <form id="sm-add-form" className="cm-form" onSubmit={onSubmitAdd} noValidate>
          <div className="cm-form-grid">
            <div className="cm-form-main">
              <div className="cm-form-card">
                <div className="cm-card-title-row">
                  <h2 className="cm-card-title">Ghi danh học viên vào khóa</h2>
                  <span className="cm-card-subtitle">
                    Chọn khóa học và nhập mã tài khoản học viên để tiến hành ghi danh
                  </span>
                </div>

                {/* Khóa học tiếp nhận */}
                <div className="cm-field">
                  <label className="cm-label" htmlFor="student-target-course">
                    Khóa học tiếp nhận <span className="cm-required">*</span>
                  </label>
                  <select
                    id="student-target-course"
                    className="cm-select"
                    value={targetCourseId}
                    onChange={e => onCourseChange(e.target.value ? Number(e.target.value) : '')}
                    required
                    disabled={adding}
                  >
                    {courses.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.name} {c.cefrTarget ? `[CEFR ${c.cefrTarget}]` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Mã học viên */}
                <div className="cm-field">
                  <label className="cm-label" htmlFor="student-user-id">
                    Mã học viên (User ID) <span className="cm-required">*</span>
                  </label>
                  <input
                    id="student-user-id"
                    className="cm-input"
                    type="number"
                    min="1"
                    placeholder="Ví dụ: 12"
                    value={newStudentId}
                    onChange={e => onStudentIdChange(e.target.value)}
                    required
                    disabled={adding}
                    autoFocus
                  />
                  <small className="sm-add-helper">
                    Nhập ID tài khoản học viên đã đăng ký trên hệ thống để thêm vào khóa học.
                  </small>
                </div>

                <div className="cm-form-tip">
                  <Info size={16} className="cm-tip-icon" />
                  <div>
                    <strong>Lưu ý:</strong> Sau khi thêm học viên vào khóa học, học viên sẽ có thể truy cập các tài liệu, bài giảng và bài tập được phân công trong khóa.
                  </div>
                </div>
              </div>
            </div>

            {/* Cột phụ: Tóm tắt thông tin */}
            <div className="cm-form-side">
              <div className="cm-form-card">
                <div className="cm-card-title-row">
                  <h2 className="cm-card-title">Thông tin khóa học</h2>
                  <span className="cm-card-subtitle">
                    Khóa học đang được chọn tiếp nhận học viên
                  </span>
                </div>

                {(() => {
                  const targetCourse = courses.find(c => c.id === Number(targetCourseId))
                  return targetCourse ? (
                    <div className="cm-teacher-info-box">
                      <div className="cm-teacher-avatar">
                        <GraduationCap size={16} />
                      </div>
                      <div className="cm-teacher-meta">
                        <strong>{targetCourse.name}</strong>
                        <span>
                          {targetCourse.cefrTarget ? `CEFR ${targetCourse.cefrTarget} • ` : ''}
                          Trạng thái: {targetCourse.isActive ? 'Đang mở' : 'Tạm ngưng'}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <p className="cm-modal-desc">Vui lòng chọn khóa học để xem thông tin chi tiết.</p>
                  )
                })()}
              </div>
            </div>
          </div>
        </form>
      )}
    </div>
  )
}
