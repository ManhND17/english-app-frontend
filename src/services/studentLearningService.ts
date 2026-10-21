import { api } from '../lib/api'
import type { PracticeSkill, SkillExerciseAttemptSummary, SkillExerciseResult, StudentSkillPractice } from '../skillExerciseTypes'
import type { LearningStatus, PageResponse, SpeakingSessionReport, StudentPronunciation, StudentPronunciationPractice, StudentSpeakingSession, StudentVocabulary, StudentWord } from '../types'

const base = (studentId: number) => `/teacher/students/${studentId}`

/** Teacher's view of one student's vocabulary, pronunciation and speaking practice (student detail page tabs). */
export const studentLearningService = {
  vocabulary: (studentId: number) => api<StudentVocabulary>(`${base(studentId)}/vocabulary`),

  words: (studentId: number, params: { status?: LearningStatus; topicId?: number; page?: number; size?: number } = {}) => {
    const query = new URLSearchParams({ page: String(params.page ?? 0), size: String(params.size ?? 20) })
    if (params.status) query.set('status', params.status)
    if (params.topicId) query.set('topicId', String(params.topicId))
    return api<PageResponse<StudentWord>>(`${base(studentId)}/vocabulary/words?${query}`)
  },

  pronunciation: (studentId: number) => api<StudentPronunciation>(`${base(studentId)}/pronunciation`),

  pronunciationPractices: (studentId: number, params: { phonemeId?: number; page?: number; size?: number } = {}) => {
    const query = new URLSearchParams({ page: String(params.page ?? 0), size: String(params.size ?? 20) })
    if (params.phonemeId) query.set('phonemeId', String(params.phonemeId))
    return api<PageResponse<StudentPronunciationPractice>>(`${base(studentId)}/pronunciation/practices?${query}`)
  },

  speakingSessions: (studentId: number, page = 0, size = 10) =>
    api<PageResponse<StudentSpeakingSession>>(`${base(studentId)}/speaking-sessions?page=${page}&size=${size}`),

  speakingSession: (studentId: number, sessionId: number) =>
    api<SpeakingSessionReport>(`${base(studentId)}/speaking-sessions/${sessionId}`),

  skillPractice: (studentId: number) => api<StudentSkillPractice>(`${base(studentId)}/skill-exercises`),

  skillAttempts: (studentId: number, params: { skill?: PracticeSkill; page?: number; size?: number } = {}) => {
    const query = new URLSearchParams({ page: String(params.page ?? 0), size: String(params.size ?? 20) })
    if (params.skill) query.set('skill', params.skill)
    return api<PageResponse<SkillExerciseAttemptSummary>>(`${base(studentId)}/skill-exercises/attempts?${query}`)
  },

  skillAttempt: (studentId: number, attemptId: number) =>
    api<SkillExerciseResult>(`${base(studentId)}/skill-exercises/attempts/${attemptId}`),
}
