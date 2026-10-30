import type { Assignment, AssignmentSubmission, Course, CourseStudentDetail, ModuleType, SyllabusItem, TeachingMaterial } from '../types'
import { assignmentService } from './assignmentService'
import { classroomContentService } from './classroomContentService'
import { courseService } from './courseService'

export interface SubmissionActivityDay {
  date: string
  submitted: number
  graded: number
}

export interface SkillSummary {
  moduleType: ModuleType
  averageScore: number | null
  attempts: number
  assignmentCount: number
}

export type AtRiskReason = 'INACTIVE' | 'LOW_SCORE' | 'LATE_SUBMISSIONS'

export interface AtRiskStudent {
  studentId: number
  fullName: string
  courseId: number
  courseName: string
  reason: AtRiskReason
  detail: string
}

export type ActivityType = 'SUBMITTED' | 'GRADED' | 'ENROLLED' | 'MATERIAL_UPLOADED'

export interface RecentActivity {
  id: string
  type: ActivityType
  actorName: string
  courseName: string
  targetTitle: string
  occurredAt: string
}

export interface TeacherCourseSummary {
  course: Course
  activeStudents: number
  totalStudents: number
  assignments: Assignment[]
  lessons: SyllabusItem[]
  pendingGrading: number
}

export interface TeacherDashboardData {
  courses: TeacherCourseSummary[]
  failedCourses: number
  activity: SubmissionActivityDay[]
  skills: SkillSummary[]
  atRisk: AtRiskStudent[]
  feed: RecentActivity[]
}

const MAX_COURSES = 30
const PAGE_SIZE = 100
const MAX_SUBMISSION_QUERIES = 15
const ACTIVITY_DAYS = 14
const DAY_MS = 24 * 60 * 60 * 1000

const ALL_MODULES: ModuleType[] = ['PRONUNCIATION', 'VOCABULARY', 'SPEAKING', 'READING', 'LISTENING', 'GRAMMAR']

function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function parseDateKey(iso?: string | null): string | null {
  if (!iso) return null
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso
  const parsed = new Date(iso)
  if (Number.isNaN(parsed.getTime())) return null
  return toDateKey(parsed)
}

