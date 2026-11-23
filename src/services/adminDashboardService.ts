import { coursePhase, type CoursePhase } from '../components/courses/courseDisplay'
import type {
  AdminSubscription,
  Announcement,
  CefrLevel,
  Course,
  PlanName,
  QuestionBankStats,
  SubscriptionPlan,
  SubscriptionSource,
  Topic,
  UserProfile,
} from '../types'
import { adminService } from './adminService'
import { courseService } from './courseService'
import { ipaService } from './ipaService'
import { announcementService } from './notificationService'
import { placementQuestionService } from './placementQuestionService'
import { skillExerciseService } from './skillExerciseService'
import { speakingService } from './speakingService'
import { adminSubscriptionService, subscriptionPlanService } from './subscriptionPlanService'
import { topicService } from './topicService'
import { vocabularyService } from './vocabularyService'

export const CEFR_ORDER: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']

export interface DailySeriesPoint {
  date: string
  count: number
  secondaryValue: number
}

export type AlertSeverity = 'critical' | 'warning' | 'info'

export interface OperationalAlert {
  id: string
  severity: AlertSeverity
  badge: string
  title: string
  description: string
  actionLabel: string
  targetPage: string
}

export type SystemEventType = 'USER_JOINED' | 'SUBSCRIPTION_ACTIVE' | 'COURSE_CREATED' | 'ANNOUNCEMENT_SENT'

export interface SystemFeedEvent {
  id: string
  type: SystemEventType
  actor: string
  summary: string
  meta: string
  occurredAt: string
  targetPage: string
}

export interface TeacherWorkloadItem {
  teacherId: number
  fullName: string
  email: string
  activeCourses: number
  totalCourses: number
}

export interface AdminDashboardData {
  fetchedAt: string
  connectedModules: number
  totalModules: number
  failedModules: number
  users: {
    total: number
    students: number
    teachers: number
    admins: number
    activeRate: number
    lockedInSample: number
    dailySignups: DailySeriesPoint[]
  }
  courses: {
    total: number
    active: number
    paused: number
    assignedRate: number
    unassignedActive: Course[]
    unscheduledActive: Course[]
    byPhase: Record<CoursePhase, number>
    byCefr: Record<CefrLevel, number>
    byPlan: Record<PlanName, number>
    featured: Course[]
    teacherWorkloads: TeacherWorkloadItem[]
  }
  subscriptions: {
    activePaidLearners: number
    basicLearners: number
    premiumLearners: number
    proMaxLearners: number
    endingSoon: number
    endingSoonDays: number
    startedThisMonth: number
    pendingPaymentCount: number
    estimatedActiveRevenue: number
    bySource: Record<SubscriptionSource, number>
    dailySubscriptions: DailySeriesPoint[]
    plans: SubscriptionPlan[]
  }
  content: {
    vocabularyTotal: number
    topicsTotal: number
    topicsActive: number
    emptyTopicsCount: number
    topTopics: Topic[]
    questionBank: QuestionBankStats | null
    questionsActive: number
    questionsTotal: number
    emptyMatrixCells: number
    sparseMatrixCells: number
    exercisesTotal: number
    exercisesPublished: number
    exercisesDraft: number
    speakingTotal: number
    speakingActive: number
    speakingByCefr: Record<CefrLevel, number>
    ipaTotal: number
    ipaBreakdown: { monophthongs: number; diphthongs: number; consonants: number }
    announcementsTotal: number
  }
  alerts: OperationalAlert[]
  feed: SystemFeedEvent[]
}

const TREND_DAYS = 14

function toLocalDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function extractDateKey(isoOrDate?: string | null): string | null {
  if (!isoOrDate) return null
  if (/^\d{4}-\d{2}-\d{2}$/.test(isoOrDate)) return isoOrDate
  const parsed = new Date(isoOrDate)
  if (Number.isNaN(parsed.getTime())) return null
  return toLocalDateKey(parsed)
}

function buildDailySeries<T>(
  items: T[],
  days: number,
  getDate: (item: T) => string | null | undefined,
  getSecondary?: (item: T) => number
): DailySeriesPoint[] {
  const now = new Date()
  const buckets = new Map<string, DailySeriesPoint>()
  for (let i = days - 1; i >= 0; i--) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i)
    const key = toLocalDateKey(day)
    buckets.set(key, { date: key, count: 0, secondaryValue: 0 })
  }
  for (const item of items) {
    const key = extractDateKey(getDate(item))
    if (!key) continue
    const bucket = buckets.get(key)
    if (bucket) {
      bucket.count += 1
      bucket.secondaryValue += getSecondary ? getSecondary(item) : 0
    }
  }
  return Array.from(buckets.values())
}

