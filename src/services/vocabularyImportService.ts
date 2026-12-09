import { api } from '../lib/api'
import type { PageResponse, VocabularyImportBatch, VocabularyImportItem, VocabularyImportItemStatus } from '../types'

export const vocabularyImportService = {
  upload: (file: File) => {
    const data = new FormData()
    data.append('file', file)
    return api<VocabularyImportBatch>('/admin/vocabulary-imports', { method: 'POST', body: data })
  },

  list: (page = 0, size = 20) =>
    api<PageResponse<VocabularyImportBatch>>(`/admin/vocabulary-imports?page=${page}&size=${size}`),

  get: (batchId: number) => api<VocabularyImportBatch>(`/admin/vocabulary-imports/${batchId}`),

  items: (batchId: number, params: { status?: VocabularyImportItemStatus; page?: number; size?: number } = {}) => {
    const query = new URLSearchParams({ page: String(params.page ?? 0), size: String(params.size ?? 50) })
    if (params.status) query.set('status', params.status)
    return api<PageResponse<VocabularyImportItem>>(`/admin/vocabulary-imports/${batchId}/items?${query}`)
  },

  retry: (batchId: number) =>
    api<VocabularyImportBatch>(`/admin/vocabulary-imports/${batchId}/retry`, { method: 'POST' }),
}
