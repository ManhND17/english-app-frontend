import { api } from '../lib/api'
import type {
  AdminSubscription,
  AdminSubscriptionSummary,
  PageResponse,
  PlanName,
  SubscriptionPlan,
  SubscriptionPlanUpdate,
  SubscriptionState,
} from '../types'

export const subscriptionPlanService = {
  /** Every plan with its price; there is one plan per PlanName. */
  list: async (): Promise<SubscriptionPlan[]> =>
    (await api<PageResponse<SubscriptionPlan>>('/subscription-plans?size=20')).content || [],

  /** Price, duration, limits, description, Google Play product; the tier itself never changes. */
  update: (id: number, payload: SubscriptionPlanUpdate) =>
    api<SubscriptionPlan>(`/subscription-plans/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
}

export interface SubscriptionFilter {
  keyword?: string
  plan?: PlanName | ''
  state?: SubscriptionState | ''
  page?: number
  size?: number
}

/** Learners' paid plans (admin only). */
export const adminSubscriptionService = {
  list: (filter: SubscriptionFilter = {}) => {
    const query = new URLSearchParams({ page: String(filter.page ?? 0), size: String(filter.size ?? 20) })
    if (filter.keyword?.trim()) query.set('keyword', filter.keyword.trim())
    if (filter.plan) query.set('plan', filter.plan)
    if (filter.state) query.set('state', filter.state)
    return api<PageResponse<AdminSubscription>>(`/admin/subscriptions?${query}`)
  },

  summary: () => api<AdminSubscriptionSummary>('/admin/subscriptions/summary'),

  /** Grants a paid plan; if the learner already holds it, the new period starts when the current one ends. */
  grant: (payload: { userId: number; plan: PlanName; durationDays?: number }) =>
    api<AdminSubscription>('/admin/subscriptions', { method: 'POST', body: JSON.stringify(payload) }),

  /** Ends a running plan now; refused (409) for a Google Play purchase. */
  cancel: (id: number) => api<AdminSubscription>(`/admin/subscriptions/${id}/cancel`, { method: 'POST' }),
}
