/**
 * MOCK DATA — teacher dashboard insights that have no backend API yet.
 *
 * Each function mirrors a proposed endpoint (see the JSDoc) and returns a Promise so the page code
 * will not change when the real API lands: replace the body with `api<...>(url)` and delete the mock.
 * Values are deterministic per day (seeded) so the UI does not jump on every refresh.
 *
 * Proposed endpoints (all TEACHER-only, scoped to the courses the teacher owns):
 *   GET /api/v1/teacher/dashboard/submission-activity?days=14
 *   GET /api/v1/teacher/dashboard/skill-summary
 *   GET /api/v1/teacher/dashboard/at-risk-students?limit=5
 *   GET /api/v1/teacher/dashboard/recent-activity?limit=8
 */
import type { ModuleType } from '../types'

export interface SubmissionActivityDay {
  /** 'YYYY-MM-DD' */
  date: string
  submitted: number
  graded: number
}

export interface SkillSummary {
  moduleType: ModuleType
  /** 0–100 average of graded submissions in the current 30-day window */
  averageScore: number
  /** same metric for the previous 30-day window, for the delta */
  previousAverage: number
  attempts: number
}

export type AtRiskReason = 'INACTIVE' | 'LOW_SCORE' | 'LATE_SUBMISSIONS'

export interface AtRiskStudent {
  studentId: number
  fullName: string
  courseId: number
  courseName: string
  reason: AtRiskReason
  /** human-readable detail, e.g. "Không học 6 ngày" */
  detail: string
}

export type ActivityType = 'SUBMITTED' | 'GRADED' | 'ENROLLED' | 'MATERIAL_UPLOADED'

export interface RecentActivity {
  id: number
  type: ActivityType
  actorName: string
  courseName: string
  targetTitle: string
  /** ISO timestamp */
  occurredAt: string
}

export interface CourseRef { id: number; name: string }

const MOCK_LATENCY_MS = 250
const STUDENT_NAMES = ['Nguyễn Minh Anh', 'Trần Quốc Bảo', 'Lê Thu Hà', 'Phạm Gia Huy', 'Võ Ngọc Lan', 'Đặng Khánh Linh', 'Bùi Đức Nam', 'Hoàng Mai Phương']
const TASK_TITLES = ['Unit 3 – Travel vocabulary', 'Pronunciation /θ/ vs /s/', 'Speaking: Ordering food', 'Daily routine mini-game', 'Slide Unit 4 – Directions']

/** Small deterministic PRNG so mock values are stable within a day. */
function seeded(seed: number) {
  let state = seed % 2147483647 || 1
  return () => { state = (state * 16807) % 2147483647; return (state - 1) / 2147483646 }
}

const daySeed = () => { const now = new Date(); return now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate() }
const delay = <T,>(value: T) => new Promise<T>(resolve => window.setTimeout(() => resolve(value), MOCK_LATENCY_MS))
const isoDate = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

/** GET /api/v1/teacher/dashboard/submission-activity?days=14 */
export function fetchSubmissionActivity(days = 14): Promise<SubmissionActivityDay[]> {
  const random = seeded(daySeed())
  const today = new Date()
  const data = Array.from({ length: days }, (_, index) => {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (days - 1 - index))
    const weekend = date.getDay() === 0 || date.getDay() === 6
    const submitted = Math.round((weekend ? 3 : 8) + random() * (weekend ? 6 : 14))
    return { date: isoDate(date), submitted, graded: Math.max(0, submitted - Math.round(random() * 5)) }
  })
  return delay(data)
}

/** GET /api/v1/teacher/dashboard/skill-summary */
export function fetchSkillSummary(): Promise<SkillSummary[]> {
  const random = seeded(daySeed() + 7)
  const skills: ModuleType[] = ['PRONUNCIATION', 'VOCABULARY', 'SPEAKING']
  return delay(skills.map(moduleType => {
    const averageScore = Math.round(58 + random() * 30)
    return { moduleType, averageScore, previousAverage: averageScore + Math.round(random() * 12 - 6), attempts: Math.round(20 + random() * 80) }
  }))
}

/** GET /api/v1/teacher/dashboard/at-risk-students?limit=5 */
export function fetchAtRiskStudents(courses: CourseRef[], limit = 4): Promise<AtRiskStudent[]> {
  if (courses.length === 0) return delay([])
  const random = seeded(daySeed() + 13)
  const reasons: AtRiskReason[] = ['INACTIVE', 'LOW_SCORE', 'LATE_SUBMISSIONS']
  return delay(Array.from({ length: limit }, (_, index) => {
    const course = courses[index % courses.length]
    const reason = reasons[index % reasons.length]
    const detail = reason === 'INACTIVE' ? `Không học ${4 + Math.round(random() * 8)} ngày`
      : reason === 'LOW_SCORE' ? `Điểm TB ${(35 + random() * 15).toFixed(0)}/100`
      : `${2 + Math.round(random() * 3)} bài nộp trễ`
    return { studentId: 1000 + index, fullName: STUDENT_NAMES[(index * 3) % STUDENT_NAMES.length], courseId: course.id, courseName: course.name, reason, detail }
  }))
}

/** GET /api/v1/teacher/dashboard/recent-activity?limit=8 */
export function fetchRecentActivity(courses: CourseRef[], limit = 6): Promise<RecentActivity[]> {
  if (courses.length === 0) return delay([])
  const random = seeded(daySeed() + 29)
  const types: ActivityType[] = ['SUBMITTED', 'SUBMITTED', 'GRADED', 'ENROLLED', 'MATERIAL_UPLOADED']
  let minutesAgo = 4
  return delay(Array.from({ length: limit }, (_, index) => {
    minutesAgo += Math.round(10 + random() * 90)
    return {
      id: index + 1,
      type: types[index % types.length],
      actorName: STUDENT_NAMES[(index * 5 + 1) % STUDENT_NAMES.length],
      courseName: courses[index % courses.length].name,
      targetTitle: TASK_TITLES[index % TASK_TITLES.length],
      occurredAt: new Date(Date.now() - minutesAgo * 60_000).toISOString(),
    }
  }))
}
