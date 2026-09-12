import { api } from '../lib/api'
import type { PageResponse, Topic, TopicPayload } from '../types'

export type TopicListParams = {
  page?: number
  size?: number
  nameSearch?: string
  isActive?: boolean
}

export const topicService = {
  list: (params: TopicListParams = {}) => {
    const query = new URLSearchParams({
      page: String(params.page ?? 0),
      size: String(params.size ?? 10),
    })
    if (params.nameSearch) query.set('nameSearch', params.nameSearch)
    if (params.isActive !== undefined) query.set('isActive', String(params.isActive))
    return api<PageResponse<Topic>>(`/topic?${query}`)
  },
  create: (payload: TopicPayload) => api<Topic>('/topic', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id: number, payload: TopicPayload) => api<Topic>(`/topic/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  setActive: (id: number, active: boolean) => api<Topic>(`/topic/${active ? 'activate' : 'deactivate'}/${id}`, { method: 'PATCH' }),
  remove: (id: number) => api<void>(`/topic/${id}`, { method: 'DELETE' }),
}
