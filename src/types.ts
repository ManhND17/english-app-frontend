export type Role = 'ADMIN' | 'TEACHER'
export type Course = { id: number; name: string; teacherId?: number; description: string; cefrTarget: string; isActive: boolean; students: number; progress: number }
export type NavItem = { label: string; icon: string; path: string; roles?: Role[] }
