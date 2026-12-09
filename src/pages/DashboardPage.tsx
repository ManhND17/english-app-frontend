import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Bell, BookMarked, BookOpen, Bot, CalendarDays, ChevronDown, CircleHelp, ClipboardCheck, CreditCard, FileUp, GraduationCap, History, LayoutDashboard, Library, LogOut, Megaphone, Menu, MessageSquare, PanelLeftClose, PanelLeftOpen, ShieldCheck, SlidersHorizontal, Tags, Trophy, User, UserCircle, Users, Volume2 } from 'lucide-react'
import BrandLogo from '../components/layout/BrandLogo'
import NotificationBell from '../components/layout/NotificationBell'
import AdminOverviewPage from './AdminOverviewPage'
import AdminTeachingSchedulePage from './AdminTeachingSchedulePage'
import AnnouncementManagementPage from './AnnouncementManagementPage'
import AuditLogPage from './AuditLogPage'
import ChatPage from './ChatPage'
import CourseCreatePage from './CourseCreatePage'
import CourseDetailPage from './CourseDetailPage'
import CourseManagementPage from './CourseManagementPage'
import EnrollmentRequestsPage from './EnrollmentRequestsPage'
import IpaManagementPage from './IpaManagementPage'
import LeaderboardPage from './LeaderboardPage'
import MaterialDetailPage from './MaterialDetailPage'
import NotificationCenterPage from './NotificationCenterPage'
import PlacementQuestionManagementPage from './PlacementQuestionManagementPage'
import ProfilePage from './ProfilePage'
import SkillExerciseManagementPage from './SkillExerciseManagementPage'
import SpeakingScenarioManagementPage from './SpeakingScenarioManagementPage'
import StudentDetailPage from './StudentDetailPage'
import SubscriptionManagementPage from './SubscriptionManagementPage'
import SystemSettingsPage from './SystemSettingsPage'
import TeacherOverviewPage from './TeacherOverviewPage'
import TeachingSchedulePage from './TeachingSchedulePage'
import TopicManagementPage from './TopicManagementPage'
import TutorPage from './TutorPage'
import UserManagementPage from './UserManagementPage'
import VocabularyManagementPage from './VocabularyManagementPage'
import VocabularyReviewPage from './VocabularyReviewPage'
import VocabularyImportPage from './VocabularyImportPage'
import ContentSourcesPage from './ContentSourcesPage'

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
        // Học viên, lộ trình và tài liệu của một khóa học nằm trong trang chi tiết khóa học.
        { key: 'courses', label: 'Khóa học', icon: <GraduationCap size={15} />, apiPath: '/api/v1/admin/courses' },
        { key: 'schedule', label: 'Lịch giảng dạy', icon: <CalendarDays size={15} />, apiPath: '/api/v1/admin/teaching-schedule' },
        { key: 'enrollment-requests', label: 'Xét duyệt vào khóa học', icon: <ClipboardCheck size={15} />, apiPath: '/api/v1/admin/enrollment-requests' },
        { key: 'chat', label: 'Tin nhắn', icon: <MessageSquare size={15} />, apiPath: '/api/v1/chat' },
        { key: 'tutor', label: 'Gia sư AI', icon: <Bot size={15} />, apiPath: '/api/v1/tutor' },
        { key: 'leaderboard', label: 'Bảng xếp hạng', icon: <Trophy size={15} />, apiPath: '/api/v1/admin/leaderboards/global' },
      ],
    },
    {
      title: 'HỌC LIỆU & AI',
      items: [
        { key: 'topics', label: 'Chủ đề từ vựng', icon: <Tags size={15} />, apiPath: '/api/v1/topic' },
        { key: 'vocabularies', label: 'Kho từ vựng', icon: <BookMarked size={15} />, apiPath: '/api/v1/admin/vocabularies' },
        { key: 'vocabulary-review', label: 'Duyệt từ vựng', icon: <ShieldCheck size={15} />, apiPath: '/api/v1/admin/vocabularies/bulk-review' },
        { key: 'vocabulary-imports', label: 'Nhập từ vựng', icon: <FileUp size={15} />, apiPath: '/api/v1/admin/vocabulary-imports' },
        { key: 'questions', label: 'Ngân hàng câu hỏi', icon: <CircleHelp size={15} />, apiPath: '/api/v1/admin/questions' },
        { key: 'skill-exercises', label: 'Bài luyện kỹ năng', icon: <BookOpen size={15} />, apiPath: '/api/v1/admin/skill-exercises' },
        { key: 'ipa', label: 'Bảng âm phát âm IPA', icon: <Volume2 size={15} />, apiPath: '/api/v1/admin/ipa' },
        { key: 'speaking', label: 'Kịch bản luyện nói AI', icon: <MessageSquare size={15} />, apiPath: '/api/v1/speaking-scenarios' },
        { key: 'content-sources', label: 'Nguồn học liệu', icon: <Library size={15} />, apiPath: '/api/v1/content-sources' },
      ],
    },
    {
      title: 'QUẢN TRỊ HỆ THỐNG',
      items: [
        { key: 'users', label: 'Quản lý người dùng', icon: <Users size={15} />, apiPath: '/api/v1/admin/users' },
        { key: 'subscriptions', label: 'Gói cước & Đăng ký', icon: <CreditCard size={15} />, apiPath: '/api/v1/subscription-plans' },
        { key: 'announcements', label: 'Thông báo & nhắc nhở', icon: <Megaphone size={15} />, apiPath: '/api/v1/notifications/announcements' },
        { key: 'settings', label: 'Cấu hình hệ thống', icon: <SlidersHorizontal size={15} />, apiPath: '/api/v1/admin/settings' },
        { key: 'audit-logs', label: 'Nhật ký quản trị', icon: <History size={15} />, apiPath: '/api/v1/admin/audit-logs' },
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
      title: 'GIẢNG DẠY',
      items: [
        // Học viên, lộ trình, tài liệu, bài tập, chấm điểm và nhật ký của một khóa học nằm trong trang chi tiết khóa học.
        { key: 'my_courses', label: 'Khóa học của tôi', icon: <GraduationCap size={15} />, apiPath: '/api/v1/teacher/courses' },
        { key: 'schedule', label: 'Lịch giảng dạy', icon: <CalendarDays size={15} />, apiPath: '/api/v1/teacher/dashboard/schedule' },
        { key: 'announcements', label: 'Thông báo & nhắc nhở', icon: <Megaphone size={15} />, apiPath: '/api/v1/notifications/announcements' },
        { key: 'leaderboard', label: 'Bảng xếp hạng', icon: <Trophy size={15} />, apiPath: '/api/v1/leaderboards/global' },
      ],
    },
    {
      title: 'TRAO ĐỔI',
      items: [
        { key: 'chat', label: 'Tin nhắn', icon: <MessageSquare size={15} />, apiPath: '/api/v1/chat' },
        { key: 'tutor', label: 'Gia sư AI', icon: <Bot size={15} />, apiPath: '/api/v1/tutor' },
      ],
    },
    {
      // Cùng tên và thứ tự mục với menu admin; giáo viên chỉ sửa được học liệu do mình tạo.
      title: 'HỌC LIỆU & AI',
      items: [
        { key: 'topics', label: 'Chủ đề từ vựng', icon: <Tags size={15} />, apiPath: '/api/v1/topic' },
        { key: 'vocabularies', label: 'Kho từ vựng', icon: <BookMarked size={15} />, apiPath: '/api/v1/vocabulary' },
        { key: 'skill-exercises', label: 'Bài luyện kỹ năng', icon: <BookOpen size={15} />, apiPath: '/api/v1/admin/skill-exercises' },
        { key: 'ipa', label: 'Bảng âm phát âm IPA', icon: <Volume2 size={15} />, apiPath: '/api/v1/ipa/phonemes' },
        { key: 'speaking', label: 'Kịch bản luyện nói AI', icon: <MessageSquare size={15} />, apiPath: '/api/v1/speaking-scenarios' },
        { key: 'content-sources', label: 'Nguồn học liệu', icon: <Library size={15} />, apiPath: '/api/v1/content-sources' },
      ],
    },
  ]

  const navGroups = role === 'ADMIN' ? adminNavGroups : teacherNavGroups
  const allItems = navGroups.flatMap(group => group.items)
  const courseNewRoute = role === 'ADMIN' && /^\/courses\/new\/?$/.test(location.pathname)
  const courseRouteMatch = location.pathname.match(/^\/courses\/(\d+)(?:\/([a-z-]+))?\/?$/)
  const courseRoute = courseRouteMatch ? { id: Number(courseRouteMatch[1]), tab: courseRouteMatch[2] } : null
  const studentRouteMatch = location.pathname.match(/^\/students\/(\d+)\/(\d+)\/?$/)
  const studentRoute = studentRouteMatch ? { courseId: Number(studentRouteMatch[1]), studentId: Number(studentRouteMatch[2]) } : null
  const learnerRouteMatch = role === 'ADMIN' ? location.pathname.match(/^\/users\/(\d+)\/learning\/?$/) : null
  const learnerRoute = learnerRouteMatch ? { studentId: Number(learnerRouteMatch[1]) } : null
  const materialRouteMatch = location.pathname.match(/^\/resources\/(\d+)\/materials\/(\d+)\/?$/)
  const materialRoute = materialRouteMatch ? { courseId: Number(materialRouteMatch[1]), materialId: Number(materialRouteMatch[2]) } : null
  const requestedPage = location.pathname.replace(/^\/+|\/+$/g, '') || 'dashboard'
  const coursesKey = role === 'TEACHER' ? 'my_courses' : 'courses'
  const active = materialRoute || studentRoute
    ? coursesKey
    : learnerRoute
      ? 'users'
      : courseRoute || courseNewRoute
        ? coursesKey
        : (role === 'TEACHER' && requestedPage === 'courses'
            ? 'my_courses'
            : allItems.some(item => item.key === requestedPage) || requestedPage === 'profile' || requestedPage === 'notifications'
              ? requestedPage
              : 'dashboard')

  const setActive = (page: string) => navigate(`/${page}`)

  // Old per-page links (/students?courseId=…, /resources?courseId=…&tab=…, /assignments?courseId=…, /submissions?courseId=…) now open the
  // matching tab of the course page; without a course they open the course list.
  useEffect(() => {
    if (requestedPage === 'submissions') {
      const params = new URLSearchParams(location.search)
      const courseId = Number(params.get('courseId'))
      const assignmentId = params.get('assignmentId')
      const submissionId = params.get('submissionId')
      if (courseId) {
        const query = new URLSearchParams()
        if (assignmentId) query.set('assignmentId', assignmentId)
        if (submissionId) query.set('submissionId', submissionId)
        const q = query.toString() ? `?${query.toString()}` : ''
        navigate(`/courses/${courseId}/grading${q}`, { replace: true })
      } else {
        navigate(`/${role === 'TEACHER' ? 'my_courses' : 'courses'}`, { replace: true })
      }
      return
    }
    const legacyTab: Record<string, string> = { students: 'students', resources: 'syllabus', assignments: 'assignments', 'learning-log': 'activity' }
    const tab = legacyTab[requestedPage]
    if (!tab) return
    const params = new URLSearchParams(location.search)
    const courseId = Number(params.get('courseId'))
    const resolved = requestedPage === 'resources' && params.get('tab') === 'materials' ? 'materials' : tab
    navigate(courseId ? `/courses/${courseId}/${resolved}` : `/${role === 'TEACHER' ? 'my_courses' : 'courses'}`, { replace: true })
  }, [location.search, navigate, requestedPage, role])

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

        <div className={`admin-body ${(active === 'chat' || active === 'tutor') && !materialRoute && !studentRoute && !learnerRoute && !courseNewRoute && !courseRoute ? 'admin-body--fixed' : ''}`}>
          {materialRoute ? (
            <MaterialDetailPage key={location.pathname} courseId={materialRoute.courseId} materialId={materialRoute.materialId} role={role === 'ADMIN' ? 'ADMIN' : 'TEACHER'} />
          ) : studentRoute ? (
            <StudentDetailPage key={location.pathname} courseId={studentRoute.courseId} studentId={studentRoute.studentId} role={role === 'ADMIN' ? 'ADMIN' : 'TEACHER'} />
          ) : learnerRoute ? (
            <StudentDetailPage key={location.pathname} studentId={learnerRoute.studentId} role="ADMIN" />
          ) : courseNewRoute ? (
            <CourseCreatePage />
          ) : courseRoute ? (
            <CourseDetailPage key={courseRoute.id} courseId={courseRoute.id} tab={courseRoute.tab} role={role === 'ADMIN' ? 'ADMIN' : 'TEACHER'} />
          ) : active === 'dashboard' ? (
            role === 'TEACHER' ? <TeacherOverviewPage /> : <AdminOverviewPage onNavigate={setActive} />
          ) : active === 'schedule' ? (
            role === 'TEACHER' ? <TeachingSchedulePage /> : <AdminTeachingSchedulePage />
          ) : active === 'topics' ? (
            <TopicManagementPage canManage={role === 'ADMIN'} />
          ) : active === 'vocabularies' ? (
            <VocabularyManagementPage canManage={role === 'ADMIN' || role === 'TEACHER'} isAdmin={role === 'ADMIN'} />
          ) : active === 'vocabulary-review' && role === 'ADMIN' ? (
            <VocabularyReviewPage />
          ) : active === 'vocabulary-imports' && role === 'ADMIN' ? (
            <VocabularyImportPage />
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
          ) : active === 'chat' ? (
            <ChatPage />
          ) : active === 'tutor' ? (
            <TutorPage />
          ) : active === 'enrollment-requests' && role === 'ADMIN' ? (
            <EnrollmentRequestsPage />
          ) : active === 'questions' ? (
            <PlacementQuestionManagementPage canManage={role === 'ADMIN'} onNavigate={setActive} />
          ) : active === 'leaderboard' ? (
            <LeaderboardPage role={role === 'ADMIN' ? 'ADMIN' : 'TEACHER'} />
          ) : active === 'subscriptions' && role === 'ADMIN' ? (
            <SubscriptionManagementPage />
          ) : active === 'settings' && role === 'ADMIN' ? (
            <SystemSettingsPage />
          ) : active === 'audit-logs' && role === 'ADMIN' ? (
            <AuditLogPage />
          ) : active === 'announcements' ? (
            <AnnouncementManagementPage isAdmin={role === 'ADMIN'} />
          ) : active === 'skill-exercises' ? (
            <SkillExerciseManagementPage isAdmin={role === 'ADMIN'} />
          ) : active === 'content-sources' ? (
            <ContentSourcesPage />
          ) : active === 'speaking' ? (
            <SpeakingScenarioManagementPage canManage={role === 'ADMIN' || role === 'TEACHER'} isAdmin={role === 'ADMIN'} onNavigate={setActive} />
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
