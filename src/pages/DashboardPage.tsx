import { memo, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Bell, BookMarked, BookOpen, CheckCircle2, ChevronDown, ChevronRight, CircleHelp, CreditCard, FileCheck, FileText, GraduationCap, LayoutDashboard, LogOut, Megaphone, MessageSquare, PanelLeftClose, PanelLeftOpen, Tags, TrendingUp, User, UserCircle, Users, Volume2 } from 'lucide-react'
import KpiCard from '../components/common/KpiCard'
import BrandLogo from '../components/layout/BrandLogo'
import TopicManagementPage from './TopicManagementPage'
import ProfilePage from './ProfilePage'
import UserManagementPage from './UserManagementPage'
import VocabularyManagementPage from './VocabularyManagementPage'
import CourseManagementPage from './CourseManagementPage'
import IpaManagementPage from './IpaManagementPage'
import CourseDetailPage from './CourseDetailPage'
import TeacherOverviewPage from './TeacherOverviewPage'
import NotificationCenterPage from './NotificationCenterPage'
import NotificationBell from '../components/layout/NotificationBell'
import StudentManagementPage from './StudentManagementPage'
import ResourceManagementPage from './ResourceManagementPage'
import AssignmentManagementPage from './AssignmentManagementPage'
import SubmissionGradingPage from './SubmissionGradingPage'
import PlacementQuestionManagementPage from './PlacementQuestionManagementPage'
import SpeakingScenarioManagementPage from './SpeakingScenarioManagementPage'
import SkillExerciseManagementPage from './SkillExerciseManagementPage'
import AnnouncementManagementPage from './AnnouncementManagementPage'
import SubscriptionManagementPage from './SubscriptionManagementPage'
import StudentDetailPage from './StudentDetailPage'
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

const COLLAPSED_GROUPS_KEY = 'english-app.sidebar.collapsedGroups'

function readCollapsedGroups(): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(COLLAPSED_GROUPS_KEY) || '[]')
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : []
  } catch {
    return []
  }
}

