import { api } from '../lib/api'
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
