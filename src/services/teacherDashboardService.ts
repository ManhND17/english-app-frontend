import { assignmentService } from './assignmentService'
import { classroomContentService } from './classroomContentService'
import { courseService } from './courseService'
import type { Assignment, Course, SyllabusItem } from '../types'

export interface TeacherCourseSummary {
  course: Course
  activeStudents: number
  totalStudents: number
  assignments: Assignment[]
  lessons: SyllabusItem[]
  /** Submissions waiting for a grade (includes late ones). */
  pendingGrading: number
}

export interface TeacherDashboardData {
  courses: TeacherCourseSummary[]
  /** Courses whose detail requests failed; the rest of the dashboard still renders. */
  failedCourses: number
}

/** Upper bounds keep the fan-out small; a teacher rarely has more classes than this. */
const MAX_COURSES = 30
const PAGE_SIZE = 100

/**
 * Builds the teacher overview from existing endpoints (no dedicated dashboard API yet):
 * the teacher's courses, then per course the enrolment counts, assignments with submission stats and lessons.
 */
export async function loadTeacherDashboard(): Promise<TeacherDashboardData> {
  const courses = ((await courseService.listForTeacher({ size: MAX_COURSES })).content || []).slice(0, MAX_COURSES)
  const results = await Promise.allSettled(courses.map(async course => {
    const [all, active, assignments, lessons] = await Promise.all([
      courseService.getStudents(course.id, { size: 1 }),
      courseService.getStudents(course.id, { size: 1, status: 'ACTIVE' }),
      assignmentService.list(course.id, { size: PAGE_SIZE }),
      classroomContentService.listSyllabus(course.id, { size: PAGE_SIZE }),
    ])
    const assignmentList = assignments.content || []
    return {
      course,
      totalStudents: all.totalElements || 0,
      activeStudents: active.totalElements || 0,
      assignments: assignmentList,
      lessons: lessons.content || [],
      pendingGrading: assignmentList.reduce((sum, item) => sum + Math.max(0, (item.submissionStats?.submittedCount ?? 0) - (item.submissionStats?.gradedCount ?? 0)), 0),
    } satisfies TeacherCourseSummary
  }))
  return {
    courses: results.flatMap(result => (result.status === 'fulfilled' ? [result.value] : [])),
    failedCourses: results.filter(result => result.status === 'rejected').length,
  }
}
