import { api } from '../lib/api'
import type { ActivityDay, AtRiskStudent, DashboardCourse, RecentActivity, SkillSummary } from './teacherDashboardInsightsService'
import type { Assignment, Course } from '../types'

export interface TeacherCourseSummary {
  course: Course
  activeStudents: number
  totalStudents: number
  /** Newest first, each with its submission stats. */
  assignments: Assignment[]
  /** Submissions waiting for a grade (includes late ones). */
  pendingGrading: number
}

/** A section that failed on the server is empty and named in failedSections; the others still come. */
export type OverviewSection = 'courses' | 'activity' | 'skills' | 'atRisk' | 'recentActivity'

export interface TeacherOverview {
  courses: TeacherCourseSummary[]
  activity: ActivityDay[]
  skills: SkillSummary[]
  atRisk: AtRiskStudent[]
  recentActivity: RecentActivity[]
  failedSections: OverviewSection[]
}

/** The overview's shared sections in one request, over every course or one (`courseId`). */
export function loadTeacherOverview(params: { days: number; atRiskLimit: number; feedLimit: number; courseId?: DashboardCourse }) {
  const query = new URLSearchParams({
    days: String(params.days),
    atRiskLimit: String(params.atRiskLimit),
    feedLimit: String(params.feedLimit),
  })
  if (params.courseId) query.set('courseId', String(params.courseId))
  return api<TeacherOverview>(`/teacher/dashboard/overview?${query}`)
}
