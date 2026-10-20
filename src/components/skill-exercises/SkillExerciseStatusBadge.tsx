import type { ExerciseOrigin, ExerciseStatus, PracticeSkill } from '../../skillExerciseTypes'

export const skillLabels: Record<PracticeSkill, string> = {
  READING: 'Đọc hiểu',
  LISTENING: 'Nghe hiểu',
  GRAMMAR: 'Ngữ pháp',
}

export const statusLabels: Record<ExerciseStatus, string> = {
  DRAFT: 'Bản nháp',
  PUBLISHED: 'Đã xuất bản',
  ARCHIVED: 'Đã ẩn',
}

export const originLabels: Record<ExerciseOrigin, string> = {
  AI: 'Gemini',
  MANUAL: 'Thủ công',
}

export default function SkillExerciseStatusBadge({ status }: { status: ExerciseStatus }) {
  return <span className={`se-status se-status--${status.toLowerCase()}`}>{statusLabels[status]}</span>
}

