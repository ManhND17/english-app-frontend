import { api } from '../lib/api'
import type { CourseLeaderboardPeriod, CourseLeaderboardResponse } from '../types'

export const courseLeaderboardService = {
  getStudentLeaderboard: (courseId: number, period: CourseLeaderboardPeriod = 'COURSE', weekId?: number) => {
    const params = new URLSearchParams()
    if (period) params.set('period', period)
    if (weekId) params.set('weekId', String(weekId))
    const query = params.toString() ? `?${params.toString()}` : ''
    return api<CourseLeaderboardResponse>(`/student/courses/${courseId}/leaderboard${query}`)
  },

  getCourseLeaderboard: (courseId: number, period: CourseLeaderboardPeriod = 'COURSE', weekId?: number) => {
    const params = new URLSearchParams()
    if (period) params.set('period', period)
    if (weekId) params.set('weekId', String(weekId))
    const query = params.toString() ? `?${params.toString()}` : ''
    return api<CourseLeaderboardResponse>(`/courses/${courseId}/leaderboard${query}`)
  },
}

