import { api } from '../lib/api'
import type { AdminTeachingWeek } from '../types'
import type { WeekScheduleData } from './teacherDashboardInsightsService'

export const adminTeachingScheduleService = {
  week: (from: string) => api<AdminTeachingWeek>(`/admin/teaching-schedule?from=${encodeURIComponent(from)}`),

  teacherWeek: (teacherId: number, from: string) =>
    api<WeekScheduleData>(`/admin/teaching-schedule/teachers/${teacherId}?from=${encodeURIComponent(from)}`),
}
