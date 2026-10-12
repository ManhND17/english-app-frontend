import type { Assignment, AssignmentSubmissionStatus, ModuleType, SpeakingScenario, Topic } from '../types'

export const moduleTypeLabels: Record<ModuleType, string> = {
  PRONUNCIATION: 'Phát âm',
  VOCABULARY: 'Từ vựng',
  SPEAKING: 'Luyện nói AI',
}

export const moduleTypeOptions: ModuleType[] = ['VOCABULARY', 'PRONUNCIATION', 'SPEAKING']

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

export function describeAssignmentTarget(assignment: Assignment, topics: Topic[], scenarios: SpeakingScenario[]) {
  if (assignment.moduleType === 'VOCABULARY') {
    const topic = topics.find(item => item.id === assignment.refId)
    return topic ? `${topic.nameVi} (${topic.nameEn})` : `Chủ đề #${assignment.refId}`
  }
  if (assignment.moduleType === 'SPEAKING') {
    return scenarios.find(item => item.id === assignment.refId)?.titleVi || `Kịch bản #${assignment.refId}`
  }
  return `Từ ví dụ IPA #${assignment.refId}`
}