export default function DashboardPage({ onLogout }: { onLogout: () => void }) {
  const storedRole = localStorage.getItem('english-app.role')
  const role: Role = storedRole === 'ADMIN' || storedRole === 'TEACHER' ? storedRole : 'STUDENT'
  const name = localStorage.getItem('english-app.fullName') || (role === 'ADMIN' ? 'Quản trị viên' : 'Giáo viên')

  // Hiện đầy đủ sidebar khi người dùng vừa vào dashboard.
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const brandSubtitle = role === 'ADMIN' ? 'Admin Console' : 'Teacher Studio'
  const [collapsedGroups, setCollapsedGroups] = useState<string[]>(readCollapsedGroups)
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
        { key: 'topics', label: 'Chủ đề từ vựng', icon: <Tags size={15} />, apiPath: '/api/v1/topic' },
        { key: 'vocabularies', label: 'Kho từ vựng', icon: <BookMarked size={15} />, apiPath: '/api/v1/admin/vocabularies' },
        { key: 'questions', label: 'Ngân hàng câu hỏi', icon: <CircleHelp size={15} />, apiPath: '/api/v1/admin/questions' },
        { key: 'skill-exercises', label: 'Bài luyện kỹ năng', icon: <BookOpen size={15} />, apiPath: '/api/v1/admin/skill-exercises' },
        { key: 'ipa', label: 'Bảng âm phát âm IPA', icon: <Volume2 size={15} />, apiPath: '/api/v1/admin/ipa' },
        { key: 'speaking', label: 'Kịch bản luyện nói AI', icon: <MessageSquare size={15} />, apiPath: '/api/v1/speaking-scenarios' },
      ],
    },
    {
      title: 'QUẢN TRỊ HỆ THỐNG',
      items: [
        { key: 'users', label: 'Quản lý người dùng', icon: <Users size={15} />, apiPath: '/api/v1/admin/users' },
        { key: 'subscriptions', label: 'Gói cước & Đăng ký', icon: <CreditCard size={15} />, apiPath: '/api/v1/subscription-plans' },
        { key: 'announcements', label: 'Thông báo & nhắc nhở', icon: <Megaphone size={15} />, apiPath: '/api/v1/notifications/announcements' },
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
        { key: 'skill-exercises', label: 'Bài luyện kỹ năng', icon: <BookOpen size={15} />, apiPath: '/api/v1/admin/skill-exercises' },
        { key: 'announcements', label: 'Thông báo & nhắc nhở', icon: <Megaphone size={15} />, apiPath: '/api/v1/notifications/announcements' },
      ],
    },
    {
      title: 'LUYỆN NÓI AI',
      items: [
        { key: 'speaking', label: 'Kịch bản luyện nói AI', icon: <MessageSquare size={15} />, apiPath: '/api/v1/speaking-scenarios' },
      ],
    },
    {
      title: 'KHO HỌC LIỆU HỆ THỐNG',
      items: [
        { key: 'topics', label: 'Kho chủ đề từ vựng', icon: <Tags size={15} />, apiPath: '/api/v1/topic' },
        { key: 'vocabularies', label: 'Kho từ vựng', icon: <BookMarked size={15} />, apiPath: '/api/v1/vocabulary' },
        { key: 'ipa', label: 'Chuẩn âm IPA', icon: <Volume2 size={15} />, apiPath: '/api/v1/ipa/phonemes' },
      ],
    },
  ]

  const navGroups = role === 'ADMIN' ? adminNavGroups : teacherNavGroups
  const allItems = navGroups.flatMap(group => group.items)
  // /courses/:id is the read-only course detail page; create/edit happen in a popup on the list.
  const courseRouteMatch = location.pathname.match(/^\/courses\/(\d+)\/?$/)
  const courseRoute = courseRouteMatch ? { id: Number(courseRouteMatch[1]) } : null
  // /students/:courseId/:studentId is a student's detail page inside the course.
  const studentRouteMatch = location.pathname.match(/^\/students\/(\d+)\/(\d+)\/?$/)
  const studentRoute = studentRouteMatch ? { courseId: Number(studentRouteMatch[1]), studentId: Number(studentRouteMatch[2]) } : null
  // /users/:studentId/learning is an admin's view of any student's learning, in a class or not.
  const learnerRouteMatch = role === 'ADMIN' ? location.pathname.match(/^\/users\/(\d+)\/learning\/?$/) : null
  const learnerRoute = learnerRouteMatch ? { studentId: Number(learnerRouteMatch[1]) } : null
  const requestedPage = location.pathname.replace(/^\/+|\/+$/g, '') || 'dashboard'
  const active = studentRoute ? 'students' : learnerRoute ? 'users' : courseRoute ? (role === 'TEACHER' ? 'my_courses' : 'courses') : (role === 'TEACHER' && requestedPage === 'courses' ? 'my_courses' : allItems.some(item => item.key === requestedPage) || requestedPage === 'profile' || requestedPage === 'notifications'
    ? requestedPage
    : 'dashboard')
  const setActive = (page: string) => navigate(`/${page}`)
  const toggleGroup = (title: string) => setCollapsedGroups(current => {
    const next = current.includes(title) ? current.filter(item => item !== title) : [...current, title]
    try { localStorage.setItem(COLLAPSED_GROUPS_KEY, JSON.stringify(next)) } catch { /* storage unavailable: keep in-memory state */ }
    return next
  })
  const currentItem = allItems.find(item => item.key === active) || (active === 'profile' ? { key: 'profile', label: 'Thông tin cá nhân', icon: <User size={15} /> } : active === 'notifications' ? { key: 'notifications', label: 'Thông báo', icon: <Bell size={15} /> } : allItems[0])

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
          {sidebarCollapsed ? (
            <button type="button" className="admin-brand-toggle" onClick={() => setSidebarCollapsed(false)} aria-label="Mở rộng sidebar" title="Mở rộng sidebar">
              <BrandLogo compact subtitle={brandSubtitle} />
            </button>
          ) : (
            <BrandLogo subtitle={brandSubtitle} />
          )}
          <button
            className="sidebar-collapse-btn"
            onClick={() => setSidebarCollapsed(prev => !prev)}
            aria-label={sidebarCollapsed ? 'Mở rộng sidebar' : 'Thu gọn sidebar'}
            title={sidebarCollapsed ? 'Mở rộng sidebar' : 'Thu gọn sidebar'}
          >
            {sidebarCollapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
          </button>
        </div>

        <nav className="admin-sidebar-nav scroll-area scroll-area--vertical scroll-area--dark">
          {navGroups.map(group => {
            const groupId = `nav-group-${group.title}`
            // Icon-only sidebar has no group titles, so every item stays visible there.
            const groupCollapsed = !sidebarCollapsed && collapsedGroups.includes(group.title)
            const visibleItems = groupCollapsed ? group.items.filter(item => item.key === active) : group.items
            return (
            <div key={group.title} className={`nav-group ${groupCollapsed ? 'is-collapsed' : ''}`}>
              <button
                type="button"
                className="nav-group-title"
                aria-expanded={!groupCollapsed}
                aria-controls={groupId}
                onClick={() => toggleGroup(group.title)}
              >
                <span>{group.title}</span>
                <ChevronDown size={14} className="nav-group-chevron" aria-hidden="true" />
              </button>
              <div id={groupId} className="nav-group-items">
              {visibleItems.map(item => (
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
            </div>
            )
          })}
        </nav>
      </aside>

      {/* Vùng Nội dung Chính */}
      <section className="admin-main">
        {/* Topbar Header */}
        <header className="admin-topbar">
          <h1 className="topbar-page-title">{studentRoute || learnerRoute ? 'Hồ sơ học viên' : currentItem.label}</h1>

          <div className="topbar-actions">
            {/* Component chuyển đổi vai trò dùng chung, không CSS inline */}
            <NotificationBell />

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
          {studentRoute ? (
            <StudentDetailPage key={location.pathname} courseId={studentRoute.courseId} studentId={studentRoute.studentId} role={role === 'ADMIN' ? 'ADMIN' : 'TEACHER'} />
          ) : learnerRoute ? (
            <StudentDetailPage key={location.pathname} studentId={learnerRoute.studentId} role="ADMIN" />
          ) : courseRoute ? (
            <CourseDetailPage key={location.pathname} courseId={courseRoute.id} />
          ) : active === 'dashboard' ? (
            role === 'TEACHER' ? <TeacherOverviewPage /> : <HomeContent role={role} onNavigate={setActive} />
          ) : active === 'topics' ? (
            <TopicManagementPage canManage={role === 'ADMIN'} />
          ) : active === 'vocabularies' ? (
            <VocabularyManagementPage canManage={role === 'ADMIN' || role === 'TEACHER'} />
          ) : active === 'users' ? (
            <UserManagementPage canManage={role === 'ADMIN'} />
          ) : active === 'notifications' ? (
            <NotificationCenterPage />
          ) : active === 'profile' ? (
            <ProfilePage />
          ) : active === 'ipa' ? (
            <IpaManagementPage canManage={role === 'ADMIN'} />
          ) : active === 'courses' || active === 'my_courses' ? (
            <CourseManagementPage role={role === 'ADMIN' ? 'ADMIN' : 'TEACHER'} />
          ) : active === 'students' ? (
            <StudentManagementPage role={role === 'ADMIN' ? 'ADMIN' : 'TEACHER'} />
          ) : active === 'resources' ? (
            <ResourceManagementPage role={role === 'ADMIN' ? 'ADMIN' : 'TEACHER'} />
          ) : active === 'assignments' && role === 'TEACHER' ? (
            <AssignmentManagementPage />
          ) : active === 'submissions' && role === 'TEACHER' ? (
            <SubmissionGradingPage />
          ) : active === 'questions' ? (
            <PlacementQuestionManagementPage canManage={role === 'ADMIN'} onNavigate={setActive} />
          ) : active === 'subscriptions' && role === 'ADMIN' ? (
            <SubscriptionManagementPage />
          ) : active === 'announcements' ? (
            <AnnouncementManagementPage isAdmin={role === 'ADMIN'} />
          ) : active === 'skill-exercises' ? (
            <SkillExerciseManagementPage isAdmin={role === 'ADMIN'} />
          ) : active === 'speaking' ? (
            <SpeakingScenarioManagementPage canManage={role === 'ADMIN' || role === 'TEACHER'} canDelete={role === 'ADMIN'} onNavigate={setActive} />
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
          icon={<GraduationCap size={18} />}
          label={isAdmin ? 'Khóa học đang hoạt động' : 'Khóa học phụ trách'}
          value={isAdmin ? '24' : '5'}
          sub={isAdmin ? '18 khóa đang mở đăng ký' : '3 lớp đang trong lịch dạy'}
        />
        <KpiCard
          icon={<Users size={18} />}
          label={isAdmin ? 'Tổng người dùng hệ thống' : 'Tổng học viên phụ trách'}
          value={isAdmin ? (userCount !== null ? String(userCount) : '1,280') : '142'}
          sub={isAdmin ? 'Được quản lý trong hệ thống' : 'Sĩ số các lớp hiện tại'}
        />
        <KpiCard
          icon={isAdmin ? <CircleHelp size={18} /> : <FileCheck size={18} />}
          label={isAdmin ? 'Ngân hàng câu hỏi & IPA' : 'Bài tập cần chấm điểm'}
          value={isAdmin ? '850' : '8'}
          sub={isAdmin ? 'Bao gồm CEFR A1 — C2' : 'Cần chấm và nhận xét trong 24h'}
        />
        <KpiCard
          icon={<TrendingUp size={18} />}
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
