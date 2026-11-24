import type { LearnerSkillCode, LearningEventType } from '../../types'

export const SKILL_LABEL: Record<LearnerSkillCode, string> = {
  VOCABULARY: 'Từ vựng',
  SPEAKING: 'Nói',
  PRONUNCIATION: 'Phát âm',
  READING: 'Đọc',
  LISTENING: 'Nghe',
  GRAMMAR: 'Ngữ pháp',
}

export const ACTIVITY_LABEL: Record<LearningEventType, string> = {
  PLACEMENT_COMPLETED: 'Làm bài kiểm tra đầu vào',
  VOCAB_REVIEWED: 'Ôn flashcard',
  VOCAB_ROUND_COMPLETED: 'Chơi mini-game từ vựng',
  PRONUNCIATION_PRACTICED: 'Luyện phát âm',
  SPEAKING_SESSION_EVALUATED: 'Luyện nói với AI',
  SKILL_EXERCISE_COMPLETED: 'Làm bài luyện kỹ năng',
  ASSIGNMENT_GRADED: 'Bài tập được chấm',
  ROADMAP_GENERATED: 'Sinh lộ trình học',
  ROADMAP_MODULE_COMPLETED: 'Hoàn thành module lộ trình',
  ROADMAP_WEEK_COMPLETED: 'Hoàn thành tuần lộ trình',
  ROADMAP_COMPLETED: 'Hoàn thành lộ trình',
}
