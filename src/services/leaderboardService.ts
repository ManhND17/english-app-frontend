import { api, apiBlob } from '../lib/api'
import type {
  AdminLeaderboardPage,
  GlobalLeaderboardResponse,
  LeaderboardExclusion,
  LeaderboardJobRun,
  LeagueOverview,
  LeaderboardMetric,
  LeaderboardPeriod,
} from '../types'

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
  getGlobal: (metric: LeaderboardMetric, period: LeaderboardPeriod, limit = 100) =>
    api<GlobalLeaderboardResponse>(`/leaderboards/global${query({ metric, period, limit, around: 0 })}`),

  adminPage: (metric: LeaderboardMetric, period: LeaderboardPeriod, search: string, page: number, size: number) =>
    api<AdminLeaderboardPage>(`/admin/leaderboards/global${query({ metric, period, q: search.trim(), page, size })}`),

  exportCsv: (metric: LeaderboardMetric, period: LeaderboardPeriod) =>
    apiBlob(`/admin/leaderboards/global/export${query({ metric, period })}`),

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
  overview: () => api<LeagueOverview>('/admin/leagues/overview'),

  /** Same row shape as the notification job: globalNotifications = notifications, courseCount = cohorts settled, courseNotifications = students placed. */
  jobRuns: (limit = 30) => api<LeaderboardJobRun[]>(`/admin/leagues/job-runs${query({ limit })}`),

  rerun: () => api<unknown>('/admin/leagues/job-runs/rerun', { method: 'POST' }),
}
