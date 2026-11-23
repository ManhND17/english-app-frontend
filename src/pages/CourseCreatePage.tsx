import { useEffect, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import Button from '../components/common/Button'
import CourseForm from '../components/courses/CourseForm'
import { COURSE_PLANS } from '../components/courses/courseDisplay'
import { courseService } from '../services/courseService'
import type { UserSummary } from '../types'

/**
 * New course (admin), laid out like the course page's overview tab: once saved, the course page opens on its overview,
 * where the admin keeps editing, then plans the weeks and adds students.
 */
export default function CourseCreatePage() {
  const navigate = useNavigate()
  const [teachers, setTeachers] = useState<UserSummary[]>([])

  useEffect(() => {
    void courseService.getTeachers().then(setTeachers).catch(() => setTeachers([]))
  }, [])

  return (
    <div className="cf-page cf-page--wide">
      <section className="cm-hero">
        <div className="cm-hero-info">
          <Button variant="ghost" icon={<ArrowLeft size={15} />} onClick={() => navigate('/courses')}>Danh sách khóa học</Button>
          <h1>Tạo khóa học mới</h1>
          <span className="cm-muted">Sau khi tạo, bạn lập lộ trình theo tuần, tải tài liệu và thêm học viên ngay trong trang khóa học.</span>
        </div>
      </section>

      <div className="cd-overview">
        <div className="cd-overview-main">
          <CourseForm course={null} teachers={teachers} onCancel={() => navigate('/courses')}
            onSaved={saved => navigate(`/courses/${saved.id}/overview`, { replace: true, state: { course: saved } })} />
        </div>
        <aside className="cd-overview-side">
          <section className="cc-form-card cm-section">
            <h2 className="cm-section-title">Loại khóa học</h2>
            <ul className="cd-tips">
              {COURSE_PLANS.map(item => <li key={item.value}><strong>{item.label}:</strong> {item.hint}.</li>)}
              <li>Tài khoản Basic không tham gia được khóa học.</li>
            </ul>
          </section>
          <section className="cc-form-card cm-section">
            <h2 className="cm-section-title">Trạng thái khóa</h2>
            <ul className="cd-tips">
              <li>Khóa mới ở trạng thái <strong>Nháp</strong>: học viên chưa thấy.</li>
              <li>Tới ngày mở đăng ký, khóa tự chuyển <strong>Mở đăng ký</strong>; tới ngày bắt đầu thì <strong>Đang học</strong>; hết ngày kết thúc thì <strong>Đã kết thúc</strong>.</li>
            </ul>
          </section>
        </aside>
      </div>
    </div>
  )
}