export async function loadTeacherDashboard(): Promise<TeacherDashboardData> {
  const courses = ((await courseService.listForTeacher({ size: MAX_COURSES })).content || []).slice(0, MAX_COURSES)

  const courseResults = await Promise.allSettled(
    courses.map(async course => {
      const [studentsRes, assignmentsRes, lessonsRes, materialsRes] = await Promise.all([
        courseService.getStudents(course.id, { size: PAGE_SIZE }),
        assignmentService.list(course.id, { size: PAGE_SIZE }),
        classroomContentService.listSyllabus(course.id, { size: PAGE_SIZE }),
        classroomContentService.listMaterials(course.id).catch(() => [] as TeachingMaterial[]),
      ])
      const studentList = studentsRes.content || []
      const activeStudentCount = studentList.filter(s => s.status === 'ACTIVE').length
      const assignmentList = assignmentsRes.content || []

      return {
        summary: {
          course,
          totalStudents: studentsRes.totalElements || studentList.length,
          activeStudents: studentsRes.totalElements > studentList.length ? activeStudentCount : activeStudentCount,
          assignments: assignmentList,
          lessons: lessonsRes.content || [],
          pendingGrading: assignmentList.reduce(
            (sum, item) => sum + Math.max(0, (item.submissionStats?.submittedCount ?? 0) - (item.submissionStats?.gradedCount ?? 0)),
            0
          ),
        } satisfies TeacherCourseSummary,
        students: studentList,
        materials: materialsRes || [],
      }
    })
  )

  const fulfilled = courseResults.flatMap(r => (r.status === 'fulfilled' ? [r.value] : []))
  const failedCourses = courseResults.filter(r => r.status === 'rejected').length
  const summaries = fulfilled.map(item => item.summary)

  const assignmentsWithSubmissions = fulfilled
    .flatMap(item =>
      item.summary.assignments
        .filter(a => (a.submissionStats?.submittedCount ?? 0) > 0)
        .map(assignment => ({ course: item.summary.course, assignment }))
    )
    .sort((a, b) => (b.assignment.id - a.assignment.id))
    .slice(0, MAX_SUBMISSION_QUERIES)

  const submissionResults = await Promise.allSettled(
    assignmentsWithSubmissions.map(async ({ course, assignment }) => {
      const res = await assignmentService.listSubmissions(course.id, assignment.id, { size: 50 })
      return {
        course,
        assignment,
        submissions: res.content || [],
      }
    })
  )

  const loadedSubmissions: Array<{ course: Course; assignment: Assignment; submission: AssignmentSubmission }> =
    submissionResults.flatMap(r =>
      r.status === 'fulfilled'
        ? r.value.submissions.map(submission => ({
            course: r.value.course,
            assignment: r.value.assignment,
            submission,
          }))
        : []
    )

  const now = new Date()
  const dayBuckets = new Map<string, SubmissionActivityDay>()
  for (let i = ACTIVITY_DAYS - 1; i >= 0; i--) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i)
    const key = toDateKey(day)
    dayBuckets.set(key, { date: key, submitted: 0, graded: 0 })
  }

  for (const { submission } of loadedSubmissions) {
    const subKey = parseDateKey(submission.submittedAt)
    if (subKey && dayBuckets.has(subKey)) {
      dayBuckets.get(subKey)!.submitted += 1
    }
    if (submission.status === 'GRADED') {
      const gradeKey = parseDateKey(submission.commentedAt || submission.updatedAt || submission.submittedAt)
      if (gradeKey && dayBuckets.has(gradeKey)) {
        dayBuckets.get(gradeKey)!.graded += 1
      }
    }
  }

  const skillAccumulator = new Map<ModuleType, { totalScore: number; gradedCount: number; attempts: number; assignmentCount: number }>()
  for (const mod of ALL_MODULES) {
    skillAccumulator.set(mod, { totalScore: 0, gradedCount: 0, attempts: 0, assignmentCount: 0 })
  }

  for (const summary of summaries) {
    for (const assignment of summary.assignments) {
      const bucket = skillAccumulator.get(assignment.moduleType)
      if (!bucket) continue
      bucket.assignmentCount += 1
      bucket.attempts += assignment.submissionStats?.submittedCount ?? 0
    }
  }

  for (const { assignment, submission } of loadedSubmissions) {
    if (submission.score !== null && submission.score !== undefined) {
      const bucket = skillAccumulator.get(assignment.moduleType)
      if (bucket) {
        bucket.totalScore += submission.score
        bucket.gradedCount += 1
      }
    }
  }

  const skills: SkillSummary[] = ALL_MODULES
    .map(moduleType => {
      const bucket = skillAccumulator.get(moduleType)!
      return {
        moduleType,
        averageScore: bucket.gradedCount > 0 ? Math.round(bucket.totalScore / bucket.gradedCount) : null,
        attempts: bucket.attempts,
        assignmentCount: bucket.assignmentCount,
      }
    })
    .filter(s => s.assignmentCount > 0 || s.attempts > 0)

  const seenStudentIds = new Set<number>()
  const atRiskCandidates: Array<AtRiskStudent & { priority: number }> = []

  for (const { summary, students } of fulfilled) {
    for (const row of students) {
      if (row.status !== 'ACTIVE') continue
      const studentId = row.studentInfo?.id ?? row.id
      if (seenStudentIds.has(studentId)) continue
      const fullName = row.studentInfo?.fullName || `Học viên #${studentId}`
      const avg = row.averageScore
      const missing = Math.max(0, (row.totalAssignments ?? 0) - (row.completedAssignments ?? 0))
      const lastAct = row.studentProgress?.lastActivityDate ? new Date(row.studentProgress.lastActivityDate).getTime() : NaN
      const idleDays = !Number.isNaN(lastAct) ? Math.floor((Date.now() - lastAct) / DAY_MS) : null

      if (avg !== null && avg !== undefined && avg < 60) {
        seenStudentIds.add(studentId)
        atRiskCandidates.push({
          studentId,
          fullName,
          courseId: summary.course.id,
          courseName: summary.course.name,
          reason: 'LOW_SCORE',
          detail: `Điểm TB ${Math.round(avg)}/100`,
          priority: 1,
        })
      } else if (missing >= 2) {
        seenStudentIds.add(studentId)
        atRiskCandidates.push({
          studentId,
          fullName,
          courseId: summary.course.id,
          courseName: summary.course.name,
          reason: 'LATE_SUBMISSIONS',
          detail: `Chưa nộp ${missing} bài tập`,
          priority: 2,
        })
      } else if (idleDays !== null && idleDays >= 5) {
        seenStudentIds.add(studentId)
        atRiskCandidates.push({
          studentId,
          fullName,
          courseId: summary.course.id,
          courseName: summary.course.name,
          reason: 'INACTIVE',
          detail: `Không học ${idleDays} ngày`,
          priority: 3,
        })
      }
    }
  }

  const atRisk: AtRiskStudent[] = atRiskCandidates
    .sort((a, b) => a.priority - b.priority)
    .slice(0, 5)
    .map(({ priority: _priority, ...rest }) => rest)

  const feedEvents: RecentActivity[] = []

  for (const { course, assignment, submission } of loadedSubmissions) {
    const actor = submission.studentInfo?.fullName || `Học viên #${submission.studentId}`
    if (submission.status === 'GRADED' && (submission.commentedAt || submission.updatedAt)) {
      feedEvents.push({
        id: `graded-${submission.id}`,
        type: 'GRADED',
        actorName: actor,
        courseName: course.name,
        targetTitle: assignment.title,
        occurredAt: (submission.commentedAt || submission.updatedAt) as string,
      })
    } else if (submission.submittedAt) {
      feedEvents.push({
        id: `sub-${submission.id}`,
        type: 'SUBMITTED',
        actorName: actor,
        courseName: course.name,
        targetTitle: assignment.title,
        occurredAt: submission.submittedAt,
      })
    }
  }

  for (const { summary, students, materials } of fulfilled) {
    for (const student of students as CourseStudentDetail[]) {
      if (!student.joinedAt) continue
      feedEvents.push({
        id: `enr-${summary.course.id}-${student.id}`,
        type: 'ENROLLED',
        actorName: student.studentInfo?.fullName || `Học viên #${student.id}`,
        courseName: summary.course.name,
        targetTitle: summary.course.name,
        occurredAt: student.joinedAt,
      })
    }
    for (const mat of materials) {
      if (!mat.uploadedAt) continue
      feedEvents.push({
        id: `mat-${mat.id}`,
        type: 'MATERIAL_UPLOADED',
        actorName: 'Giáo viên',
        courseName: summary.course.name,
        targetTitle: mat.title,
        occurredAt: mat.uploadedAt,
      })
    }
  }

  const feed = feedEvents
    .filter(item => !Number.isNaN(new Date(item.occurredAt).getTime()))
    .sort((a, b) => new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime())
    .slice(0, 6)

  return {
    courses: summaries,
    failedCourses,
    activity: Array.from(dayBuckets.values()),
    skills,
    atRisk,
    feed,
  }
}
