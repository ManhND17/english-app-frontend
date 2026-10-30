import { api } from '../lib/api'
import type { CefrLevel, ModuleType } from '../types'

/** Insight panels of the teacher overview (GET /teacher/dashboard/*), over the courses the teacher runs. */

export interface ActivityDay {
  /** 'YYYY-MM-DD' */
  date: string
  submitted: number
  graded: number
  /** Students of the teacher's classes who studied that day, and their study minutes. */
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

export interface AtRiskStudent {
  studentId: number
  fullName: string
  avatarUrl?: string | null
  courseId: number
  courseName: string
  reason: AtRiskReason
  value: number | null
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

export const teacherDashboardInsights = {
  submissionActivity: (days = 14) => api<ActivityDay[]>(`/teacher/dashboard/submission-activity?days=${days}`),
  skillSummary: () => api<SkillSummary[]>('/teacher/dashboard/skill-summary'),
  atRiskStudents: (limit = 5) => api<AtRiskStudent[]>(`/teacher/dashboard/at-risk-students?limit=${limit}`),
  recentActivity: (limit = 8) => api<RecentActivity[]>(`/teacher/dashboard/recent-activity?limit=${limit}`),
  finalAssessments: (limit = 5) => api<FinalResult[]>(`/teacher/dashboard/final-assessments?limit=${limit}`),
  commonMistakes: () => api<CommonMistakes>('/teacher/dashboard/common-mistakes'),
  /** Graded scores between two days (default the last 30); all the teacher's classes, or one. */
  scoreDistribution: (params: { courseId?: number | ''; from?: string; to?: string } = {}) => {
    const query = new URLSearchParams()
    if (params.courseId) query.set('courseId', String(params.courseId))
    if (params.from) query.set('from', params.from)
    if (params.to) query.set('to', params.to)
    const text = query.toString()
    return api<ScoreDistribution>(`/teacher/dashboard/score-distribution${text ? `?${text}` : ''}`)
  },
}
