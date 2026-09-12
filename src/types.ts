export type Role = 'ADMIN' | 'TEACHER'
export type Course = {
  id: number;
  name: string;
  teacherId?: number;
  description?: string;
  cefrTarget?: string;
  startDate?: string;
  endDate?: string;
  isActive: boolean;
  students?: number;
  progress?: number
}
export type Topic = { id: number; nameEn: string; nameVi: string; iconUrl?: string | null; isActive: boolean; vocabularyCount: number; masteredCount?: number | null }
export type TopicPayload = { nameEn: string; nameVi: string; iconUrl?: string; isActive?: boolean }
export type ImageUploadResponse = { url: string }
export type PageResponse<T> = { currentPage: number; pageSize: number; totalPages: number; totalElements: number; content: T[] }
export type Vocabulary = {
  id: number
  word: string
  ipaTranscription?: string
  cefrLevel?: string
  definitionVi: string
  imageUrl?: string
  audioUsUrl?: string
  audioUkUrl?: string
  status?: string
  createdAt?: string
}
export type NavItem = { label: string; icon: string; path: string; roles?: Role[] }
