import { api, apiBlob } from '../lib/api'
import type {
  AdminLeaderboardPage,
  GlobalLeaderboardResponse,
  LeaderboardExclusion,
  LeaderboardJobRun,
  LeagueCohortDetail,
  LeagueCohortPage,
  LeagueOverview,
  LeagueStudentDetail,
  LeagueStudentHit,
  LeagueTier,
  LeagueWeek,
  LeaderboardMetric,
  LeaderboardPeriod,
} from '../types'
import type { DateRange } from '../utils/dateRange'

const query = (params: Record<string, string | number | undefined>) => {
  const search = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== '') search.set(key, String(value))
  })
  const text = search.toString()
  return text ? `?${text}` : ''
}

export const leaderboardService = {
  /** Read-only view for teachers; the backend caps limit at 100. */
  getGlobal: (metric: LeaderboardMetric, period: LeaderboardPeriod, limit = 100, range?: DateRange | null) =>
    api<GlobalLeaderboardResponse>(
      `/leaderboards/global${query({ metric, period, from: range?.from, to: range?.to, limit, around: 0 })}`,
    ),

  adminPage: (
    metric: LeaderboardMetric,
    period: LeaderboardPeriod,
    search: string,
    page: number,
    size: number,
    range?: DateRange | null,
  ) =>
    api<AdminLeaderboardPage>(
      `/admin/leaderboards/global${query({ metric, period, from: range?.from, to: range?.to, q: search.trim(), page, size })}`,
    ),

  exportCsv: (metric: LeaderboardMetric, period: LeaderboardPeriod, range?: DateRange | null) =>
    apiBlob(`/admin/leaderboards/global/export${query({ metric, period, from: range?.from, to: range?.to })}`),

  exclusions: () => api<LeaderboardExclusion[]>('/admin/leaderboards/exclusions'),

  exclude: (userId: number, reason: string) =>
    api<unknown>('/admin/leaderboards/exclusions', { method: 'POST', body: JSON.stringify({ userId, reason }) }),

  include: (userId: number) => api<unknown>(`/admin/leaderboards/exclusions/${userId}`, { method: 'DELETE' }),

  jobRuns: (limit = 30) => api<LeaderboardJobRun[]>(`/admin/leaderboards/job-runs${query({ limit })}`),

  /** Starts today's job in the background; dryRun only ranks and counts, it sends nothing. */
  rerun: (dryRun: boolean) =>
    api<unknown>(`/admin/leaderboards/job-runs/rerun${query({ dryRun: String(dryRun) })}`, { method: 'POST' }),
}

export const leagueService = {
  weeks: (limit = 20) => api<LeagueWeek[]>(`/admin/leagues/weeks${query({ limit })}`),

  overview: (weekStart?: string) => api<LeagueOverview>(`/admin/leagues/overview${query({ weekStart })}`),

  cohorts: (tier: LeagueTier, weekStart: string | undefined, page: number, size: number) =>
    api<LeagueCohortPage>(`/admin/leagues/cohorts${query({ tier, weekStart, page, size })}`),

  cohort: (cohortId: number) => api<LeagueCohortDetail>(`/admin/leagues/cohorts/${cohortId}`),

  searchStudents: (search: string) =>
    api<LeagueStudentHit[]>(`/admin/leagues/students${query({ q: search.trim() })}`),

  student: (userId: number) => api<LeagueStudentDetail>(`/admin/leagues/students/${userId}`),

  /** Same row shape as the notification job: globalNotifications = notifications, courseCount = cohorts settled, courseNotifications = students placed. */
  jobRuns: (limit = 30) => api<LeaderboardJobRun[]>(`/admin/leagues/job-runs${query({ limit })}`),

  rerun: () => api<unknown>('/admin/leagues/job-runs/rerun', { method: 'POST' }),
}
