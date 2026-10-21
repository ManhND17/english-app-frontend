import type { Assignment, AssignmentSubmissionStatus, ModuleType, SpeakingScenario, Topic } from '../types'
import type { PracticeSkill, SkillExerciseCatalogItem } from '../skillExerciseTypes'

export const moduleTypeLabels: Record<ModuleType, string> = {
  PRONUNCIATION: 'Phát âm',
  VOCABULARY: 'Từ vựng',
  SPEAKING: 'Luyện nói AI',
  READING: 'Đọc',
  LISTENING: 'Nghe',
  GRAMMAR: 'Ngữ pháp',
}

export const moduleTypeOptions: ModuleType[] = ['VOCABULARY', 'PRONUNCIATION', 'SPEAKING', 'READING', 'LISTENING', 'GRAMMAR']

/** Reading, listening and grammar assignments point at a published skill exercise (refId = exercise id). */
export const skillOfModule = (moduleType: ModuleType): PracticeSkill | null =>
  moduleType === 'READING' || moduleType === 'LISTENING' || moduleType === 'GRAMMAR' ? moduleType : null

export const submissionStatusLabels: Record<AssignmentSubmissionStatus, string> = {
  SUBMITTED: 'Chờ chấm',
  LATE: 'Nộp trễ',
  GRADED: 'Đã chấm',
}

export type DeadlineState = 'none' | 'open' | 'soon' | 'overdue'

const SOON_MS = 24 * 60 * 60 * 1000

export function getDeadlineState(deadlineAt?: string | null, now: number = Date.now()): DeadlineState {
  if (!deadlineAt) return 'none'
  const diff = new Date(deadlineAt).getTime() - now
  if (Number.isNaN(diff)) return 'none'
  if (diff < 0) return 'overdue'
  return diff <= SOON_MS ? 'soon' : 'open'
}

export const formatScore = (score?: number | null) => score === null || score === undefined
  ? '—'
  : new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 }).format(score)

export function describeAssignmentTarget(assignment: Assignment, topics: Topic[], scenarios: SpeakingScenario[],
  exercises: SkillExerciseCatalogItem[] = []) {
  if (assignment.moduleType === 'VOCABULARY') {
    const topic = topics.find(item => item.id === assignment.refId)
    return topic ? `${topic.nameVi} (${topic.nameEn})` : `Chủ đề #${assignment.refId}`
  }
  if (assignment.moduleType === 'SPEAKING') {
    return scenarios.find(item => item.id === assignment.refId)?.titleVi || `Kịch bản #${assignment.refId}`
  }
  if (skillOfModule(assignment.moduleType)) {
    // An exercise replaced after it was assigned is no longer in the published catalog.
    return exercises.find(item => item.id === assignment.refId)?.title || `Bài luyện #${assignment.refId}`
  }
  return `Từ ví dụ IPA #${assignment.refId}`
}
