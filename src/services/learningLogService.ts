import { api } from '../lib/api'
import type { PageResponse } from '../types'

/** Rows of the teachers' learning log: study activities (LearningEventType on the server), assignments and milestones. */
export type LearningLogType =
  | 'VOCAB_REVIEWED'
  | 'VOCAB_ROUND_COMPLETED'
  | 'PRONUNCIATION_PRACTICED'
  | 'SPEAKING_SESSION_EVALUATED'
  | 'SKILL_EXERCISE_COMPLETED'
  | 'PLACEMENT_COMPLETED'
  | 'FINAL_TEST_COMPLETED'
  | 'ASSIGNMENT_GRADED'
  | 'ASSIGNMENT_SUBMITTED'
  | 'MILESTONE'

export interface LearningLogEntry {
  occurredAt: string
  type: LearningLogType
  skill?: string | null
  /** The word, sound, scenario or exercise; a CEFR level for a test. */
  title?: string | null
  score?: number | null
  durationSeconds?: number | null
  studentId: number
  studentName: string
  avatarUrl?: string | null
  /** One of the teacher's courses the student is in. */
  courseId: number
  courseName: string
  /** MILESTONE only: its kind (STREAK, ACTIVITY_COUNT, SKILL_MASTERY, ROADMAP_MODULE, ROADMAP_WEEK, ROADMAP) and values. */
  subtype?: string | null
  payload?: Record<string, unknown> | null
}

export interface LearningLogFilter {
  courseId?: number | ''
  studentId?: number | ''
  type?: LearningLogType | ''
  /** 'YYYY-MM-DD'; the server defaults to the last 7 days. */
  from?: string
  to?: string
  page?: number
  size?: number
}

export const learningLogService = {
  /** GET /teacher/students/learning-log: the courses' study activities, newest first. */
  list: (filter: LearningLogFilter = {}) => {
    const query = new URLSearchParams({ page: String(filter.page ?? 0), size: String(filter.size ?? 20) })
    if (filter.courseId) query.set('courseId', String(filter.courseId))
    if (filter.studentId) query.set('studentId', String(filter.studentId))
    if (filter.type) query.set('type', filter.type)
    if (filter.from) query.set('from', filter.from)
    if (filter.to) query.set('to', filter.to)
    return api<PageResponse<LearningLogEntry>>(`/teacher/students/learning-log?${query}`)
  },
}
