import { api } from '../lib/api'
import type { AhpResult, CatSimulation, ModelEvaluation, RecommendationMetrics, ReviewCalibration, RoadmapMetrics } from '../types'

export interface DateRange {
  /** 'YYYY-MM-DD'; empty = all history */
  from?: string
  /** 'YYYY-MM-DD', inclusive; empty = today */
  to?: string
}

function query(range: DateRange) {
  const params = new URLSearchParams()
  if (range.from) params.set('from', range.from)
  if (range.to) params.set('to', range.to)
  const text = params.toString()
  return text ? `?${text}` : ''
}

/** Admin checks of the adaptive v2 models against real learning data (read only, except AHP which stores nothing). */
export const adaptiveEvaluationService = {
  modelEvaluation: (range: DateRange) => api<ModelEvaluation>(`/admin/adaptive/model-evaluation${query(range)}`),
  reviewCalibration: (range: DateRange) => api<ReviewCalibration>(`/admin/adaptive/review-calibration${query(range)}`),
  recommendationMetrics: (range: DateRange) =>
    api<RecommendationMetrics>(`/admin/adaptive/recommendation-metrics${query(range)}`),
  roadmapMetrics: (range: DateRange) => api<RoadmapMetrics>(`/admin/adaptive/roadmap-metrics${query(range)}`),
  /** Staircase against the Bayesian adaptive test on simulated learners (deterministic for a seed). */
  catSimulation: (purpose: 'PLACEMENT' | 'FINAL', learners: number, seed: number) =>
    api<CatSimulation>(`/admin/adaptive/cat-simulation?purpose=${purpose}&learners=${learners}&seed=${seed}`),
  /** One 4 x 4 matrix per teacher, rows and columns NEED, GOAL, ROADMAP, DEADLINE. */
  ahp: (matrices: number[][][]) =>
    api<AhpResult>('/admin/adaptive/ahp', { method: 'POST', body: JSON.stringify({ matrices }) }),
}
