import { api, apiBlob } from '../lib/api'
import type { PageResponse, SyllabusItem, SyllabusItemPayload, SyllabusSummary, TeachingMaterial } from '../types'

export const courseContentService = {
  listMaterials: async (courseId: number) => {
    const materials = await api<TeachingMaterial[]>(`/courses/${courseId}/materials`)
    return materials.sort((a, b) => b.id - a.id)
  },
  uploadMaterial: (courseId: number, title: string, file: File) => {
    const data = new FormData()
    data.append('title', title)
    data.append('file', file)
    return api<TeachingMaterial>(`/courses/${courseId}/materials`, { method: 'POST', body: data })
  },
  updateMaterial: (courseId: number, materialId: number, title: string) =>
    api<TeachingMaterial>(`/courses/${courseId}/materials/${materialId}`, {
      method: 'PUT', body: JSON.stringify({ title }),
    }),
  replaceMaterialFile: (courseId: number, materialId: number, file: File, title?: string) => {
    const data = new FormData()
    data.append('file', file)
    if (title) data.append('title', title)
    return api<TeachingMaterial>(`/courses/${courseId}/materials/${materialId}/file`, { method: 'PUT', body: data })
  },
  /** Authorized file bytes for in-app preview or download (the stored URL is not directly readable). */
  fetchMaterialFile: (courseId: number, materialId: number, mode: 'view' | 'download') =>
    apiBlob(`/courses/${courseId}/materials/${materialId}/${mode}`),
  removeMaterial: (courseId: number, materialId: number) =>
    api<void>(`/courses/${courseId}/materials/${materialId}`, { method: 'DELETE' }),

  listSyllabus: (courseId: number, params: { page?: number; size?: number; keyword?: string; weekNumber?: number } = {}) => {
    const query = new URLSearchParams({ page: String(params.page ?? 0), size: String(params.size ?? 20) })
    if (params.keyword) query.set('keyword', params.keyword)
    if (params.weekNumber) query.set('weekNumber', String(params.weekNumber))
    return api<PageResponse<SyllabusItem>>(`/courses/${courseId}/syllabus?${query}`)
  },
  syllabusSummary: (courseId: number) => api<SyllabusSummary>(`/courses/${courseId}/syllabus/summary`),
  createSyllabus: (courseId: number, payload: SyllabusItemPayload) =>
    api<SyllabusItem>(`/courses/${courseId}/syllabus`, { method: 'POST', body: JSON.stringify(payload) }),
  updateSyllabus: (courseId: number, itemId: number, payload: SyllabusItemPayload) =>
    api<SyllabusItem>(`/courses/${courseId}/syllabus/${itemId}`, { method: 'PUT', body: JSON.stringify(payload) }),
  removeSyllabus: (courseId: number, itemId: number) =>
    api<void>(`/courses/${courseId}/syllabus/${itemId}`, { method: 'DELETE' }),
}
