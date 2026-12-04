import { api } from '../lib/api'
import type { CefrLevel, ModuleType } from '../types'

/**
 * Insight panels of the teacher overview (GET /teacher/dashboard/*), over the courses the teacher runs or one of them
 * (`courseId`; a course the teacher does not run gives empty panels).
 */

export interface ActivityDay {
  /** 'YYYY-MM-DD' */
  date: string
  submitted: number
  graded: number
  /** Students of the teacher's courses who studied that day, and their study minutes. */
  activeLearners: number
  studyMinutes: number
}

export interface SkillSummary {
  moduleType: ModuleType
  /** 0–100 average of graded submissions, last 30 days; null when nothing was graded. */
  averageScore: number | null
  /** Same for the 30 days before. */
  previousAverage: number | null
  attempts: number
}

/** Worst first: plan lapsed, idle (value = days), late or missed work (value = count), low score (value = average). */
export type AtRiskReason = 'NO_PLAN' | 'INACTIVE' | 'LATE_SUBMISSIONS' | 'LOW_SCORE'

export interface RiskSignal {
  reason: AtRiskReason
  value: number | null
  courseId: number
  courseName: string
}

/** One row per student; reason/value/course are the worst of `reasons`, which lists every reason in every course. */
export interface AtRiskStudent {
  studentId: number
  fullName: string
  avatarUrl?: string | null
  courseId: number
  courseName: string
  reason: AtRiskReason
  value: number | null
  reasons: RiskSignal[]
  /** 'YYYY-MM-DD'; null when the student never studied. */
  lastActiveOn: string | null
}

export type LiveStatus = 'SCHEDULED' | 'LIVE_NOW' | 'COMPLETED' | 'CANCELLED'

/** A deadline (refId = assignment, done/total = submitted/active students) or a live session (refId = week activity). */
export interface AgendaItem {
  type: 'DEADLINE' | 'LIVE_SESSION'
  refId: number
  courseId: number
  courseName: string | null
  title: string
  /** The deadline or the start. */
  at: string
  durationMinutes: number | null
  meetingUrl: string | null
  liveStatus: LiveStatus | null
  done: number | null
  total: number | null
}

/** Live sessions of published weeks (cancelled ones too) and deadlines, from `from` to `to` ('YYYY-MM-DD'), by time. */
export interface WeekScheduleData {
  from: string
  to: string
  items: AgendaItem[]
}

export interface Agenda {
  /** Ungraded submissions, of which pendingLate came after the deadline. */
  pendingGrading: number
  pendingLate: number
  pendingExtensions: number
  /** Periodic reviews not published: past due, and due in the next 7 days. */
  reviewsOverdue: number
  reviewsDueSoon: number
  liveToday: AgendaItem[]
  /** Deadlines and live sessions of the next 7 days, soonest first. */
  upcoming: AgendaItem[]
}

/** Rates are whole percents, null when there is nothing to measure yet. */
export interface CourseHealth {
  courseId: number
  courseName: string
  students: number
  activeLast7Days: number
  onTimeRate: number | null
  weekPlanRate: number | null
  liveAttendanceRate: number | null
  averageScore: number | null
  previousAverage: number | null
  atRisk: number
}

export type ActivityType = 'SUBMITTED' | 'GRADED' | 'ENROLLED' | 'MATERIAL_UPLOADED'

export interface RecentActivity {
  type: ActivityType
  /** The student; null for an uploaded material. */
  actorName: string | null
  courseId: number
  courseName: string
  /** Assignment or material title; null for a join. */
  title: string | null
  occurredAt: string
}

export interface FinalResult {
  assessmentId: number
  studentId: number
  fullName: string
  avatarUrl?: string | null
  courseId: number
  courseName: string
  cefrBefore: CefrLevel | null
  cefrAfter: CefrLevel
  skipped: boolean
  status: 'PENDING' | 'READY'
  completedAt: string
}

export interface CommonMistakes {
  words: { vocabularyId: number; word: string; definitionVi: string; incorrect: number; correct: number; students: number }[]
  phonemes: { symbol: string; averageScore: number; practiceCount: number }[]
}

export interface ScoreDistribution {
  /** The range actually used, 'YYYY-MM-DD' (the server orders, caps and defaults it). */
  from: string
  to: string
  /** Five bands, [from, to] inclusive: 0–49, 50–64, 65–79, 80–89, 90–100. */
  buckets: { from: number; to: number; count: number }[]
  submissions: number
  students: number
  average: number | null
  median: number | null
}

/** Course filter of the dashboard: '' = every course the teacher runs. */
export type DashboardCourse = number | ''

function scoped(path: string, courseId: DashboardCourse, params: Record<string, string | number> = {}) {
  const query = new URLSearchParams(Object.entries(params).map(([key, value]) => [key, String(value)]))
  if (courseId) query.set('courseId', String(courseId))
  const text = query.toString()
  return `/teacher/dashboard/${path}${text ? `?${text}` : ''}`
}

export const teacherDashboardInsights = {
  submissionActivity: (days = 14, courseId: DashboardCourse = '') => api<ActivityDay[]>(scoped('submission-activity', courseId, { days })),
  skillSummary: (courseId: DashboardCourse = '') => api<SkillSummary[]>(scoped('skill-summary', courseId)),
  atRiskStudents: (limit = 5, courseId: DashboardCourse = '') => api<AtRiskStudent[]>(scoped('at-risk-students', courseId, { limit })),
  recentActivity: (limit = 8, courseId: DashboardCourse = '') => api<RecentActivity[]>(scoped('recent-activity', courseId, { limit })),
  finalAssessments: (limit = 5, courseId: DashboardCourse = '') => api<FinalResult[]>(scoped('final-assessments', courseId, { limit })),
  commonMistakes: (courseId: DashboardCourse = '') => api<CommonMistakes>(scoped('common-mistakes', courseId)),
  agenda: (courseId: DashboardCourse = '') => api<Agenda>(scoped('agenda', courseId)),
  /** 7 days from `from` ('YYYY-MM-DD', default this Monday). */
  schedule: (from: string, courseId: DashboardCourse = '') => api<WeekScheduleData>(scoped('schedule', courseId, { from })),
  courseHealth: (courseId: DashboardCourse = '') => api<CourseHealth[]>(scoped('course-health', courseId)),
  /** Graded scores between two days (default the last 30); all the teacher's courses, or one. */
  scoreDistribution: (params: { courseId?: number | ''; from?: string; to?: string } = {}) => {
    const query = new URLSearchParams()
    if (params.courseId) query.set('courseId', String(params.courseId))
    if (params.from) query.set('from', params.from)
    if (params.to) query.set('to', params.to)
    const text = query.toString()
    return api<ScoreDistribution>(`/teacher/dashboard/score-distribution${text ? `?${text}` : ''}`)
  },
}
