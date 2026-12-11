import { api } from '../lib/api'
import type { CefrLevel, PageResponse, PartOfSpeech, Vocabulary, VocabularyBulkReviewResult, VocabularyPayload, VocabularyReviewAction, VocabularyStatus } from '../types'

export interface VocabularyFilterParams {
  topicId?: number
  createdById?: number
  status?: VocabularyStatus
  cefrLevel?: CefrLevel
  importBatchId?: number
  partOfSpeech?: PartOfSpeech
  posMissing?: boolean
  flagged?: boolean
  sourceCode?: string
  wordSearch?: string
  page?: number
  size?: number
}

export const vocabularyService = {
  list: (params: VocabularyFilterParams = {}) => {
    const query = new URLSearchParams({
      page: String(params.page ?? 0),
      size: String(params.size ?? 10),
    })
    if (params.topicId) query.set('topicId', String(params.topicId))
    if (params.createdById) query.set('createdById', String(params.createdById))
    if (params.status) query.set('status', params.status)
    if (params.cefrLevel) query.set('cefrLevel', params.cefrLevel)
    if (params.importBatchId) query.set('importBatchId', String(params.importBatchId))
    if (params.partOfSpeech) query.set('partOfSpeech', params.partOfSpeech)
    if (params.posMissing !== undefined) query.set('posMissing', String(params.posMissing))
    if (params.flagged !== undefined) query.set('flagged', String(params.flagged))
    if (params.sourceCode) query.set('sourceCode', params.sourceCode)
    if (params.wordSearch) query.set('wordSearch', params.wordSearch)

    return api<PageResponse<Vocabulary>>(`/vocabulary?${query}`)
  },

  listByTopic: (params: { topicId: number; page?: number; size?: number; wordSearch?: string }) => {
    const query = new URLSearchParams({
      topicId: String(params.topicId),
      page: String(params.page ?? 0),
      size: String(params.size ?? 10),
    })
    if (params.wordSearch) query.set('wordSearch', params.wordSearch)
    return api<PageResponse<Vocabulary>>(`/vocabulary?${query}`)
  },

  getById: (id: number) => api<Vocabulary>(`/vocabulary/${id}`),

  create: (payload: VocabularyPayload) =>
    api<Vocabulary>('/vocabulary', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  update: (id: number, payload: Partial<VocabularyPayload>) =>
    api<Vocabulary>(`/vocabulary/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  delete: (id: number) =>
    api<void>(`/vocabulary/${id}`, {
      method: 'DELETE',
    }),

  generateAi: (word: string, topicId: number, cefr: CefrLevel) =>
    api<Vocabulary>(
      `/admin/vocabularies/generate?word=${encodeURIComponent(word)}&topicId=${topicId}&cefr=${cefr}`,
      { method: 'POST' }
    ),

  approve: (id: number, note?: string) =>
    api<Vocabulary>(`/admin/vocabularies/${id}/approve`, {
      method: 'POST',
      body: JSON.stringify({ note: note || null }),
    }),

  reject: (id: number, reason: string) =>
    api<Vocabulary>(`/admin/vocabularies/${id}/reject`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),

  bulkReview: (ids: number[], action: VocabularyReviewAction, reason?: string) =>
    api<VocabularyBulkReviewResult>('/admin/vocabularies/bulk-review', {
      method: 'POST',
      body: JSON.stringify({ ids, action, reason: reason || null }),
    }),
}
