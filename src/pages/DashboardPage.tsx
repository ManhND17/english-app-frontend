import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Bell, BookMarked, BookOpen, CheckCircle2, ChevronDown, CircleHelp, CreditCard, FileCheck, FileText, GraduationCap, LayoutDashboard, LogOut, Megaphone, Menu, MessageSquare, PanelLeftClose, PanelLeftOpen, Tags, User, UserCircle, Users, Volume2, NotebookTabs } from 'lucide-react'
import BrandLogo from '../components/layout/BrandLogo'
import NotificationBell from '../components/layout/NotificationBell'
import AdminOverviewPage from './AdminOverviewPage'
import AnnouncementManagementPage from './AnnouncementManagementPage'
import AssignmentManagementPage from './AssignmentManagementPage'
import CourseDetailPage from './CourseDetailPage'
import CourseManagementPage from './CourseManagementPage'
import IpaManagementPage from './IpaManagementPage'
import MaterialDetailPage from './MaterialDetailPage'
import NotificationCenterPage from './NotificationCenterPage'
import PlacementQuestionManagementPage from './PlacementQuestionManagementPage'
import ProfilePage from './ProfilePage'
import ResourceManagementPage from './ResourceManagementPage'
import SkillExerciseManagementPage from './SkillExerciseManagementPage'
import SpeakingScenarioManagementPage from './SpeakingScenarioManagementPage'
import StudentDetailPage from './StudentDetailPage'
import StudentManagementPage from './StudentManagementPage'
import SubmissionGradingPage from './SubmissionGradingPage'
import SubscriptionManagementPage from './SubscriptionManagementPage'
import TeacherOverviewPage from './TeacherOverviewPage'
import LearningLogPage from './LearningLogPage'
import TopicManagementPage from './TopicManagementPage'
import UserManagementPage from './UserManagementPage'
import VocabularyManagementPage from './VocabularyManagementPage'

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

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  /** Phones and small tablets: the sidebar is a drawer over the page, opened from the top bar. */
  const [navOpen, setNavOpen] = useState(false)
  const brandSubtitle = role === 'ADMIN' ? 'Admin Console' : 'Teacher Studio'
  const [collapsedGroups, setCollapsedGroups] = useState<string[]>(readCollapsedGroups)
  const location = useLocation()
  const navigate = useNavigate()
  const accountRef = useRef<HTMLDivElement>(null)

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
        { key: 'learning-log', label: 'Nhật ký học tập', icon: <NotebookTabs size={15} />, apiPath: '/api/v1/teacher/students/learning-log' },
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
  const courseRouteMatch = location.pathname.match(/^\/courses\/(\d+)\/?$/)
  const courseRoute = courseRouteMatch ? { id: Number(courseRouteMatch[1]) } : null
  const studentRouteMatch = location.pathname.match(/^\/students\/(\d+)\/(\d+)\/?$/)
  const studentRoute = studentRouteMatch ? { courseId: Number(studentRouteMatch[1]), studentId: Number(studentRouteMatch[2]) } : null
  const learnerRouteMatch = role === 'ADMIN' ? location.pathname.match(/^\/users\/(\d+)\/learning\/?$/) : null
  const learnerRoute = learnerRouteMatch ? { studentId: Number(learnerRouteMatch[1]) } : null
  const materialRouteMatch = location.pathname.match(/^\/resources\/(\d+)\/materials\/(\d+)\/?$/)
  const materialRoute = materialRouteMatch ? { courseId: Number(materialRouteMatch[1]), materialId: Number(materialRouteMatch[2]) } : null
  const requestedPage = location.pathname.replace(/^\/+|\/+$/g, '') || 'dashboard'
  const active = materialRoute
    ? 'resources'
    : studentRoute
    ? 'students'
    : learnerRoute
      ? 'users'
      : courseRoute
        ? (role === 'TEACHER' ? 'my_courses' : 'courses')
        : (role === 'TEACHER' && requestedPage === 'courses'
            ? 'my_courses'
            : allItems.some(item => item.key === requestedPage) || requestedPage === 'profile' || requestedPage === 'notifications'
              ? requestedPage
              : 'dashboard')

  const setActive = (page: string) => navigate(`/${page}`)

  const toggleGroup = (title: string) => setCollapsedGroups(current => {
    const next = current.includes(title) ? current.filter(item => item !== title) : [...current, title]
    try {
      localStorage.setItem(COLLAPSED_GROUPS_KEY, JSON.stringify(next))
    } catch {
      // Storage unavailable: keep in-memory state.
    }
    return next
  })

  const currentItem = allItems.find(item => item.key === active)
    || (active === 'profile'
      ? { key: 'profile', label: 'Thông tin cá nhân', icon: <User size={15} /> }
      : active === 'notifications'
        ? { key: 'notifications', label: 'Thông báo', icon: <Bell size={15} /> }
        : allItems[0])

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (accountRef.current && !accountRef.current.contains(event.target as Node)) {
        setAccountOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    return () => document.removeEventListener('mousedown', handleOutsideClick)
  }, [])

  // A menu item closes the drawer (even the page already open); so do Escape and the backdrop.
  useEffect(() => {
    if (!navOpen) return
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') setNavOpen(false) }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [navOpen])

  return (
    <main className="admin-shell">
      {navOpen && <div className="admin-nav-backdrop" aria-hidden="true" onClick={() => setNavOpen(false)} />}
      <aside className={`admin-sidebar ${sidebarCollapsed ? 'collapsed' : ''} ${navOpen ? 'is-open' : ''}`}>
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
                      onClick={() => { setActive(item.key); setNavOpen(false) }}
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

      <section className="admin-main">
        <header className="admin-topbar">
          <div className="topbar-start">
            <button type="button" className="topbar-menu-btn" aria-label="Mở menu" aria-expanded={navOpen} onClick={() => setNavOpen(true)}>
              <Menu size={18} />
            </button>
            <h1 className="topbar-page-title">{studentRoute || learnerRoute ? 'Hồ sơ học viên' : materialRoute ? 'Xem tài liệu' : currentItem.label}</h1>
          </div>

          <div className="topbar-actions">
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

        <div className="admin-body">
          {materialRoute ? (
            <MaterialDetailPage key={location.pathname} courseId={materialRoute.courseId} materialId={materialRoute.materialId} />
          ) : studentRoute ? (
            <StudentDetailPage key={location.pathname} courseId={studentRoute.courseId} studentId={studentRoute.studentId} role={role === 'ADMIN' ? 'ADMIN' : 'TEACHER'} />
          ) : learnerRoute ? (
            <StudentDetailPage key={location.pathname} studentId={learnerRoute.studentId} role="ADMIN" />
          ) : courseRoute ? (
            <CourseDetailPage key={location.pathname} courseId={courseRoute.id} />
          ) : active === 'dashboard' ? (
            role === 'TEACHER' ? <TeacherOverviewPage /> : <AdminOverviewPage onNavigate={setActive} />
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
          ) : active === 'learning-log' && role === 'TEACHER' ? (
            <LearningLogPage />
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
