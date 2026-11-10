import { api } from '../lib/api'
import type { CourseLeaderboardMetric, CourseLeaderboardPeriod, CourseLeaderboardResponse } from '../types'

const leaderboardQuery = (period: CourseLeaderboardPeriod, weekId: number | undefined, metric: CourseLeaderboardMetric) => {
  const params = new URLSearchParams()
  if (period) params.set('period', period)
  if (weekId) params.set('weekId', String(weekId))
  params.set('metric', metric)
  return `?${params.toString()}`
}

export const courseLeaderboardService = {
  getStudentLeaderboard: (
    courseId: number,
    period: CourseLeaderboardPeriod = 'COURSE',
    weekId?: number,
    metric: CourseLeaderboardMetric = 'COURSE_POINTS',
  ) => api<CourseLeaderboardResponse>(`/student/courses/${courseId}/leaderboard${leaderboardQuery(period, weekId, metric)}`),

  getCourseLeaderboard: (
    courseId: number,
    period: CourseLeaderboardPeriod = 'COURSE',
    weekId?: number,
    metric: CourseLeaderboardMetric = 'COURSE_POINTS',
  ) => api<CourseLeaderboardResponse>(`/courses/${courseId}/leaderboard${leaderboardQuery(period, weekId, metric)}`),
}
