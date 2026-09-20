import { memo, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Bell, BookMarked, BookOpen, CheckCircle2, ChevronDown, ChevronRight, CircleHelp, CreditCard, FileCheck, FileText, GraduationCap, LayoutDashboard, LogOut, MessageSquare, PanelLeftClose, PanelLeftOpen, ShieldCheck, Tags, User, UserCircle, Users, Volume2 } from 'lucide-react'
import KpiCard from '../components/common/KpiCard'
import TopicManagementPage from './TopicManagementPage'
import ProfilePage from './ProfilePage'
import UserManagementPage from './UserManagementPage'
import VocabularyManagementPage from './VocabularyManagementPage'
import CourseManagementPage from './CourseManagementPage'
import StudentManagementPage from './StudentManagementPage'
import CourseContentPage from './CourseContentPage'
import ResourceManagementPage from './ResourceManagementPage'
import { adminService } from '../services/adminService'

type Role = 'ADMIN' | 'TEACHER' | 'STUDENT'

interface NavItem {
  key: string
  label: string
  icon: JSX.Element
  apiPath?: string
}

interface NavGroup {
  title: string
  items: NavItem[]
}

export default function DashboardPage({ onLogout }: { onLogout: () => void }) {
  const storedRole = localStorage.getItem('english-app.role')
  const role: Role = storedRole === 'ADMIN' || storedRole === 'TEACHER' ? storedRole : 'STUDENT'
  const name = localStorage.getItem('english-app.fullName') || (role === 'ADMIN' ? 'Quản trị viên' : 'Giáo viên')

  // Mặc định thu gọn sidebar icon-only như thiết kế chuẩn
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true)
  const [accountOpen, setAccountOpen] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const accountRef = useRef<HTMLDivElement>(null)

  // Danh mục menu chuẩn cho ADMIN theo các API Controller của Backend
  const adminNavGroups: NavGroup[] = [
    {
      title: 'TỔNG QUAN',
      items: [
        { key: 'dashboard', label: 'Tổng quan hệ thống', icon: <LayoutDashboard size={15} /> },
      ],
    },
    {
      title: 'ĐÀO TẠO & KHÓA HỌC',
      items: [
        { key: 'courses', label: 'Quản lý khóa học', icon: <GraduationCap size={15} />, apiPath: '/api/v1/admin/courses' },
        { key: 'students', label: 'Quản lý học viên', icon: <Users size={15} />, apiPath: '/api/v1/teacher/courses/{id}/students' },
        { key: 'resources', label: 'Quản lý tài liệu & lộ trình', icon: <FileText size={15} />, apiPath: '/api/v1/courses/{id}/materials' },
      ],
    },
    {
      title: 'HỌC LIỆU & AI',
      items: [
        { key: 'topics', label: 'Chủ đề từ vựng (Topic)', icon: <Tags size={15} />, apiPath: '/api/v1/topic' },
        { key: 'vocabularies', label: 'Kho từ vựng & AI Gen', icon: <BookMarked size={15} />, apiPath: '/api/v1/admin/vocabularies' },
        { key: 'questions', label: 'Ngân hàng câu hỏi', icon: <CircleHelp size={15} />, apiPath: '/api/v1/admin/questions' },
        { key: 'ipa', label: 'Bảng âm phát âm IPA', icon: <Volume2 size={15} />, apiPath: '/api/v1/admin/ipa' },
        { key: 'speaking', label: 'Kịch bản luyện nói AI', icon: <MessageSquare size={15} />, apiPath: '/api/v1/speaking-scenarios' },
      ],
    },
    {
      title: 'QUẢN TRỊ HỆ THỐNG',
      items: [
        { key: 'users', label: 'Quản lý người dùng', icon: <Users size={15} />, apiPath: '/api/v1/admin/users' },
        { key: 'subscriptions', label: 'Gói cước & Đăng ký', icon: <CreditCard size={15} />, apiPath: '/api/v1/subscription-plans' },
        { key: 'roles', label: 'Nhóm vai trò & Quyền', icon: <ShieldCheck size={15} /> },
      ],
    },
  ]

  // Danh mục menu chuẩn cho TEACHER theo các API Controller của Backend
  const teacherNavGroups: NavGroup[] = [
    {
      title: 'TỔNG QUAN',
      items: [
        { key: 'dashboard', label: 'Tổng quan giảng dạy', icon: <LayoutDashboard size={15} /> },
      ],
    },
    {
      title: 'LỚP HỌC CỦA TÔI',
      items: [
        { key: 'my_courses', label: 'Khóa học phụ trách', icon: <GraduationCap size={15} />, apiPath: '/api/v1/teacher/courses' },
        { key: 'students', label: 'Danh sách học viên', icon: <Users size={15} />, apiPath: '/api/v1/teacher/courses/{id}/students' },
        { key: 'resources', label: 'Tài liệu & lộ trình', icon: <FileText size={15} />, apiPath: '/api/v1/courses/{id}/materials' },
      ],
    },
    {
      title: 'BÀI TẬP & CHẤM ĐIỂM',
      items: [
        { key: 'assignments', label: 'Giao bài tập', icon: <CheckCircle2 size={15} />, apiPath: '/api/v1/teacher/courses/{id}/assignments' },
        { key: 'submissions', label: 'Chấm điểm bài nộp', icon: <FileCheck size={15} />, apiPath: '/api/v1/teacher/courses/{id}/assignments' },
      ],
    },
    {
      title: 'LUYỆN NÓI AI',
      items: [
        { key: 'speaking', label: 'Kịch bản luyện nói AI', icon: <MessageSquare size={15} />, apiPath: '/api/v1/speaking-scenarios' },
      ],
    },
    {
      title: 'HỌC LIỆU THAM KHẢO',
      items: [
        { key: 'topics', label: 'Kho chủ đề từ vựng', icon: <Tags size={15} />, apiPath: '/api/v1/topic' },
        { key: 'questions', label: 'Ngân hàng câu hỏi', icon: <CircleHelp size={15} />, apiPath: '/api/v1/admin/questions' },
        { key: 'ipa', label: 'Chuẩn âm IPA', icon: <Volume2 size={15} />, apiPath: '/api/v1/ipa/phonemes' },
      ],
    },
  ]

  const navGroups = role === 'ADMIN' ? adminNavGroups : teacherNavGroups
  const allItems = navGroups.flatMap(group => group.items)
  const resourceDetailMatch = location.pathname.match(/^\/resources\/(materials|syllabus)\/(new|\d+)(?:\/(view))?\/?$/)
  const requestedPage = location.pathname.replace(/^\/+|\/+$/g, '') || 'dashboard'
  const active = resourceDetailMatch ? 'resources' : (role === 'TEACHER' && requestedPage === 'courses' ? 'my_courses' : allItems.some(item => item.key === requestedPage) || requestedPage === 'profile'
    ? requestedPage
    : 'dashboard')
  const setActive = (page: string) => navigate(`/${page}`)
  const currentItem = allItems.find(item => item.key === active) || (active === 'profile' ? { key: 'profile', label: 'Hồ sơ cá nhân & Bảo mật', icon: <User size={15} /> } : allItems[0])

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (accountRef.current && !accountRef.current.contains(event.target as Node)) {
        setAccountOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    return () => document.removeEventListener('mousedown', handleOutsideClick)
  }, [])

  return (
    <main className="admin-shell">
      {/* Sidebar */}
      <aside className={`admin-sidebar ${sidebarCollapsed ? 'collapsed' : ''}`}>
        <div className="admin-sidebar-header">
          <span className="admin-brand-title">
            {role === 'ADMIN' ? 'English App Admin' : 'English App Teacher'}
          </span>
          <button
            className="sidebar-collapse-btn"
            onClick={() => setSidebarCollapsed(prev => !prev)}
            aria-label={sidebarCollapsed ? 'Mở rộng sidebar' : 'Thu gọn sidebar'}
            title={sidebarCollapsed ? 'Mở rộng sidebar' : 'Thu gọn sidebar'}
          >
            {sidebarCollapsed ? <PanelLeftOpen size={15} /> : <PanelLeftClose size={15} />}
          </button>
        </div>

        <nav className="admin-sidebar-nav">
          {navGroups.map(group => (
            <div key={group.title} className="nav-group">
              <div className="nav-group-title">{group.title}</div>
              {group.items.map(item => (
                <button
                  key={item.key}
                  className={`nav-item-btn ${active === item.key ? 'active' : ''}`}
                  onClick={() => setActive(item.key)}
                  title={item.label}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          ))}
        </nav>
      </aside>

      {/* Vùng Nội dung Chính */}
      <section className="admin-main">
        {/* Topbar Header */}
        <header className="admin-topbar">
          <h1 className="topbar-page-title">{currentItem.label}</h1>

          <div className="topbar-actions">
            {/* Component chuyển đổi vai trò dùng chung, không CSS inline */}
            <button className="topbar-notify-btn" type="button">
              <Bell size={16} />
              <span>Thông báo</span>
            </button>

            <div className="topbar-account-box" ref={accountRef}>
              <button
                className="topbar-account-trigger"
                onClick={() => setAccountOpen(prev => !prev)}
                type="button"
                aria-expanded={accountOpen}
              >
                <div className="topbar-avatar-circle">
                  <User size={16} />
                </div>
                <ChevronDown size={14} color="#64748b" />
              </button>

              {accountOpen && (
                <div className="topbar-account-menu">
                  <div className="topbar-account-info">
                    <strong className="topbar-account-name">{name}</strong>
                    <span className="topbar-account-role">
                      {role === 'ADMIN' ? 'Quản trị viên hệ thống' : 'Giáo viên'}
                    </span>
                  </div>
                  <button type="button" onClick={() => { setActive('profile'); setAccountOpen(false) }}>
                    <UserCircle size={16} />
                    <span>Thông tin cá nhân</span>
                  </button>
                  <button type="button" onClick={onLogout}>
                    <LogOut size={16} />
                    <span>Đăng xuất</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Thân trang Dashboard */}
        <div className="admin-body">
          {resourceDetailMatch ? (
            <CourseContentPage
              kind={resourceDetailMatch[1] as 'materials' | 'syllabus'}
              action={resourceDetailMatch[2] === 'new' ? 'new' : resourceDetailMatch[3] === 'view' ? 'view' : 'edit'}
              courseId={Number(new URLSearchParams(location.search).get('courseId'))}
              targetId={resourceDetailMatch[2] === 'new' ? undefined : Number(resourceDetailMatch[2])}
            />
          ) : active === 'dashboard' ? (
            <HomeContent role={role} onNavigate={setActive} />
          ) : active === 'topics' ? (
            <TopicManagementPage canManage={role === 'ADMIN'} />
          ) : active === 'vocabularies' ? (
            <VocabularyManagementPage canManage={role === 'ADMIN'} />
          ) : active === 'users' ? (
            <UserManagementPage canManage={role === 'ADMIN'} />
          ) : active === 'profile' ? (
            <ProfilePage />
          ) : active === 'courses' || active === 'my_courses' ? (
            <CourseManagementPage role={role === 'ADMIN' ? 'ADMIN' : 'TEACHER'} />
          ) : active === 'students' ? (
            <StudentManagementPage role={role === 'ADMIN' ? 'ADMIN' : 'TEACHER'} />
          ) : active === 'resources' ? (
            <ResourceManagementPage role={role === 'ADMIN' ? 'ADMIN' : 'TEACHER'} />
          ) : (
            <div className="admin-empty">
              <div className="admin-empty-icon">{currentItem.icon}</div>
              <h1>{currentItem.label}</h1>
              <p>Chức năng đã được ánh xạ với module Backend: <code className="admin-empty-api-code">{currentItem.apiPath || 'Ready'}</code></p>
            </div>
          )}
        </div>
      </section>
    </main>
  )
}

const HomeContent = memo(function HomeContent({ role, onNavigate }: { role: Role; onNavigate?: (page: string) => void }) {
  const isAdmin = role === 'ADMIN'
  const [userCount, setUserCount] = useState<number | null>(null)

  useEffect(() => {
    if (isAdmin) {
      adminService.listUsers({ size: 1 })
        .then(res => {
          if (res.totalElements !== undefined) setUserCount(res.totalElements)
        })
        .catch(() => {})
    }
  }, [isAdmin])

  return (
    <>
      {/* Row 1: 4 Thẻ KPI sử dụng Component KpiCard dùng chung */}
      <div className="kpi-grid">
        <KpiCard
          label={isAdmin ? 'Khóa học đang hoạt động' : 'Khóa học phụ trách'}
          value={isAdmin ? '24' : '5'}
          sub={isAdmin ? '18 khóa đang mở đăng ký' : '3 lớp đang trong lịch dạy'}
        />
        <KpiCard
          label={isAdmin ? 'Tổng người dùng hệ thống' : 'Tổng học viên phụ trách'}
          value={isAdmin ? (userCount !== null ? String(userCount) : '1,280') : '142'}
          sub={isAdmin ? 'Được quản lý trong hệ thống' : 'Sĩ số các lớp hiện tại'}
        />
        <KpiCard
          label={isAdmin ? 'Ngân hàng câu hỏi & IPA' : 'Bài tập cần chấm điểm'}
          value={isAdmin ? '850' : '8'}
          sub={isAdmin ? 'Bao gồm CEFR A1 — C2' : 'Cần chấm và nhận xét trong 24h'}
        />
        <KpiCard
          label={isAdmin ? 'Tỷ lệ hoàn thành khóa' : 'Tỷ lệ nộp bài đúng hạn'}
          value={isAdmin ? '92.5%' : '88.6%'}
          sub={isAdmin ? 'Đạt chuẩn đầu ra kỳ đánh giá' : '+5% so với tuần trước'}
        />
      </div>

      {/* Row 2: Khối Thống kê */}
      <div className="dashboard-panel">
        <div className="panel-header">
          <h2 className="panel-title">
            {isAdmin ? 'Thống kê đào tạo & Học viên' : 'Thống kê lớp học & Chuyên cần'}
          </h2>
          <button
            className="panel-link"
            type="button"
            onClick={() => onNavigate?.(isAdmin ? 'users' : 'my_courses')}
          >
            {isAdmin ? 'Xem danh sách người dùng' : 'Xem danh sách lớp của tôi'}
          </button>
        </div>

        <div className="customer-stats-grid">
          {/* Cột 1 */}
          <div className="stat-subcard">
            <span className="stat-subcard-title">{isAdmin ? 'Tổng học viên' : 'Học viên của bạn'}</span>
            <strong className="stat-big-num">{isAdmin ? '1,280' : '142'}</strong>
          </div>

          {/* Cột 2 */}
          <div className="stat-subcard">
            <div className="stat-subcard-header">
              <span className="stat-subcard-title">
                {isAdmin ? 'Phân bổ trình độ CEFR' : 'Tiến độ làm bài tập'}
              </span>
              <span className="stat-subcard-percent">{isAdmin ? '75% / 25%' : '83% / 17%'}</span>
            </div>
            <div className="dual-progress-bar">
              <div className="seg-blue" style={{ width: isAdmin ? '75%' : '83%' }} />
              <div className="seg-purple" style={{ width: isAdmin ? '25%' : '17%' }} />
            </div>
            <div className="stat-legend">
              <span className="legend-item">
                <i className="legend-dot dot-blue" />
                <span>{isAdmin ? 'Cơ bản (A1-B1): 75%' : 'Đã nộp bài: 83%'}</span>
              </span>
              <span className="legend-item">
                <i className="legend-dot dot-purple" />
                <span>{isAdmin ? 'Nâng cao (B2-C1): 25%' : 'Chưa nộp: 17%'}</span>
              </span>
            </div>
          </div>

          {/* Cột 3 */}
          <div className="stat-subcard">
            <div className="stat-subcard-header">
              <span className="stat-subcard-title">
                {isAdmin ? 'Tình trạng tham gia học' : 'Chuyên cần buổi học'}
              </span>
              <span className="stat-subcard-percent">{isAdmin ? '88% / 12%' : '91% / 9%'}</span>
            </div>
            <div className="dual-progress-bar">
              <div className="seg-green" style={{ width: isAdmin ? '88%' : '91%' }} />
              <div className="seg-orange" style={{ width: isAdmin ? '12%' : '9%' }} />
            </div>
            <div className="stat-legend">
              <span className="legend-item">
                <i className="legend-dot dot-green" />
                <span>{isAdmin ? 'Đang theo học: 88%' : 'Có mặt đầy đủ: 91%'}</span>
              </span>
              <span className="legend-item">
                <i className="legend-dot dot-orange" />
                <span>{isAdmin ? 'Tạm ngưng/Bảo lưu: 12%' : 'Vắng có phép: 9%'}</span>
              </span>
            </div>
          </div>

          {/* Cột 4 */}
          <div className="stat-subcard">
            <div className="stat-subcard-header">
              <span className="stat-subcard-title">
                {isAdmin ? 'Hệ thống AI & Dữ liệu' : 'Lộ trình & Tài liệu'}
              </span>
              <span className="stat-subcard-percent">100%</span>
            </div>
            <div className="dual-progress-bar">
              <div className="seg-green" style={{ width: '100%' }} />
            </div>
            <div className="stat-legend">
              <span className="legend-item">
                <i className="legend-dot dot-green" />
                <span>{isAdmin ? 'AI Service & TTS sẵn sàng' : 'Đã tải lên đủ tài liệu'}</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Row 3: Khối Việc cần xử lý ngay */}
      <div className="dashboard-panel">
        <div className="panel-header">
          <h2 className="panel-title">{isAdmin ? 'Yêu cầu cần xử lý ngay' : 'Bài tập cần chấm điểm ngay'}</h2>
          <button className="panel-link" type="button">
            Xem tất cả (1)
          </button>
        </div>

        <div className="action-tasks-body">
          <div className="task-item-card">
            <div className="task-top-row">
              <span className="task-badge-creator">{isAdmin ? 'Phân công' : 'Bài nộp mới'}</span>
              <span className="task-time">Hôm nay 17:04</span>
            </div>

            <h3 className="task-title">
              {isAdmin ? 'Duyệt khóa học & Phân công Giáo viên' : 'Chấm bài tập Speaking & Writing Unit 4'}
            </h3>
            <p className="task-code">
              {isAdmin ? 'CRS-2026-IELTS65 — Cần chỉ định Giáo viên —' : 'SUB-2026-8819 — Khóa IELTS Intensive K24 —'}
            </p>

            <button className="task-action-btn" type="button">
              <span>{isAdmin ? 'Phân công ngay' : 'Chấm điểm ngay'}</span>
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>
    </>
  )
})
