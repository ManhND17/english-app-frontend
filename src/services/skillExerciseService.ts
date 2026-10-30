import { api } from '../lib/api'
import type { PageResponse } from '../types'
import type { CefrLevel } from '../types'
import type {
  GrammarPoint,
  PracticeSkill,
  SkillExerciseCatalogItem,
  SkillExerciseDetail,
  SkillExerciseFilters,
  SkillExerciseGeneratePayload,
  SkillExerciseGenerationResponse,
  SkillExerciseSummary,
  SkillExerciseUpsertPayload,
} from '../skillExerciseTypes'

function listQuery(params: SkillExerciseFilters): string {
  const query = new URLSearchParams({
    page: String(params.page ?? 0),
    size: String(params.size ?? 20),
    sort: params.sort ?? 'updatedAt,desc',
  })
  if (params.skill) query.set('skill', params.skill)
  if (params.cefrLevel) query.set('cefrLevel', params.cefrLevel)
  if (params.status) query.set('status', params.status)
  if (params.topicId !== undefined && params.topicId !== '') query.set('topicId', String(params.topicId))
  if (params.grammarPointId !== undefined && params.grammarPointId !== '') {
    query.set('grammarPointId', String(params.grammarPointId))
  }
  if (params.keyword?.trim()) query.set('keyword', params.keyword.trim())
  return query.toString()
}

export const skillExerciseService = {
  list: (params: SkillExerciseFilters = {}) =>
    api<PageResponse<SkillExerciseSummary>>(`/admin/skill-exercises?${listQuery(params)}`),

  get: (id: number) => api<SkillExerciseDetail>(`/admin/skill-exercises/${id}`),

  create: (payload: SkillExerciseUpsertPayload) =>
    api<SkillExerciseDetail>('/admin/skill-exercises', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  update: (id: number, payload: SkillExerciseUpsertPayload) =>
    api<SkillExerciseDetail>(`/admin/skill-exercises/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  remove: (id: number) => api<void>(`/admin/skill-exercises/${id}`, { method: 'DELETE' }),

  publish: (id: number) =>
    api<SkillExerciseDetail>(`/admin/skill-exercises/${id}/publish`, { method: 'POST' }),

  archive: (id: number) =>
    api<SkillExerciseDetail>(`/admin/skill-exercises/${id}/archive`, { method: 'POST' }),

  generate: (payload: SkillExerciseGeneratePayload) =>
    api<SkillExerciseGenerationResponse>('/admin/skill-exercises/generate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  generateAudio: (id: number) =>
    api<SkillExerciseDetail>(`/admin/skill-exercises/${id}/audio`, { method: 'POST' }),

  /** Published exercises a teacher can assign; the teacher catalog, not the admin list. */
  catalog: (params: { skill?: PracticeSkill; cefr?: CefrLevel | ''; topicId?: number; grammarPointId?: number; keyword?: string; page?: number; size?: number } = {}) => {
    const query = new URLSearchParams({ page: String(params.page ?? 0), size: String(params.size ?? 100) })
    if (params.skill) query.set('skill', params.skill)
    if (params.cefr) query.set('cefr', params.cefr)
    if (params.topicId) query.set('topicId', String(params.topicId))
    if (params.grammarPointId) query.set('grammarPointId', String(params.grammarPointId))
    if (params.keyword?.trim()) query.set('keyword', params.keyword.trim())
    return api<PageResponse<SkillExerciseCatalogItem>>(`/teacher/skill-exercises?${query}`)
  },

  grammarPoints: (cefr?: string) => {
    const query = cefr ? `?cefr=${encodeURIComponent(cefr)}` : ''
    return api<GrammarPoint[]>(`/grammar-points${query}`)
  },
}

