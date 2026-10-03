export type Role = 'ADMIN' | 'TEACHER' | 'STUDENT'

export interface UserProfile {
  id: number
  email: string
  fullName: string
  phone?: string | null
  role: Role
  avatarUrl?: string | null
  provider?: string | null
  locale?: string | null
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface AccountDeletionResponse {
  requestId: number
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED'
  requestedAt: string
  scheduledAt: string
  completedAt: string | null
}

export interface UpdateProfilePayload {
  fullName: string
  phone?: string | null
  avatarUrl?: string | null
}

export interface ChangePasswordPayload {
  oldPassword: string
  newPassword: string
  confirmPassword: string
}

export interface UserCreateParams {
  email: string
  password: string
  fullName: string
  phone?: string
  role: Role
}

export interface UserUpdateParams {
  fullName?: string
  phone?: string
  avatarUrl?: string
  role?: Role
  isActive?: boolean
}

export type CefrLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2'

export interface Course {
  id: number
  name: string
  teacher?: Pick<UserSummary, 'id' | 'fullName' | 'email' | 'avatarUrl'>
  description?: string
  cefrTarget?: CefrLevel
  startDate?: string
  endDate?: string
  isActive: boolean
  createdAt?: string
  updatedAt?: string
  students?: number
  progress?: number
}

export interface CoursePayload {
  name: string
  teacherId: number | ''
  description?: string
  cefrTarget?: CefrLevel | ''
  startDate?: string
  endDate?: string
  isActive: boolean
}

export interface UserSummary {
  id: number
  fullName: string
  email: string
  role?: string
  avatarUrl?: string
}

export type CourseStudentStatus = 'ACTIVE' | 'INACTIVE'

export interface CourseStudentDetail {
  id: number
  courseId: number
  status: CourseStudentStatus | string
  joinedAt?: string
  studentInfo?: UserSummary
  studentProgress?: {
    completedAssignments?: number
    totalAssignments?: number
    averageScore?: number
    totalXp?: number
    currentStreak?: number
    longestStreak?: number | null
    streakFreezeCount?: number | null
    lastActivityDate?: string | null
    totalStudyMinutes?: number
    updatedAt?: string | null
  }
}

export type TeachingMaterial = {
  id: number
  teacherId: number
  courseId: number
  title: string
  fileType: 'PDF' | 'DOCX' | 'PPTX' | 'MP4' | 'MP3' | 'OTHER'
  fileUrl: string
  fileSizeKb?: number
  isLivePresenting?: boolean
  uploadedAt?: string
  updatedAt?: string
}

export type SyllabusItem = {
  id: number
  courseId: number
  weekNumber: number
  title: string
  description?: string
  scheduledDate?: string
  materialId?: number
  sortOrder: number
  topics?: Topic[]
  updatedAt?: string
}

export type SyllabusItemPayload = {
  weekNumber: number
  title: string
  description?: string
  scheduledDate?: string
  materialId?: number
  sortOrder: number
  topicIds?: number[]
}

export type Topic = { id: number; nameEn: string; nameVi: string; iconUrl?: string | null; isActive: boolean; vocabularyCount: number; masteredCount?: number | null }
export type TopicPayload = { nameEn: string; nameVi: string; iconUrl?: string; isActive?: boolean }
export type ImageUploadResponse = { url: string }
export type PageResponse<T> = { currentPage: number; pageSize: number; totalPages: number; totalElements: number; content: T[] }
export type VocabularyStatus = 'PUBLISHED' | 'DRAFT' | 'PENDING_REVIEW' | 'ACTIVE' | 'ARCHIVED'

export type Vocabulary = {
  id: number
  word: string
  topicId?: number
  topicName?: string
  topic?: {
    id: number
    nameEn?: string
    nameVi?: string
  }
  ipaTranscription?: string | null
  cefrLevel?: CefrLevel | string
  definitionVi: string
  nuanceNote?: string | null
  imageUrl?: string | null
  audioUsUrl?: string | null
  audioUkUrl?: string | null
  exampleSentencesJson?: string | null
  collocationJson?: string | null
  dialogueJson?: string | null
  exampleSentences?: unknown[]
  collocations?: unknown[]
  dialogue?: unknown[]
  status?: VocabularyStatus | string
  createdAt?: string
}

export type VocabularyPayload = {
  word: string
  topicId: number
  cefrLevel: CefrLevel
  ipaTranscription?: string
  definitionVi: string
  nuanceNote?: string
  imageUrl?: string
  audioUsUrl?: string
  audioUkUrl?: string
  status?: VocabularyStatus
  exampleSentencesJson?: string
  collocationJson?: string
  dialogueJson?: string
}

export type NavItem = { label: string; icon: string; path: string; roles?: Role[] }

export type ModuleType = 'PRONUNCIATION' | 'VOCABULARY' | 'SPEAKING'
export type AssignmentSubmissionStatus = 'SUBMITTED' | 'LATE' | 'GRADED'

export type AssignmentSubmissionStats = {
  activeStudents: number
  submittedCount: number
  lateCount: number
  gradedCount: number
  notSubmittedCount: number
}

export type Assignment = {
  id: number
  courseId: number
  teacherId?: number
  title: string
  description?: string | null
  moduleType: ModuleType
  refId: number
  deadlineAt?: string | null
  createdAt?: string
  updatedAt?: string
  submissionStats?: AssignmentSubmissionStats | null
}

export type AssignmentPayload = {
  title: string
  description?: string
  moduleType: ModuleType
  refId: number
  deadlineAt?: string
}

export type SubmissionStudent = { id: number; fullName: string; email: string; avatarUrl?: string | null }

export type AssignmentSubmission = {
  id: number
  assignmentId: number
  studentId: number
  studentInfo?: SubmissionStudent | null
  resultRefId?: number | null
  score?: number | null
  status: AssignmentSubmissionStatus
  submittedAt?: string | null
  teacherCommentText?: string | null
  teacherAudioCommentUrl?: string | null
  commentedAt?: string | null
  updatedAt?: string
}

export type SubmissionResult = {
  moduleType: ModuleType
  resultId: number
  completedAt?: string | null
  overallScore?: number | null
  fluencyScore?: number | null
  completenessScore?: number | null
  taskCompletionScore?: number | null
  intonationScore?: number | null
  stressCorrect?: boolean | null
  studentAudioUrl?: string | null
  /** VOCABULARY: a mini-game round of the assigned topic */
  correctCount?: number | null
  totalQuestions?: number | null
  gameType?: string | null
  durationSeconds?: number | null
  xpEarned?: number | null
}

export type AssignmentSubmissionDetail = { submission: AssignmentSubmission; result?: SubmissionResult | null }

export type GradeSubmissionPayload = {
  score: number
  status: 'GRADED'
  teacherCommentText?: string
  teacherAudioCommentUrl?: string
}

export type SpeakingScenario = { id: number; titleVi: string; titleEn?: string; cefrLevel?: CefrLevel | null; topicId?: number | null; isActive?: boolean }
export type IpaPhoneme = { id: number; symbol: string; phonemeType?: string; nameVi?: string | null }
export type IpaExampleWord = { id: number; word: string; ipaTranscription?: string | null; meaningVi?: string | null }
export type IpaPhonemeDetail = IpaPhoneme & { exampleWords: IpaExampleWord[] }
export type AudioUploadResponse = { url: string }

export type NotificationType = 'STREAK_REMINDER' | 'ASSIGNMENT_DUE' | 'NEW_MATERIAL' | 'TEACHER_COMMENT' | 'SYSTEM' | 'ASSIGNMENT' | 'GRADE'

export type AppNotification = {
  id: number
  title: string
  message?: string | null
  isRead: boolean
  type?: NotificationType | null
  /** In-app path the notification points to, when the backend sets one. */
  refUrl?: string | null
  createdAt: string
}