function emptyCefrMap(): Record<CefrLevel, number> {
  return { A1: 0, A2: 0, B1: 0, B2: 0, C1: 0, C2: 0 }
}

export async function loadAdminDashboard(): Promise<AdminDashboardData> {
  const results = await Promise.allSettled([
    Promise.all([
      adminService.listUsers({ page: 0, size: 60 }),
      adminService.listUsers({ role: 'STUDENT', size: 1 }),
      adminService.listUsers({ role: 'TEACHER', size: 1 }),
      adminService.listUsers({ role: 'ADMIN', size: 1 }),
    ]),
    courseService.listForAdmin({ page: 0, size: 100 }),
    Promise.all([
      adminSubscriptionService.summary(),
      subscriptionPlanService.list(),
      adminSubscriptionService.list({ page: 0, size: 100 }),
    ]),
    placementQuestionService.getStats(),
    Promise.all([
      skillExerciseService.list({ size: 1 }),
      skillExerciseService.list({ size: 1, status: 'PUBLISHED' }),
      skillExerciseService.list({ size: 1, status: 'DRAFT' }),
    ]),
    Promise.all([
      vocabularyService.list({ size: 1 }),
      topicService.list({ page: 0, size: 100 }),
    ]),
    speakingService.getScenarios({ custom: false, page: 0, size: 100 }),
    ipaService.getIpaBoard(),
    announcementService.list({ page: 0, size: 8 }),
  ])

  const totalModules = results.length
  const failedModules = results.filter(r => r.status === 'rejected').length
  const connectedModules = totalModules - failedModules

  const userGroup = results[0].status === 'fulfilled' ? results[0].value : null
  const recentUsers: UserProfile[] = userGroup?.[0].content ?? []
  const totalUsers = userGroup?.[0].totalElements ?? 0
  const studentCount = userGroup?.[1].totalElements ?? 0
  const teacherCount = userGroup?.[2].totalElements ?? 0
  const adminCount = userGroup?.[3].totalElements ?? 0
  const activeInSample = recentUsers.filter(u => u.isActive).length
  const lockedInSample = recentUsers.length - activeInSample
  const activeRate = recentUsers.length > 0 ? Math.round((activeInSample / recentUsers.length) * 100) : 100
  const dailySignups = buildDailySeries(recentUsers, TREND_DAYS, u => u.createdAt)

  const courseGroup = results[1].status === 'fulfilled' ? results[1].value : null
  const courseList: Course[] = courseGroup?.content ?? []
  const totalCourses = courseGroup?.totalElements ?? courseList.length
  const activeCourses = courseList.filter(c => c.isActive)
  const pausedCourses = Math.max(0, courseList.length - activeCourses.length)
  const unassignedActive = activeCourses.filter(c => !c.teacher?.id)
  const unscheduledActive = activeCourses.filter(c => !c.startDate || !c.endDate)
  const assignedCount = activeCourses.length - unassignedActive.length
  const assignedRate = activeCourses.length > 0 ? Math.round((assignedCount / activeCourses.length) * 100) : 100

  const byPhase: Record<CoursePhase, number> = { running: 0, upcoming: 0, finished: 0, unscheduled: 0 }
  const coursesByCefr = emptyCefrMap()
  const coursesByPlan: Record<PlanName, number> = { BASIC: 0, PREMIUM: 0, PRO_MAX: 0 }
  const workloadMap = new Map<number, TeacherWorkloadItem>()

  for (const course of courseList) {
    const phaseInfo = coursePhase(course)
    byPhase[phaseInfo.phase] += 1
    if (course.cefrTarget && course.cefrTarget in coursesByCefr) {
      coursesByCefr[course.cefrTarget] += 1
    }
    const planKey: PlanName = course.requiredPlan ?? 'BASIC'
    coursesByPlan[planKey] = (coursesByPlan[planKey] ?? 0) + 1
    if (course.teacher?.id) {
      const existing = workloadMap.get(course.teacher.id) ?? {
        teacherId: course.teacher.id,
        fullName: course.teacher.fullName,
        email: course.teacher.email,
        activeCourses: 0,
        totalCourses: 0,
      }
      existing.totalCourses += 1
      if (course.isActive) existing.activeCourses += 1
      workloadMap.set(course.teacher.id, existing)
    }
  }

  const teacherWorkloads = Array.from(workloadMap.values())
    .sort((a, b) => b.activeCourses - a.activeCourses || b.totalCourses - a.totalCourses)
    .slice(0, 5)

  const featuredCourses = [...courseList]
    .sort((a, b) => Number(b.isActive) - Number(a.isActive) || (b.id - a.id))
    .slice(0, 5)

  const subGroup = results[2].status === 'fulfilled' ? results[2].value : null
  const subSummary = subGroup?.[0] ?? null
  const plans: SubscriptionPlan[] = [...(subGroup?.[1] ?? [])].sort((a, b) => a.price - b.price)
  // Thanh toán VNPay đã ngừng; các lượt cũ không còn được thống kê.
  const subList: AdminSubscription[] = (subGroup?.[2].content ?? []).filter(sub => sub.source !== 'VNPAY')

  const activePaidLearners = subSummary?.activeLearners ?? subList.filter(s => s.state === 'ACTIVE').length
  const premiumLearners = subSummary?.activeByPlan.PREMIUM ?? subList.filter(s => s.state === 'ACTIVE' && s.plan === 'PREMIUM').length
  const proMaxLearners = subSummary?.activeByPlan.PRO_MAX ?? subList.filter(s => s.state === 'ACTIVE' && s.plan === 'PRO_MAX').length
  const basicLearners = Math.max(0, studentCount - activePaidLearners)
  const endingSoon = subSummary?.endingSoon ?? 0
  const endingSoonDays = subSummary?.endingSoonDays ?? 7
  const startedThisMonth = subSummary?.startedThisMonth ?? 0
  const pendingPaymentCount = subList.filter(s => s.state === 'PENDING_PAYMENT').length

  const priceByPlan = new Map<PlanName, number>(plans.map(p => [p.name, p.price]))
  const activeSubs = subList.filter(s => s.state === 'ACTIVE')
  const estimatedActiveRevenue = activeSubs.length > 0 && activeSubs.length >= activePaidLearners
    ? activeSubs.reduce((sum, s) => sum + (s.planPrice || priceByPlan.get(s.plan) || 0), 0)
    : premiumLearners * (priceByPlan.get('PREMIUM') ?? 0) + proMaxLearners * (priceByPlan.get('PRO_MAX') ?? 0)

  const bySource: Record<SubscriptionSource, number> = { VNPAY: 0, GOOGLE_PLAY: 0, ADMIN: 0 }
  for (const sub of subList) {
    if (sub.source in bySource) {
      bySource[sub.source] += 1
    }
  }

  const dailySubscriptions = buildDailySeries(
    subList,
    TREND_DAYS,
    s => s.createdAt || s.startDate,
    s => s.planPrice || priceByPlan.get(s.plan) || 0
  )

  const questionBank = results[3].status === 'fulfilled' ? results[3].value : null
  const questionsActive = questionBank?.totalActive ?? 0
  const questionsTotal = questionsActive + (questionBank?.totalInactive ?? 0)
  const totalMatrixSlots = CEFR_ORDER.length * 5
  const breakdownCells = questionBank?.breakdown ?? []
  const populatedActiveSlots = breakdownCells.filter(c => c.activeCount > 0).length
  const emptyMatrixCells = questionBank ? Math.max(0, totalMatrixSlots - populatedActiveSlots) : 0
  const sparseMatrixCells = breakdownCells.filter(c => c.activeCount > 0 && c.activeCount < 5).length

  const exerciseGroup = results[4].status === 'fulfilled' ? results[4].value : null
  const exercisesTotal = exerciseGroup?.[0].totalElements ?? 0
  const exercisesPublished = exerciseGroup?.[1].totalElements ?? 0
  const exercisesDraft = exerciseGroup?.[2].totalElements ?? 0

  const vocabGroup = results[5].status === 'fulfilled' ? results[5].value : null
  const vocabularyTotal = vocabGroup?.[0].totalElements ?? 0
  const topicList: Topic[] = vocabGroup?.[1].content ?? []
  const topicsTotal = vocabGroup?.[1].totalElements ?? topicList.length
  const topicsActive = topicList.filter(t => t.isActive).length
  const emptyTopicsCount = topicList.filter(t => t.isActive && (t.vocabularyCount ?? 0) === 0).length
  const topTopics = [...topicList]
    .sort((a, b) => (b.vocabularyCount ?? 0) - (a.vocabularyCount ?? 0))
    .slice(0, 5)

  const speakingPage = results[6].status === 'fulfilled' ? results[6].value : null
  const speakingList = speakingPage?.content ?? []
  const speakingTotal = speakingPage?.totalElements ?? speakingList.length
  const speakingActive = speakingList.filter(s => s.isActive !== false).length
  const speakingByCefr = emptyCefrMap()
  for (const scenario of speakingList) {
    if (scenario.cefrLevel && scenario.cefrLevel in speakingByCefr) {
      speakingByCefr[scenario.cefrLevel] += 1
    }
  }

  const ipaBoard = results[7].status === 'fulfilled' ? results[7].value : null
  const ipaBreakdown = {
    monophthongs: ipaBoard?.monophthongs.length ?? 0,
    diphthongs: ipaBoard?.diphthongs.length ?? 0,
    consonants: ipaBoard?.consonants.length ?? 0,
  }
  const ipaTotal = ipaBreakdown.monophthongs + ipaBreakdown.diphthongs + ipaBreakdown.consonants

  const announcementPage = results[8].status === 'fulfilled' ? results[8].value : null
  const announcementsTotal = announcementPage?.totalElements ?? 0
  const recentAnnouncements: Announcement[] = announcementPage?.content ?? []

  const alerts: OperationalAlert[] = []

  if (unassignedActive.length > 0) {
    alerts.push({
      id: 'unassigned-courses',
      severity: 'critical',
      badge: 'Đào tạo',
      title: `${unassignedActive.length} khóa học đang mở chưa có giáo viên`,
      description: unassignedActive.slice(0, 2).map(c => c.name).join(', '),
      actionLabel: 'Phân công giáo viên',
      targetPage: 'courses',
    })
  }

  if (pendingPaymentCount > 0) {
    alerts.push({
      id: 'pending-payments',
      severity: 'warning',
      badge: 'Thanh toán',
      title: `${pendingPaymentCount} giao dịch gói cước chờ thanh toán`,
      description: 'Kiểm tra trạng thái giao dịch trên Google Play.',
      actionLabel: 'Xem gói cước',
      targetPage: 'subscriptions',
    })
  }

  if (endingSoon > 0) {
    alerts.push({
      id: 'expiring-subs',
      severity: 'warning',
      badge: 'Gia hạn',
      title: `${endingSoon} thuê bao trả phí sắp hết hạn trong ${endingSoonDays} ngày`,
      description: 'Chủ động gửi thông báo ưu đãi gia hạn cho nhóm học viên VIP.',
      actionLabel: 'Quản lý thuê bao',
      targetPage: 'subscriptions',
    })
  }

  if (exercisesDraft > 0) {
    alerts.push({
      id: 'draft-exercises',
      severity: 'info',
      badge: 'Học liệu',
      title: `${exercisesDraft} bài luyện kỹ năng đang ở trạng thái bản nháp`,
      description: 'Rà soát nội dung và xuất bản để giáo viên giao bài cho khóa học.',
      actionLabel: 'Duyệt xuất bản',
      targetPage: 'skill-exercises',
    })
  }

  if (emptyMatrixCells > 0) {
    alerts.push({
      id: 'question-gaps',
      severity: 'warning',
      badge: 'Placement Test',
      title: `${emptyMatrixCells} ô ma trận CEFR × Kỹ năng chưa có câu hỏi active`,
      description: sparseMatrixCells > 0
        ? `Thêm ${sparseMatrixCells} ô có dưới 5 câu hỏi cần bổ sung để đề thi phân hóa tốt hơn.`
        : 'Bổ sung ngân hàng câu hỏi để đảm bảo độ phủ đánh giá năng lực đầu vào.',
      actionLabel: 'Bổ sung câu hỏi',
      targetPage: 'questions',
    })
  }

  if (unscheduledActive.length > 0) {
    alerts.push({
      id: 'unscheduled-courses',
      severity: 'info',
      badge: 'Lịch học',
      title: `${unscheduledActive.length} khóa học chưa thiết lập khung ngày khai giảng`,
      description: unscheduledActive.slice(0, 2).map(c => c.name).join(', '),
      actionLabel: 'Cập nhật lịch',
      targetPage: 'courses',
    })
  }

  if (emptyTopicsCount > 0) {
    alerts.push({
      id: 'empty-topics',
      severity: 'info',
      badge: 'Từ vựng',
      title: `${emptyTopicsCount} chủ đề đang mở nhưng chưa có từ vựng`,
      description: 'Khởi tạo từ vựng bằng AI hoặc nhập thủ công cho các chủ đề trống.',
      actionLabel: 'Quản lý chủ đề',
      targetPage: 'topics',
    })
  }

  const rawEvents: SystemFeedEvent[] = []

  for (const user of recentUsers.slice(0, 6)) {
    if (!user.createdAt) continue
    const roleLabel = user.role === 'TEACHER' ? 'Giáo viên' : user.role === 'ADMIN' ? 'Quản trị viên' : 'Học viên'
    rawEvents.push({
      id: `user-${user.id}`,
      type: 'USER_JOINED',
      actor: user.fullName || user.email,
      summary: `đã đăng ký tài khoản ${roleLabel}`,
      meta: user.email,
      occurredAt: user.createdAt,
      targetPage: 'users',
    })
  }

  for (const sub of subList.slice(0, 6)) {
    const timestamp = sub.createdAt || sub.startDate
    if (!timestamp) continue
    rawEvents.push({
      id: `sub-${sub.id}`,
      type: 'SUBSCRIPTION_ACTIVE',
      actor: sub.user.fullName || sub.user.email,
      summary: `đăng ký gói ${sub.plan === 'PRO_MAX' ? 'Pro Max' : sub.plan === 'PREMIUM' ? 'Premium' : 'Basic'}`,
      meta: `${sub.source} · ${sub.state === 'ACTIVE' ? 'Đang hiệu lực' : sub.state}`,
      occurredAt: timestamp,
      targetPage: 'subscriptions',
    })
  }

  for (const course of courseList.slice(0, 5)) {
    if (!course.createdAt) continue
    rawEvents.push({
      id: `course-${course.id}`,
      type: 'COURSE_CREATED',
      actor: course.name,
      summary: course.teacher?.fullName ? `được phân công cho GV ${course.teacher.fullName}` : 'được khởi tạo trong hệ thống',
      meta: course.cefrTarget ? `Mục tiêu CEFR ${course.cefrTarget}` : 'Khóa đào tạo',
      occurredAt: course.createdAt,
      targetPage: 'courses',
    })
  }

  for (const item of recentAnnouncements.slice(0, 5)) {
    rawEvents.push({
      id: `ann-${item.id}`,
      type: 'ANNOUNCEMENT_SENT',
      actor: item.senderName || 'Hệ thống',
      summary: `gửi ${item.kind === 'ASSIGNMENT_REMINDER' ? 'nhắc nộp bài' : 'thông báo'} “${item.title}”`,
      meta: `${item.recipientCount} người nhận`,
      occurredAt: item.createdAt,
      targetPage: 'announcements',
    })
  }

  const feed = rawEvents
    .filter(ev => !Number.isNaN(new Date(ev.occurredAt).getTime()))
    .sort((a, b) => new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime())
    .slice(0, 8)

  return {
    fetchedAt: new Date().toISOString(),
    connectedModules,
    totalModules,
    failedModules,
    users: {
      total: totalUsers,
      students: studentCount,
      teachers: teacherCount,
      admins: adminCount,
      activeRate,
      lockedInSample,
      dailySignups,
    },
    courses: {
      total: totalCourses,
      active: activeCourses.length,
      paused: pausedCourses,
      assignedRate,
      unassignedActive,
      unscheduledActive,
      byPhase,
      byCefr: coursesByCefr,
      byPlan: coursesByPlan,
      featured: featuredCourses,
      teacherWorkloads,
    },
    subscriptions: {
      activePaidLearners,
      basicLearners,
      premiumLearners,
      proMaxLearners,
      endingSoon,
      endingSoonDays,
      startedThisMonth,
      pendingPaymentCount,
      estimatedActiveRevenue,
      bySource,
      dailySubscriptions,
      plans,
    },
    content: {
      vocabularyTotal,
      topicsTotal,
      topicsActive,
      emptyTopicsCount,
      topTopics,
      questionBank,
      questionsActive,
      questionsTotal,
      emptyMatrixCells,
      sparseMatrixCells,
      exercisesTotal,
      exercisesPublished,
      exercisesDraft,
      speakingTotal,
      speakingActive,
      speakingByCefr,
      ipaTotal,
      ipaBreakdown,
      announcementsTotal,
    },
    alerts,
    feed,
  }
}

