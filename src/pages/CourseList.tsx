import { useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { endpoints } from '../lib/api'
import type { Course, PageResponse, Role } from '../types'

/** Danh sách khóa học, kết nối GET /api/v1/admin/courses hoặc /teacher/courses. */
export default function CourseList({ role }: { role: Role }) {
  const [result, setResult] = useState<PageResponse<Course> | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const load = async () => {
    setLoading(true); setError('')
    try { setResult(role === 'ADMIN' ? await endpoints.adminCourses() : await endpoints.teacherCourses()) }
    catch (e) { setError(e instanceof Error ? e.message : 'Không thể kết nối backend.') }
    finally { setLoading(false) }
  }
  useEffect(() => { void load() }, [role])
  return <div className="demo-page"><div className="demo-head"><div><div className="eyebrow">LIVE API</div><h1>Khóa học</h1><p>Endpoint: <code>GET /api/v1/{role.toLowerCase()}/courses</code></p></div><button className="primary" onClick={() => void load()} disabled={loading}><RefreshCw size={15} className={loading ? 'spin' : ''}/> Làm mới</button></div>
    {error && <div className="api-error"><strong>Kết nối chưa thành công</strong><span>{error}</span><small>Đăng nhập trước để lưu access token, hoặc kiểm tra backend đang chạy ở cổng 8080.</small></div>}
    <div className="panel"><div className="panel-head"><div><h2>Danh sách khóa học</h2><p>{result ? `${result.totalElements} khóa học từ backend` : 'Dữ liệu trả về từ PageResponse'}</p></div></div>{loading ? <div className="state">Đang tải dữ liệu…</div> : result?.content.length ? <div className="table-wrap"><table><thead><tr><th>ID</th><th>Tên khóa học</th><th>CEFR</th><th>Giáo viên</th><th>Ngày bắt đầu</th><th>Trạng thái</th></tr></thead><tbody>{result.content.map(course => <tr key={course.id}><td>{course.id}</td><td><strong>{course.name}</strong><small className="cell-desc">{course.description || 'Chưa có mô tả'}</small></td><td><span className="badge">{course.cefrTarget || '—'}</span></td><td>{course.teacherId || '—'}</td><td>{course.startDate || '—'}</td><td><span className={`status ${course.isActive ? 'success' : 'warning'}`}><i/>{course.isActive ? 'Đang hoạt động' : 'Đã tắt'}</span></td></tr>)}</tbody></table></div> : <div className="state">Chưa có khóa học.</div>}</div>
  </div>
}
