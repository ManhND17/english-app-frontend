import type { AdminTeacherLoad } from '../../types'

export const teacherNameOf = (teacher: AdminTeacherLoad) => teacher.fullName?.trim() || teacher.email
