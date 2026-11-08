import { api } from '../lib/api'
import type {
  CopyCourseWeekPayload,
  CourseWeek, CourseWeekActivity, CourseWeekActivityPayload, CourseWeekDetail, CourseWeekPayload, CourseWeekProgress,
  MoveCourseWeekActivityPayload, ReorderCourseWeeksPayload,
  SuggestCourseWeekPayload,
} from '../types'

const base = (courseId: number) => `/courses/${courseId}/weeks`

/** Weekly plan of a course: weeks → days → activities; publishing a week makes the day's assignments. */
export const courseWeekService = {
  list: (courseId: number) => api<CourseWeek[]>(base(courseId)),
  details: (courseId: number) => api<CourseWeekDetail[]>(`${base(courseId)}/details`),
  detail: (courseId: number, weekId: number) => api<CourseWeekDetail>(`${base(courseId)}/${weekId}`),
  create: (courseId: number, payload: CourseWeekPayload) =>
    api<CourseWeek>(base(courseId), { method: 'POST', body: JSON.stringify(payload) }),
  update: (courseId: number, weekId: number, payload: CourseWeekPayload) =>
    api<CourseWeek>(`${base(courseId)}/${weekId}`, { method: 'PUT', body: JSON.stringify(payload) }),
  reorder: (courseId: number, payload: ReorderCourseWeeksPayload) =>
    api<CourseWeek[]>(`${base(courseId)}/reorder`, { method: 'PUT', body: JSON.stringify(payload) }),
  remove: (courseId: number, weekId: number) => api<void>(`${base(courseId)}/${weekId}`, { method: 'DELETE' }),
  publish: (courseId: number, weekId: number) => api<CourseWeek>(`${base(courseId)}/${weekId}/publish`, { method: 'POST' }),
  progress: (courseId: number, weekId: number) => api<CourseWeekProgress>(`${base(courseId)}/${weekId}/progress`),
  addActivity: (courseId: number, weekId: number, payload: CourseWeekActivityPayload) =>
    api<CourseWeekActivity>(`${base(courseId)}/${weekId}/activities`, { method: 'POST', body: JSON.stringify(payload) }),
  updateActivity: (courseId: number, weekId: number, activityId: number, payload: CourseWeekActivityPayload) =>
    api<CourseWeekActivity>(`${base(courseId)}/${weekId}/activities/${activityId}`, { method: 'PUT', body: JSON.stringify(payload) }),
  moveActivity: (courseId: number, weekId: number, activityId: number, payload: MoveCourseWeekActivityPayload) =>
    api<CourseWeekActivity>(`${base(courseId)}/${weekId}/activities/${activityId}/move`, { method: 'PUT', body: JSON.stringify(payload) }),
  removeActivity: (courseId: number, weekId: number, activityId: number) =>
    api<void>(`${base(courseId)}/${weekId}/activities/${activityId}`, { method: 'DELETE' }),
  suggest: (courseId: number, payload: SuggestCourseWeekPayload) =>
    api<CourseWeekDetail>(`${base(courseId)}/suggest`, { method: 'POST', body: JSON.stringify(payload) }),
  copy: (courseId: number, weekId: number, payload: CopyCourseWeekPayload) =>
    api<CourseWeekDetail>(`${base(courseId)}/${weekId}/copy`, { method: 'POST', body: JSON.stringify(payload) }),
}
