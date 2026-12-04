import { api } from '../lib/api'
import type { WeekScheduleData } from './teacherDashboardInsightsService'
import type {
  ApplyLiveSchedulePayload,
  ApplyLiveScheduleResponse,
  LiveAttendanceResponse,
  LiveSessionJoinResponse,
  StudentLiveAttendance,
  UpdateLiveAttendancePayload,
} from '../types'

export const liveSessionService = {
  joinLiveSession: (courseId: number, activityId: number) =>
    api<LiveSessionJoinResponse>(`/student/courses/${courseId}/activities/${activityId}/join-live`, {
      method: 'POST',
    }),

  applyRecurringLiveSchedule: (courseId: number, payload: ApplyLiveSchedulePayload) =>
    api<ApplyLiveScheduleResponse>(`/teacher/courses/${courseId}/live-sessions/apply-schedule`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  /** The course teacher's live sessions in all their courses for 7 days from `from`, to avoid clashes when planning. */
  getTeacherSchedule: (courseId: number, from: string) =>
    api<WeekScheduleData>(`/teacher/courses/${courseId}/live-sessions/teacher-schedule?from=${encodeURIComponent(from)}`),

  getLiveAttendances: (courseId: number, activityId: number) =>
    api<LiveAttendanceResponse>(`/teacher/courses/${courseId}/activities/${activityId}/attendances`),

  updateLiveAttendance: (
    courseId: number,
    activityId: number,
    studentId: number,
    payload: UpdateLiveAttendancePayload,
  ) =>
    api<StudentLiveAttendance>(
      `/teacher/courses/${courseId}/activities/${activityId}/attendances/${studentId}`,
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      },
    ),
}

export const {
  joinLiveSession,
  applyRecurringLiveSchedule,
  getLiveAttendances,
  updateLiveAttendance,
} = liveSessionService
