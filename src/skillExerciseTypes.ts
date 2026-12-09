import type { ContentScope } from './types'
import type { CefrLevel } from './types'

export type PracticeSkill = 'READING' | 'LISTENING' | 'GRAMMAR'
export type ExerciseStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'
export type ExerciseOrigin = 'AI' | 'MANUAL'
export type ExerciseItemType =
  | 'MULTIPLE_CHOICE'
  | 'TRUE_FALSE_NG'
  | 'FILL_BLANK'
  | 'MATCHING'
  | 'ERROR_CORRECTION'
  | 'ORDERING'

export type ExerciseContentIssue = {
  code: string
  field: string
  itemPosition?: number | null
  message: string
}

export type ExerciseContentValidation = {
  valid: boolean
  errors: ExerciseContentIssue[]
  warnings: ExerciseContentIssue[]
}

export type GrammarReferenceItem = {
  id: string
  code: string
  item: string
  sentenceType?: string | null
  cefrj?: string | null
  coreInventory?: string | null
  egp?: string | null
}

export type GrammarPointReference = {
  /** Content source code: CEFRJ_GRAMMAR, or PROJECT_AUTHORED when the profile has no matching item. */
  sourceCode: string
  items: GrammarReferenceItem[]
  note?: string | null
}

export type GrammarPoint = {
  id: number
  code: string
  nameVi: string
  nameEn: string
  cefrLevel: CefrLevel
  summaryVi?: string | null
  sortOrder: number
  reference?: GrammarPointReference | null
}

export type SkillExerciseOption = { key: string; text: string }
export type SkillExerciseMatchSide = { key: string; text: string }

export type SkillExerciseItem = {
  id?: number
  position: number
  itemType: ExerciseItemType
  prompt: Record<string, unknown>
  options?: SkillExerciseOption[] | null
  expectedAnswer: string
  acceptedAnswers?: string[] | null
  explanationVi?: string | null
}

export type SkillExerciseSummary = {
  id: number
  skill: PracticeSkill
  cefrLevel: CefrLevel
  topicId?: number | null
  topicName?: string | null
  grammarPointId?: number | null
  grammarPointCode?: string | null
  title: string
  estimatedMinutes: number
  contentScope?: ContentScope | null
  status: ExerciseStatus
  version: number
  previousVersionId?: number | null
  origin: ExerciseOrigin
  sourceCode?: string | null
  createdById?: number | null
  publishedById?: number | null
  publishedAt?: string | null
  createdAt: string
  updatedAt: string
  lockVersion: number
}

export type SkillExerciseDetail = SkillExerciseSummary & {
  grammarPointName?: string | null
  passage?: string | null
  transcript?: string | null
  audioUrl?: string | null
  audioDurationSeconds?: number | null
  createdBy?: { id: number; email: string; fullName?: string | null } | null
  publishedBy?: { id: number; email: string; fullName?: string | null } | null
  items: SkillExerciseItem[]
  publishValidation: ExerciseContentValidation
}

export type SkillExerciseItemPayload = {
  position: number
  itemType: ExerciseItemType
  prompt: Record<string, unknown>
  options?: SkillExerciseOption[] | null
  expectedAnswer: string
  acceptedAnswers?: string[] | null
  explanationVi?: string | null
}

export type SkillExerciseUpsertPayload = {
  skill: PracticeSkill
  cefrLevel: CefrLevel
  topicId?: number | null
  grammarPointId?: number | null
  title: string
  passage?: string | null
  transcript?: string | null
  estimatedMinutes: number
  contentScope?: ContentScope | null
  lockVersion?: number | null
  items: SkillExerciseItemPayload[]
}

export type SkillExerciseGeneratePayload = {
  skill: PracticeSkill
  cefr: CefrLevel
  topicId?: number | null
  grammarPointId?: number | null
  count: number
}

export type SkillExerciseGenerationFailure = {
  variant: number
  reasonCode: string
  reason: string
  validationErrors: ExerciseContentIssue[]
}

export type SkillExerciseGenerationWarning = {
  variant: number
  exerciseId: number
  code: string
  message: string
}

export type SkillExerciseGenerationResponse = {
  requestedCount: number
  generatedCount: number
  failedCount: number
  generated: SkillExerciseDetail[]
  failed: SkillExerciseGenerationFailure[]
  warnings: SkillExerciseGenerationWarning[]
}

export type SkillExerciseFilters = {
  skill?: PracticeSkill | ''
  cefrLevel?: CefrLevel | ''
  status?: ExerciseStatus | ''
  topicId?: number | ''
  grammarPointId?: number | ''
  keyword?: string
  page?: number
  size?: number
  sort?: string
}

/** A published exercise a teacher can assign (GET /teacher/skill-exercises). */
export type SkillExerciseCatalogItem = {
  id: number
  skill: PracticeSkill
  cefrLevel: CefrLevel
  title: string
  topicId?: number | null
  topicName?: string | null
  grammarPointId?: number | null
  grammarPointName?: string | null
  estimatedMinutes: number
  contentScope?: ContentScope | null
  audioDurationSeconds?: number | null
}

/** One graded question of a submitted attempt. */
export type SkillExerciseItemResult = {
  id: number
  position: number
  itemType: ExerciseItemType
  prompt: Record<string, unknown>
  options?: SkillExerciseOption[] | null
  /** null when left blank */
  answer?: string | null
  correct: boolean
  expectedAnswer: string
  explanationVi?: string | null
}

/** A submitted attempt: score, every question graded, and the transcript of a listening exercise. */
export type SkillExerciseResult = {
  attemptId: number
  attemptNo: number
  exerciseId: number
  skill: PracticeSkill
  cefrLevel: CefrLevel
  title: string
  score: number
  correctCount: number
  totalCount: number
  durationSeconds?: number | null
  listenCount?: number | null
  startedAt: string
  submittedAt: string
  passage?: string | null
  transcript?: string | null
  audioUrl?: string | null
  items: SkillExerciseItemResult[]
}

/** One submitted attempt in a student's history. */
export type SkillExerciseAttemptSummary = {
  attemptId: number
  attemptNo: number
  exerciseId: number
  skill: PracticeSkill
  cefrLevel: CefrLevel
  title: string
  score: number
  correctCount: number
  totalCount: number
  durationSeconds?: number | null
  submittedAt: string
}

/** A student's practice in one skill, for the teacher. */
export type StudentSkillPracticeSkill = {
  skill: PracticeSkill
  attemptCount: number
  exerciseCount: number
  averageScore?: number | null
  lastSubmittedAt?: string | null
}

export type StudentSkillPractice = { skills: StudentSkillPracticeSkill[] }
