import { api } from '../lib/api'
import type { Assignment, Course, CoursePayload, CourseStudentDetail, CourseStudentStatus, CourseStudentSummary, FinalAssessment, PageResponse, ProgressRange, StudentActivity, TeacherStudentProgress, UserSummary, RoadmapHistoryItem, TestHistoryItem, TestDetail } from '../types'

export interface CourseListParams {
  page?: number
  size?: number
  teacherId?: number
}

export interface CourseStudentListParams {
  page?: number
  size?: number
  keyword?: string
  status?: string
}

export const courseService = {
  // Lấy danh sách khóa học cho Admin (có thể lọc theo teacherId)
  listForAdmin: (params: CourseListParams = {}) => {
    const page = params.page ?? 0
    const size = params.size ?? 10
    if (params.teacherId) {
      return api<PageResponse<Course>>(`/admin/courses/teacher/${params.teacherId}?page=${page}&size=${size}`)
    }
    return api<PageResponse<Course>>(`/admin/courses?page=${page}&size=${size}`)
  },

  // Lấy danh sách khóa học cho Giáo viên hiện tại
  listForTeacher: (params: CourseListParams = {}) => {
    const page = params.page ?? 0
    const size = params.size ?? 10
    return api<PageResponse<Course>>(`/teacher/courses?page=${page}&size=${size}`)
  },

  // Chi tiết một khóa học cho giáo viên phụ trách
  getById: (id: number) => api<Course>(`/teacher/courses/${id}`),

  // Chi tiết một khóa học cho ADMIN
  getForAdmin: (id: number) => api<Course>(`/admin/courses/${id}`),

  // Tạo khóa học mới (ADMIN)
  create: (payload: CoursePayload) =>
    api<Course>('/admin/courses', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Cập nhật thông tin khóa học (ADMIN)
  update: (id: number, payload: CoursePayload) =>
    api<Course>(`/admin/courses/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  // Kích hoạt / Tạm ngưng khóa học (ADMIN)
  setActive: (id: number, active: boolean) =>
    api<Course>(`/admin/courses/${id}/${active ? 'activate' : 'deactivate'}`, {
      method: 'PATCH',
    }),

  // Xóa khóa học (ADMIN)
  remove: (id: number) =>
    api<void>(`/admin/courses/${id}`, {
      method: 'DELETE',
    }),

  // Lấy danh sách giáo viên để chọn phân công
  getTeachers: async (): Promise<UserSummary[]> => {
    try {
      const res = await api<PageResponse<UserSummary>>('/admin/users?role=TEACHER&size=100&page=0')
      return res.content || []
    } catch {
      return []
    }
  },

  // Lấy danh sách học viên trong khóa học
  getStudents: (courseId: number, params: CourseStudentListParams = {}) => {
    const query = new URLSearchParams({
      page: String(params.page ?? 0),
      size: String(params.size ?? 10),
    })
    if (params.keyword) query.set('keyword', params.keyword)
    if (params.status) query.set('status', params.status)
    return api<PageResponse<CourseStudentDetail>>(`/teacher/courses/${courseId}/students?${query}`)
  },

  getStudentSummary: (courseId: number) => api<CourseStudentSummary>(`/teacher/courses/${courseId}/students/summary`),

  searchStudentCandidates: (courseId: number, params: { keyword?: string; page?: number; size?: number } = {}) => {
    const query = new URLSearchParams({ page: String(params.page ?? 0), size: String(params.size ?? 10) })
    if (params.keyword) query.set('keyword', params.keyword)
    return api<PageResponse<UserSummary>>(`/teacher/courses/${courseId}/student-candidates?${query}`)
  },

  // Thêm học viên vào khóa học
  addStudent: (courseId: number, studentId: number) =>
    api<void>(`/teacher/courses/${courseId}/students`, {
      method: 'POST',
      body: JSON.stringify({ studentId }),
    }),

  // Đổi trạng thái tham gia của học viên trong khóa (ACTIVE / INACTIVE)
  updateStudentStatus: (courseId: number, studentId: number, status: CourseStudentStatus) =>
    api<void>(`/teacher/courses/${courseId}/students/${studentId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  // Xóa học viên khỏi khóa học
  removeStudent: (courseId: number, studentId: number) =>
    api<void>(`/teacher/courses/${courseId}/students/${studentId}`, {
      method: 'DELETE',
    }),
  /** Learner-wide progress (roadmap, streak, CEFR, skills, daily history) of a student in one of the teacher's courses. */
  getStudent: (courseId: number, studentId: number) =>
    api<CourseStudentDetail>(`/teacher/courses/${courseId}/students/${studentId}`),

  /** Every assignment of the course with this student's submission (`mySubmission`). */
  getStudentAssignments: (courseId: number, studentId: number) =>
    api<PageResponse<Assignment>>(`/teacher/courses/${courseId}/students/${studentId}/assignments?size=100`),

  /** The student's activities on `date` (yyyy-MM-dd), newest first. */
  getStudentActivities: (studentId: number, date: string) =>
    api<StudentActivity>(`/teacher/students/${studentId}/activities?date=${date}`),

  /** Every roadmap of the student, newest first (the current one included). */
  getStudentRoadmaps: (studentId: number) => api<RoadmapHistoryItem[]>(`/teacher/students/${studentId}/roadmaps`),

  /** One roadmap of the student with the progress saved for it, in the shape of the current one. */
  getStudentRoadmap: (studentId: number, version: number) =>
    api<NonNullable<TeacherStudentProgress['roadmap']>>(`/teacher/students/${studentId}/roadmaps/${version}`),

  /** Placement and final tests of the student, newest first. */
  getStudentTests: (studentId: number) => api<TestHistoryItem[]>(`/teacher/students/${studentId}/tests`),

  /** One test with every answered question. */
  getStudentTest: (studentId: number, sessionId: number) => api<TestDetail>(`/teacher/students/${studentId}/tests/${sessionId}`),

  getStudentProgress: (studentId: number, range: ProgressRange = '30d') =>
    api<TeacherStudentProgress>(`/teacher/students/${studentId}/progress?range=${range}`),
  /** End-of-roadmap reports of a student, newest first. */
  getStudentFinalAssessments: (studentId: number) =>
    api<FinalAssessment[]>(`/teacher/students/${studentId}/final-assessments`),
}
