import { api } from '../lib/api'
import type { PageResponse, SubscriptionPlan } from '../types'

export const subscriptionPlanService = {
  /** Every plan with its price; there is one plan per PlanName. */
  list: async (): Promise<SubscriptionPlan[]> =>
    (await api<PageResponse<SubscriptionPlan>>('/subscription-plans?size=20')).content || [],
}
