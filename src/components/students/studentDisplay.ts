import type { CourseStudentDetail } from '../../types'

/** Shared presentation helpers for a course enrollment row. */
export function studentName(item: CourseStudentDetail) {
  return item.studentInfo?.fullName || `Học viên #${item.studentInfo?.id ?? item.id}`
}

export function studentInitials(item: CourseStudentDetail) {
  const parts = studentName(item).trim().split(/\s+/)
  const letters = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : parts[0].slice(0, 2)
  return letters.toUpperCase()
}

/** Backend identifies the student by user id in URLs; fall back to the enrollment id for legacy rows. */
export function studentUserId(item: CourseStudentDetail) {
  return item.studentInfo?.id ?? item.id
}

export function isStudentActive(item: CourseStudentDetail) {
  return item.status !== 'INACTIVE'
}

export function assignmentProgress(item: CourseStudentDetail) {
  const done = item.studentProgress?.completedAssignments ?? 0
  const total = item.studentProgress?.totalAssignments ?? 0
  return { done, total, percent: total > 0 ? Math.round(done / total * 100) : 0 }
}

export function formatAverageScore(item: CourseStudentDetail) {
  const score = item.studentProgress?.averageScore
  return score === null || score === undefined ? '—' : Number(score).toFixed(1)
}
