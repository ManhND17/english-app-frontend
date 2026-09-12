import { api } from '../lib/api'
import type { PageResponse, Vocabulary } from '../types'

export type VocabularyListParams = {
  topicId: number
  page?: number
  size?: number
  wordSearch?: string
}

export const vocabularyService = {
  listByTopic: (params: VocabularyListParams) => {
    const query = new URLSearchParams({
      topicId: String(params.topicId),
      page: String(params.page ?? 0),
      size: String(params.size ?? 10),
    })
    if (params.wordSearch) query.set('wordSearch', params.wordSearch)
    return api<PageResponse<Vocabulary>>(`/vocabulary?${query}`)
  },
}
