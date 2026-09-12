export type Role = 'ADMIN' | 'TEACHER'
export type Course = { id: number; name: string; teacherId?: number; description?: string; cefrTarget?: string; startDate?: string; endDate?: string; isActive: boolean; students?: number; progress?: number }
export type PageResponse<T> = { currentPage: number; pageSize: number; totalPages: number; totalElements: number; content: T[] }
export type NavItem = { label: string; icon: string; path: string; roles?: Role[] }
