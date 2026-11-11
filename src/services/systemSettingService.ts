import { api } from '../lib/api'
import type { AlgorithmParameters, AnySystemSetting, PageResponse, SettingAudit, SettingGroup, SettingValueMap } from '../types'

export interface SettingHistoryParams {
  group?: SettingGroup | ''
  page?: number
  size?: number
}

/** Admin-tunable XP, daily-goal and league formulas (admin only). */
export const systemSettingService = {
  list: () => api<AnySystemSetting[]>('/admin/settings'),

  /** 409 means someone saved the group after it was loaded: reload before retrying. 400 carries the invalid fields in `data`. */
  update: <G extends SettingGroup>(group: G, version: number, value: SettingValueMap[G]) =>
    api<AnySystemSetting>(`/admin/settings/${group}`, { method: 'PUT', body: JSON.stringify({ version, value }) }),

  /** Back to the defaults; XP already awarded is not recomputed. */
  reset: (group: SettingGroup) => api<AnySystemSetting>(`/admin/settings/${group}`, { method: 'DELETE' }),

  history: (params: SettingHistoryParams = {}) => {
    const query = new URLSearchParams({ page: String(params.page ?? 0), size: String(params.size ?? 20) })
    if (params.group) query.set('group', params.group)
    return api<PageResponse<SettingAudit>>(`/admin/settings/history?${query}`)
  },

  /** Calibrated parameters of SM-2, placement and adaptive learning: read only by design. */
  algorithms: () => api<AlgorithmParameters>('/admin/settings/algorithms'),
}
