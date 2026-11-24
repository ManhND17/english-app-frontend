import { api } from '../lib/api'
import type { AdminDashboardOverview, AdminDashboardStats, AdminEngagement, AdminLearning, AdminSystemHealth, Course, StatsGranularity } from '../types'
import { adminService } from './adminService'
import { courseService } from './courseService'
import { announcementService } from './notificationService'
import { adminSubscriptionService } from './subscriptionPlanService'

export interface AdminStatsParams {
  from?: string
  to?: string
  granularity?: StatsGranularity
}

export const adminDashboardService = {
  overview: () => api<AdminDashboardOverview>('/admin/dashboard/overview'),
  stats: (params: AdminStatsParams = {}) => {
    const query = new URLSearchParams()
    if (params.from) query.set('from', params.from)
    if (params.to) query.set('to', params.to)
    if (params.granularity) query.set('granularity', params.granularity)
    return api<AdminDashboardStats>(`/admin/dashboard/stats?${query.toString()}`)
  },
  engagement: (range: { from?: string; to?: string } = {}) =>
    api<AdminEngagement>(`/admin/dashboard/engagement?${rangeQuery(range)}`),
  learning: (range: { from?: string; to?: string } = {}) =>
    api<AdminLearning>(`/admin/dashboard/learning?${rangeQuery(range)}`),
  systemHealth: () => api<AdminSystemHealth>('/admin/dashboard/system-health'),
}

function rangeQuery(range: { from?: string; to?: string }) {
  const query = new URLSearchParams()
  if (range.from) query.set('from', range.from)
  if (range.to) query.set('to', range.to)
  return query.toString()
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

export interface RecentActivity {
  feed: SystemFeedEvent[]
  latestCourses: Course[]
}

const FEED_SOURCE_SIZE = 6
const FEED_LIMIT = 8
const PLAN_LABEL = { BASIC: 'Basic', PREMIUM: 'Premium', PRO_MAX: 'Pro Max' } as const
const ROLE_LABEL = { STUDENT: 'Học viên', TEACHER: 'Giáo viên', ADMIN: 'Quản trị viên' } as const

/**
 * The newest few records of each kind, merged into one feed. These are lists, not statistics: a source that fails
 * only leaves its events out.
 */
export async function loadRecentActivity(): Promise<RecentActivity> {
  const [users, subscriptions, courses, announcements] = await Promise.allSettled([
    adminService.listUsers({ page: 0, size: FEED_SOURCE_SIZE }),
    adminSubscriptionService.list({ page: 0, size: FEED_SOURCE_SIZE }),
    courseService.listForAdmin({ page: 0, size: FEED_SOURCE_SIZE }),
    announcementService.list({ page: 0, size: FEED_SOURCE_SIZE }),
  ])
  const events: SystemFeedEvent[] = []

  for (const user of users.status === 'fulfilled' ? users.value.content : []) {
    if (!user.createdAt) continue
    events.push({
      id: `user-${user.id}`,
      type: 'USER_JOINED',
      actor: user.fullName || user.email,
      summary: `đã đăng ký tài khoản ${ROLE_LABEL[user.role]}`,
      meta: user.email,
      occurredAt: user.createdAt,
      targetPage: 'users',
    })
  }

  for (const sub of subscriptions.status === 'fulfilled' ? subscriptions.value.content : []) {
    const timestamp = sub.createdAt || sub.startDate
    if (!timestamp || sub.source === 'VNPAY') continue
    events.push({
      id: `sub-${sub.id}`,
      type: 'SUBSCRIPTION_ACTIVE',
      actor: sub.user.fullName || sub.user.email,
      summary: `đăng ký gói ${PLAN_LABEL[sub.plan]}`,
      meta: `${sub.source} · ${sub.state === 'ACTIVE' ? 'Đang hiệu lực' : sub.state}`,
      occurredAt: timestamp,
      targetPage: 'subscriptions',
    })
  }

  const courseList = courses.status === 'fulfilled' ? courses.value.content : []
  for (const course of courseList) {
    if (!course.createdAt) continue
    events.push({
      id: `course-${course.id}`,
      type: 'COURSE_CREATED',
      actor: course.name,
      summary: course.teacher?.fullName ? `được phân công cho GV ${course.teacher.fullName}` : 'được khởi tạo trong hệ thống',
      meta: course.cefrTarget ? `Mục tiêu CEFR ${course.cefrTarget}` : 'Khóa đào tạo',
      occurredAt: course.createdAt,
      targetPage: 'courses',
    })
  }

  for (const item of announcements.status === 'fulfilled' ? announcements.value.content : []) {
    events.push({
      id: `ann-${item.id}`,
      type: 'ANNOUNCEMENT_SENT',
      actor: item.senderName || 'Hệ thống',
      summary: `gửi ${item.kind === 'ASSIGNMENT_REMINDER' ? 'nhắc nộp bài' : 'thông báo'} “${item.title}”`,
      meta: `${item.recipientCount} người nhận`,
      occurredAt: item.createdAt,
      targetPage: 'announcements',
    })
  }

  const feed = events
    .filter(event => !Number.isNaN(new Date(event.occurredAt).getTime()))
    .sort((a, b) => new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime())
    .slice(0, FEED_LIMIT)
  const latestCourses = [...courseList].sort((a, b) => Number(b.isActive) - Number(a.isActive) || b.id - a.id)
  return { feed, latestCourses }
}
