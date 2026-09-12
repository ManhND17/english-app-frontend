import type { Role } from '../types'

export function useAuth() {
  const role = (localStorage.getItem('digiworld.role') || 'ADMIN') as Role
  return { role, isAdmin: role === 'ADMIN', isTeacher: role === 'TEACHER' }
}
