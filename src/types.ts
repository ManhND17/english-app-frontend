import type { SkillExerciseResult } from './skillExerciseTypes'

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

export interface UserStats {
  total: number
  admins: number
  teachers: number
  students: number
  locked: number
}

export type CefrLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2'

/** Subscription tiers, lowest first; a course is open to its required plan and every higher one. */
export type PlanName = 'BASIC' | 'PREMIUM' | 'PRO_MAX'

export type SubscriptionPlan = {
  id: number
  name: PlanName
  price: number
  durationDays: number
  /** What learners read: the template with the plan's limits filled in. */
  description?: string | null
  /** The description as written, with variables such as {tutorDailyLimit:câu}; this is what the edit form shows. */
  descriptionTemplate?: string | null
  /** AI requests per day; only BASIC uses it (paid plans are unlimited). Null = default. */
  aiPromptLimit?: number | null
  customScenarioLimit?: number | null
  customSessionTurnLimit?: number | null
  /** AI tutor questions a day for a student on the plan; null = unlimited. */
  tutorDailyLimit?: number | null
  googleProductId?: string | null
  appleProductId?: string | null
  updatedAt?: string | null
}

export type SubscriptionPlanUpdate = Pick<SubscriptionPlan, 'name' | 'price' | 'durationDays' | 'description'
  | 'aiPromptLimit' | 'customScenarioLimit' | 'customSessionTurnLimit' | 'googleProductId'
  | 'appleProductId'> & {
  /** Omitted = unchanged; -1 = unlimited. */
  tutorDailyLimit?: number
}

/** What a subscription means today; an ACTIVE one past its end date is EXPIRED. */
export type SubscriptionState = 'ACTIVE' | 'EXPIRED' | 'CANCELLED' | 'PENDING_PAYMENT'
export type SubscriptionSource = 'GOOGLE_PLAY' | 'APPLE' | 'VNPAY' | 'ADMIN'
export type StoreOrderOfferType = 'REGULAR' | 'PROMO_CODE' | 'FREE_TRIAL' | 'DISCOUNT_OFFER'

export interface AdminSubscription {
  id: number
  user: { id: number; fullName: string; email: string; avatarUrl?: string | null }
  plan: PlanName
  planPrice: number
  state: SubscriptionState
  source: SubscriptionSource
  startDate: string
  endDate: string
  createdAt?: string | null
  /** Store purchases only: whether the store will renew it; null for other sources. */
  autoRenewing?: boolean | null
  /** Store purchases only: the store's state, e.g. IN_GRACE_PERIOD when a renewal payment failed. */
  storeState?: StoreSubscriptionState | null
  /** Store purchases only: REGULAR, PROMO_CODE, FREE_TRIAL or DISCOUNT_OFFER. */
  offerType?: StoreOrderOfferType | null
  /** A license-tester purchase that was not charged. */
  sandbox?: boolean
  lastActiveOn?: string | null
}

export type StoreSubscriptionState = 'PENDING' | 'ACTIVE' | 'IN_GRACE_PERIOD' | 'ON_HOLD' | 'PAUSED' | 'CANCELED'
  | 'EXPIRED' | 'REVOKED' | 'REPLACED'

/** Quick filters of the admin subscription list, behind the "to do" counters. */
export type SubscriptionFlag = 'NO_RENEW' | 'PAYMENT_ISSUE' | 'UNACKNOWLEDGED' | 'ADMIN_ENDING' | 'INACTIVE'

/** Statistics of store (Google Play, App Store) plans; rates are whole percents, null when there is nothing to divide by. */
export interface SubscriptionInsights {
  from: string
  to: string
  previousFrom: string
  previousTo: string
  includeSandbox: boolean
  storeFeePercent: number
  current: SubscriptionPeriodInsights
  previous: SubscriptionPeriodInsights
  now: {
    activeLearners: number
    activeByPlan: Partial<Record<PlanName, number>>
    monthlyRecurring: number
    activeSubscriptions: number
    autoRenewing: number
    autoRenewRate: number | null
  }
  actions: {
    noRenew: number
    noRenewEndingSoon: number
    paymentIssue: number
    unacknowledged: number
    adminEnding: number
    inactivePaid: number
    endingSoonDays: number
    inactiveDays: number
  }
  months: SubscriptionMonth[]
  plans: SubscriptionPlanStats[]
  cohorts: Array<{ month: string; learners: number; retention: Array<number | null> }>
  grants: { grants: number; learners: number; days: number; boughtAfter: number; activeNow: number }
  freeLimit: {
    dailyLimit: number
    learners: number
    hits: number
    boughtAfter: number
    days: Array<{ day: string; learners: number; hits: number }>
  }
}

export interface SubscriptionPeriodInsights {
  grossRevenue: number
  refunded: number
  netRevenue: number
  orders: number
  renewals: number
  upgrades: number
  downgrades: number
  refunds: number
  newLearners: number
  returningLearners: number
  lostLearners: number
  renewalRate: number | null
  signups: number
  signupsConverted: number
  conversionRate: number | null
  activeAtEnd: number
}

export interface SubscriptionMonth {
  month: string
  newLearners: number
  returningLearners: number
  lostLearners: number
  renewals: number
  upgrades: number
  downgrades: number
  refunds: number
  grossRevenue: number
  activeAtEnd: number
}

export interface SubscriptionPlanStats {
  plan: PlanName
  price: number
  durationDays: number
  activeLearners: number
  grossRevenue: number
  orders: number
  renewalRate: number | null
  studyingRate: number | null
  openCourses: number
  averageDays: number | null
}

export interface AdminSubscriptionSummary {
  activeLearners: number
  activeByPlan: Partial<Record<PlanName, number>>
  endingSoon: number
  endingSoonDays: number
  startedThisMonth: number
}

/** DRAFT → ENROLLING → IN_PROGRESS → ENDED, moved forward by date every night (admin can set it by hand). */
export type CourseStatus = 'DRAFT' | 'ENROLLING' | 'IN_PROGRESS' | 'ENDED'

export type AdminAlertCode =
  | 'BACKGROUND_JOBS_STUCK'
  | 'COURSE_TEACHER_UNAVAILABLE'
  | 'COURSE_UNSCHEDULED'
  | 'ENROLLMENT_REQUESTS_OVERDUE'
  | 'SUBSCRIPTION_PAYMENT_ISSUE'
  | 'SUBSCRIPTIONS_ENDING_SOON'
  | 'PLACEMENT_MATRIX_GAPS'
  | 'TOPICS_WITHOUT_WORDS'
  | 'EXERCISES_LOW_SCORE'
  | 'EXERCISES_IN_DRAFT'

export type AlertSeverity = 'CRITICAL' | 'WARNING' | 'INFO'

export interface AdminAlert {
  code: AdminAlertCode
  severity: AlertSeverity
  count: number
  message: string
  samples: string[]
}

export interface AdminTeacherWorkload {
  teacherId: number
  fullName: string
  openCourses: number
  totalCourses: number
  activeStudents: number
}

/** "Open" = active and not ENDED. Counts cover every row; alerts are most severe first. */
export interface AdminDashboardOverview {
  generatedAt: string
  users: UserStats
  /** Learners with at least one study session today, in the last 7 and 30 days (an XP award alone does not count). */
  learners: { today: number; last7Days: number; last30Days: number }
  courses: {
    total: number
    active: number
    open: number
    activeByStatus: Record<CourseStatus, number>
    teacherWorkloads: AdminTeacherWorkload[]
  }
  subscriptions: AdminSubscriptionSummary
  content: {
    vocabularyTotal: number
    vocabularyPublished: number
    topicsActive: number
    topicsWithoutWords: number
    exercisesDraft: number
    exercisesPublished: number
    speakingTotal: number
    speakingActive: number
    ipaPhonemes: number
    announcements: number
    placementMatrix: { cells: number; emptyCells: number; sparseCells: number; sparseThreshold: number; activeQuestions: number }
  }
  enrollmentRequests: { pending: number; overdue: number; overdueHours: number }
  alerts: AdminAlert[]
}

export type StatsGranularity = 'DAY' | 'WEEK' | 'MONTH'

export interface AdminDashboardTotals {
  signups: number
  newStudents: number
  activeLearners: number
  orders: number
  grossRevenue: number
  refunds: number
  refunded: number
  netRevenue: number
}

/** Buckets' activeLearners are distinct per bucket, so they do not add up to the period total. */
export interface AdminDashboardStats {
  from: string
  to: string
  previousFrom: string
  previousTo: string
  granularity: StatsGranularity
  storeFeePercent: number
  current: AdminDashboardTotals
  previous: AdminDashboardTotals
  buckets: Array<{
    from: string
    to: string
    signups: number
    newStudents: number
    activeLearners: number
    orders: number
    grossRevenue: number
    refunded: number
  }>
  revenueByPlan: Array<{ plan: PlanName; orders: number; grossRevenue: number }>
}

export type AdminAuditTarget =
  | 'AUTH'
  | 'USER'
  | 'SUBSCRIPTION'
  | 'SUBSCRIPTION_PLAN'
  | 'COURSE'
  | 'ENROLLMENT_REQUEST'
  | 'VOCABULARY'
  | 'TOPIC'
  | 'QUESTION'
  | 'SKILL_EXERCISE'
  | 'IPA'
  | 'SPEAKING_SCENARIO'
  | 'ANNOUNCEMENT'
  | 'LEADERBOARD'
  | 'VOCABULARY_IMPORT'

export type AdminAuditAction =
  | 'ADMIN_LOGIN'
  | 'TEACHER_LOGIN'
  | 'USER_CREATED'
  | 'USER_UPDATED'
  | 'USER_ACTIVATED'
  | 'USER_DEACTIVATED'
  | 'USER_PASSWORD_RESET'
  | 'USER_DELETED'
  | 'SUBSCRIPTION_GRANTED'
  | 'SUBSCRIPTION_CANCELLED'
  | 'PLAN_CREATED'
  | 'PLAN_UPDATED'
  | 'PLAN_DELETED'
  | 'COURSE_CREATED'
  | 'COURSE_UPDATED'
  | 'COURSE_STATUS_CHANGED'
  | 'COURSE_ACTIVATED'
  | 'COURSE_DEACTIVATED'
  | 'COURSE_DELETED'
  | 'ENROLLMENT_APPROVED'
  | 'ENROLLMENT_REJECTED'
  | 'VOCABULARY_CREATED'
  | 'VOCABULARY_UPDATED'
  | 'VOCABULARY_DELETED'
  | 'VOCABULARY_APPROVED'
  | 'VOCABULARY_REJECTED'
  | 'VOCABULARY_BULK_REVIEWED'
  | 'VOCABULARY_IMPORT_STARTED'
  | 'VOCABULARY_IMPORT_RETRIED'
  | 'TOPIC_CREATED'
  | 'TOPIC_UPDATED'
  | 'TOPIC_DELETED'
  | 'QUESTION_CREATED'
  | 'QUESTION_UPDATED'
  | 'QUESTION_STATUS_CHANGED'
  | 'QUESTION_DELETED'
  | 'SKILL_EXERCISE_CREATED'
  | 'SKILL_EXERCISE_UPDATED'
  | 'SKILL_EXERCISE_PUBLISHED'
  | 'SKILL_EXERCISE_ARCHIVED'
  | 'SKILL_EXERCISE_DELETED'
  | 'IPA_PHONEME_UPDATED'
  | 'IPA_EXAMPLE_CREATED'
  | 'IPA_EXAMPLE_UPDATED'
  | 'IPA_EXAMPLE_DELETED'
  | 'IPA_MINIMAL_PAIR_CREATED'
  | 'IPA_MINIMAL_PAIR_UPDATED'
  | 'IPA_MINIMAL_PAIR_DELETED'
  | 'IPA_RULE_CREATED'
  | 'IPA_RULE_UPDATED'
  | 'IPA_RULE_DELETED'
  | 'SPEAKING_SCENARIO_CREATED'
  | 'SPEAKING_SCENARIO_UPDATED'
  | 'SPEAKING_SCENARIO_DELETED'
  | 'ANNOUNCEMENT_SENT'
  | 'LEADERBOARD_EXCLUDED'
  | 'LEADERBOARD_INCLUDED'

/** actorId null: the system or an account deleted since. A user target's label is its current name (null once deleted). */
export interface AdminAuditLog {
  id: number
  createdAt: string
  actorId: number | null
  actorName: string | null
  action: AdminAuditAction
  targetType: AdminAuditTarget
  targetId: number | null
  targetLabel: string | null
  detail: string | null
}

export interface AdminAuditLogParams {
  action?: AdminAuditAction
  targetType?: AdminAuditTarget
  actorId?: number
  from?: string
  to?: string
  page?: number
  size?: number
}


/** Shared library (every learner, Free included) or course library (only through a course's assignments). */
export type ContentScope = 'SYSTEM' | 'COURSE'

export interface Course {
  id: number
  name: string
  teacher?: Pick<UserSummary, 'id' | 'fullName' | 'email' | 'avatarUrl'>
  description?: string
  cefrTarget?: CefrLevel
  /** Course type: PREMIUM or PRO_MAX (Basic accounts cannot join courses). */
  requiredPlan?: PlanName
  maxStudents?: number
  status?: CourseStatus
  enrollmentOpenAt?: string
  enrollmentCloseAt?: string
  startDate?: string
  endDate?: string
  isActive: boolean
  /** Teaser and cover shown on the student "explore courses" catalog. */
  shortDescription?: string | null
  thumbnailUrl?: string | null
  isFeatured?: boolean
  featuredOrder?: number | null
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
  requiredPlan: PlanName
  maxStudents: number
  status?: CourseStatus
  enrollmentOpenAt?: string
  enrollmentCloseAt?: string
  startDate?: string
  endDate?: string
  isActive: boolean
  /** Backend: null keeps the stored value, '' clears it. */
  shortDescription?: string
  thumbnailUrl?: string
  isFeatured?: boolean
  featuredOrder?: number
}

export interface UserSummary {
  id: number
  fullName: string
  email: string
  role?: string
  avatarUrl?: string
  phone?: string | null
  isActive?: boolean | null
  createdAt?: string | null
}

export type CourseStudentStatus = 'ACTIVE' | 'INACTIVE'

export interface CourseStudentDetail {
  id: number
  courseId: number
  status: CourseStudentStatus | string
  joinedAt?: string
  studentInfo?: UserSummary
  /** Assignments of this course the student submitted, out of all, and the average of the graded ones. */
  completedAssignments?: number
  totalAssignments?: number
  averageScore?: number | null
  studentProgress?: {
    totalXp?: number
    currentStreak?: number
    longestStreak?: number | null
    streakFreezeCount?: number | null
    lastActivityDate?: string | null
    totalStudyMinutes?: number
    updatedAt?: string | null
  }
}

export type EnrollmentRequestStatus = 'PENDING' | 'WAITLISTED' | 'APPROVED' | 'REJECTED' | 'CANCELLED'

export interface EnrollmentRequest {
  id: number
  courseId: number
  courseName: string
  courseRequiredPlan: PlanName
  courseCefrTarget?: CefrLevel | null
  courseStatus?: CourseStatus | null
  courseMaxStudents?: number | null
  courseActiveStudents?: number | null
  courseSeatsLeft?: number | null
  teacherName?: string | null
  studentId: number
  studentName: string
  studentEmail: string
  studentAvatarUrl?: string | null
  studentCurrentPlan: PlanName
  studentCefrLevel?: CefrLevel | null
  status: EnrollmentRequestStatus
  message?: string | null
  decisionNote?: string | null
  decidedById?: number | null
  decidedByName?: string | null
  createdAt: string
  decidedAt?: string | null
}

export interface AvailableCourse {
  id: number
  name: string
  description?: string | null
  cefrTarget?: CefrLevel | null
  requiredPlan: PlanName
  status: CourseStatus
  teacher?: Pick<UserSummary, 'id' | 'fullName' | 'email' | 'avatarUrl'> | null
  maxStudents: number
  activeStudents: number
  seatsLeft: number
  full: boolean
  badgeLabel?: string | null
  canRequest: boolean
  enrollmentOpenAt?: string | null
  enrollmentCloseAt?: string | null
  startDate?: string | null
  endDate?: string | null
  requestStatus: 'NONE' | EnrollmentRequestStatus | string
  requestId?: number | null
  decisionNote?: string | null
  requestedAt?: string | null
}

export interface AdminCourseSuggestions {
  student: {
    id: number
    fullName: string
    email: string
    avatarUrl?: string | null
    currentPlan: PlanName
    cefrLevel?: CefrLevel | null
    isActive?: boolean | null
  }
  courses: AvailableCourse[]
}

export type TeachingMaterial = {
  id: number
  teacherId: number
  courseId: number
  title: string
  fileType: 'PDF' | 'DOCX' | 'PPTX' | 'XLSX' | 'MP4' | 'MP3' | 'OTHER'
  fileUrl: string
  fileSizeKb?: number
  isLivePresenting?: boolean
  uploadedAt?: string
  updatedAt?: string
  /** Whether the AI tutor can answer about this material; null when the tutor is off. */
  aiStatus?: TutorMaterialAiStatus | null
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
  /** Who added the lesson; null = the admin. A teacher may change only their own lessons. */
  createdById?: number | null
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

export type Topic = { id: number; nameEn: string; nameVi: string; iconUrl?: string | null; isActive: boolean; contentScope?: ContentScope; vocabularyCount: number; masteredCount?: number | null }
export type TopicPayload = { nameEn: string; nameVi: string; iconUrl?: string; isActive?: boolean; contentScope?: ContentScope }
export type ImageUploadResponse = { url: string }
export type PageResponse<T> = { currentPage: number; pageSize: number; totalPages: number; totalElements: number; content: T[] }
export type VocabularyStatus = 'PUBLISHED' | 'DRAFT' | 'PENDING_REVIEW' | 'REJECTED' | 'ACTIVE' | 'ARCHIVED'
export type VocabularySource = 'MANUAL' | 'AI_GENERATED' | 'IMPORTED'
export type PartOfSpeech = 'NOUN' | 'VERB' | 'MODAL_VERB' | 'PHRASAL_VERB' | 'ADJECTIVE' | 'ADVERB' | 'PRONOUN' | 'PREPOSITION' | 'CONJUNCTION' | 'DETERMINER' | 'INTERJECTION' | 'NUMERAL' | 'PHRASE'
export type VocabularyQualityFlag = 'POS_MISSING' | 'AI_GENERATED' | 'IPA_MISSING' | 'IPA_HETERONYM' | 'MEANING_MISSING' | 'EXAMPLE_MISSING' | 'TOPIC_UNCERTAIN' | 'LEVEL_MISMATCH'
export type VocabularyUserBrief = { id: number; fullName?: string | null }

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
  createdBy?: VocabularyUserBrief | null
  createdAt?: string
  partsOfSpeech?: PartOfSpeech[]
  source?: VocabularySource | null
  qualityFlags?: VocabularyQualityFlag[] | null
  /** Field name → content source code (see ContentSource). */
  attribution?: Record<string, string> | null
  importBatchId?: number | null
  updatedBy?: VocabularyUserBrief | null
  reviewedBy?: VocabularyUserBrief | null
  reviewedAt?: string | null
  reviewNote?: string | null
  /** Whether the mini-game can play the word; missingForGames lists what it lacks. */
  playable?: boolean
  missingForGames?: string[]
}

export type VocabularyPayload = {
  word: string
  topicId: number
  cefrLevel: CefrLevel
  ipaTranscription?: string
  definitionVi: string
  partsOfSpeech: PartOfSpeech[]
  nuanceNote?: string
  imageUrl?: string
  audioUsUrl?: string
  audioUkUrl?: string
  status?: VocabularyStatus
  exampleSentencesJson?: string
  collocationJson?: string
  dialogueJson?: string
}

export type VocabularyReviewAction = 'APPROVE' | 'REJECT'
export type VocabularyBulkReviewResult = { action: VocabularyReviewAction; count: number; ids: number[] }

export type VocabularyImportBatchStatus = 'RUNNING' | 'DONE'
export type VocabularyImportItemStatus = 'PENDING' | 'CREATED' | 'SKIPPED' | 'FAILED' | 'INVALID'

/** requiredSampleCount: words approved or rejected one by one before bulk approval of the batch unlocks. */
export type VocabularyImportBatch = {
  id: number
  fileName: string
  status: VocabularyImportBatchStatus
  processing: boolean
  totalCount: number
  pendingCount: number
  createdCount: number
  skippedCount: number
  failedCount: number
  invalidCount: number
  manualReviewedCount: number
  requiredSampleCount: number
  createdById?: number | null
  createdByName?: string | null
  createdAt: string
  finishedAt?: string | null
}

export type VocabularyImportItem = {
  id: number
  lineNo: number
  word: string
  status: VocabularyImportItemStatus
  error?: string | null
  vocabularyId?: number | null
  processedAt?: string | null
}

export type ContentSource = {
  code: string
  name: string
  url?: string | null
  license?: string | null
  attributionText?: string | null
  appliesTo?: string | null
}

export type NavItem = { label: string; icon: string; path: string; roles?: Role[] }

// ==========================================
// Phase 4: IPA Phonetics & Azure TTS Media
// ==========================================
export type PhonemeType = 'MONOPHTHONG' | 'DIPHTHONG' | 'CONSONANT' | 'VOWEL_MONO' | 'VOWEL_DIPH'

export type BackendPhonemeType = 'VOWEL_MONO' | 'VOWEL_DIPH' | 'CONSONANT' | 'SPECIAL'

export type PronunciationRuleCategory =
  | 'WORD_STRESS'
  | 'LINKING_SOUNDS'
  | 'ENDING_SOUNDS'
  | 'CONSONANT_CLUSTERS'
  | 'INTONATION'

export interface PhonemeWordExample {
  id: number
  phonemeId?: number
  word: string
  ipa: string
  ipaTranscription?: string
  meaningVi?: string
  audioUrl?: string | null
  audioUsUrl?: string | null
  audioUkUrl?: string | null
  ttsUrl?: string | null
  imageUrl?: string | null
  targetLetterPosition?: string
}

export interface MinimalPair {
  id: number
  title?: string
  description?: string
  phoneme1Id?: number
  phoneme2Id?: number
  phoneme1Symbol?: string
  phoneme2Symbol?: string
  word1: string
  ipa1: string
  audio1Url?: string | null
  audio1UsUrl?: string | null
  audio1UkUrl?: string | null
  word2: string
  ipa2: string
  audio2Url?: string | null
  audio2UsUrl?: string | null
  audio2UkUrl?: string | null
  noteVi?: string
}

export interface PhonemeRuleExample {
  word: string
  ipa: string
  note?: string
}

export interface PhonemeRule {
  id: number
  title: string
  titleVi?: string
  category?: string
  summaryVi?: string
  contentVi: string
  contentMarkdown?: string
  orderIndex?: number
  isActive?: boolean
  examples?: PhonemeRuleExample[]
}

export interface Phoneme {
  id: number
  symbol: string
  type: PhonemeType
  name?: string
  nameVi?: string // Tên tiếng Việt thân thiện: "Âm i dài", "Âm a bẹt", v.v.
  descriptionVi?: string
  mouthShapeUrl?: string | null
  videoMouthUrl?: string | null
  cefrIntroLevel?: CefrLevel | string
  isCommonVnError?: boolean
  pronunciationTipVi?: string
  audioUrl?: string | null // Audio phát âm riêng của âm (fallback chung)
  audioUsUrl?: string | null // Audio phát âm riêng của âm - Giọng Mỹ
  audioUkUrl?: string | null // Audio phát âm riêng của âm - Giọng Anh
  voiced?: boolean // Cho phụ âm: true = Hữu thanh, false = Vô thanh
  examples?: PhonemeWordExample[]
  createdAt?: string
  updatedAt?: string
}

export interface IpaBoardData {
  monophthongs: Phoneme[]
  diphthongs: Phoneme[]
  consonants: Phoneme[]
}

export interface AutoGenerateIpaMediaPayload {
  voice?: string
  phonemeIds?: number[]
  overwriteExisting?: boolean
}

export interface AutoGenerateIpaMediaResponse {
  message: string
  successCount: number
  failedCount?: number
  details?: string[]
}

export type WordAudioAccent = 'US' | 'UK'
export type WordAudioGender = 'MALE' | 'FEMALE'

export interface GenerateWordAudioPayload {
  word: string
  accent: WordAudioAccent
  gender: WordAudioGender
}

export interface GeneratedWordAudioResponse {
  word: string
  accent: WordAudioAccent
  gender: WordAudioGender
  voiceName: string
  audioUrl: string
}

// ==========================================
// Assignment, Speaking & Notifications
// ==========================================
export type ModuleType = 'PRONUNCIATION' | 'VOCABULARY' | 'SPEAKING' | 'READING' | 'LISTENING' | 'GRAMMAR'

/** One activity of a day in a course's weekly plan: a library item (makes an assignment), a material, or a live lesson. */
export type CourseActivityType = ModuleType | 'MATERIAL' | 'LIVE_SESSION'
export type CourseWeekStatus = 'DRAFT' | 'PUBLISHED'
export type CourseLiveStatus = 'SCHEDULED' | 'LIVE_NOW' | 'COMPLETED' | 'CANCELLED'
export type LiveAttendanceStatus = 'ON_TIME' | 'LATE' | 'ABSENT' | 'EXCUSED'

export interface CourseWeek {
  id: number
  courseId: number
  weekNumber: number
  /** Monday of the week (yyyy-MM-dd) */
  startDate: string
  title: string
  goal?: string | null
  status: CourseWeekStatus
  publishedAt?: string | null
  createdBy?: number | null
  activityCount: number
  createdAt?: string
  updatedAt?: string
}

export interface CourseWeekActivity {
  id: number
  weekId: number
  /** 1 = Monday … 7 = Sunday */
  dayOfWeek: number
  activityType: CourseActivityType
  refId?: number | null
  vocabularyIds?: number[] | null
  grammarPointId?: number | null
  materialIds?: number[] | null
  title: string
  note?: string | null
  customDeadlineAt?: string | null
  /** HH:mm[:ss] */
  liveStartsAt?: string | null
  liveDurationMinutes?: number | null
  liveMeetingUrl?: string | null
  liveRecordingUrl?: string | null
  exactStartsAt?: string | null
  exactEndsAt?: string | null
  liveStatus?: CourseLiveStatus
  rescheduleReason?: string | null
  attendanceCount?: number
  userAttended?: boolean
  sortOrder: number
  /** The assignment made when the week was published (null while a draft, and for materials and live lessons). */
  assignmentId?: number | null
  createdBy?: number | null
}

export interface CourseWeekDetail {
  week: CourseWeek
  activities: CourseWeekActivity[]
}

export interface CourseWeekPayload {
  weekNumber?: number
  startDate: string
  title: string
  goal?: string
}

export interface ReorderCourseWeeksPayload {
  weekIds: number[]
}

export interface MoveCourseWeekActivityPayload {
  targetWeekId: number
  dayOfWeek: number
  sortOrder?: number
}

export interface CourseWeekActivityPayload {
  dayOfWeek: number
  activityType: CourseActivityType
  refId?: number | null
  vocabularyIds?: number[] | null
  grammarPointId?: number | null
  materialIds?: number[] | null
  title: string
  note?: string
  customDeadlineAt?: string | null
  liveStartsAt?: string | null
  liveDurationMinutes?: number | null
  liveMeetingUrl?: string | null
  liveRecordingUrl?: string | null
  rescheduleReason?: string | null
  sortOrder?: number
}

export interface ApplyLiveSchedulePayload {
  dayOfWeek: number
  liveStartsAt: string
  liveDurationMinutes: number
  liveMeetingUrl: string
  title: string
  note?: string
  weekIds?: number[]
}

export interface ApplyLiveScheduleResponse {
  appliedCount: number
  skippedCount: number
  messages: string[]
  createdActivities: CourseWeekActivity[]
}

export interface LiveSessionJoinResponse {
  activityId: number
  activityTitle: string
  meetingUrl: string
  startsAt: string
  endsAt: string
  attendanceStatus: LiveAttendanceStatus
  joinedAt: string
  studyMinutes: number
}

export interface StudentLiveAttendance {
  studentId: number
  studentName: string
  email: string
  avatarUrl?: string | null
  status: LiveAttendanceStatus
  joinedAt?: string | null
  studyMinutes: number
  note?: string | null
}

export interface LiveAttendanceResponse {
  activityId: number
  activityTitle: string
  exactStartsAt?: string | null
  exactEndsAt?: string | null
  totalStudents: number
  attendedCount: number
  lateCount: number
  absentCount: number
  students: StudentLiveAttendance[]
}

export interface UpdateLiveAttendancePayload {
  status: LiveAttendanceStatus
  note?: string
}

export interface CourseWeekProgress {
  weekId: number
  weekNumber: number
  studentProgressList: Array<{
    studentId: number
    studentName: string
    studentEmail: string
    activities: Array<{
      activityId: number
      assignmentId?: number | null
      activityTitle: string
      submitted: boolean
      late?: boolean | null
      score?: number | null
      submittedAt?: string | null
    }>
  }>
}

export type CourseLeaderboardPeriod = 'WEEK' | 'COURSE'
export type CourseLeaderboardMetric = 'COURSE_POINTS' | 'XP' | 'STUDY_TIME'

export interface CourseLeaderboardEntry {
  rank: number
  studentId: number
  displayName: string
  /** Only teachers and admins of the course receive it; students get null. */
  email?: string | null
  avatarUrl?: string | null
  submittedCount: number
  totalAssignments: number
  completionRate: number
  averageScore: number
  leaderboardScore: number
  studyMinutes: number
  xpEarned: number
  lastSubmittedAt?: string | null
  isCurrentViewer: boolean
  badge?: string | null
}

export interface CourseLeaderboardResponse {
  courseId: number
  courseName: string
  metric: CourseLeaderboardMetric
  period: CourseLeaderboardPeriod
  weekId?: number | null
  weekNumber?: number | null
  periodStartDate?: string | null
  periodEndDate?: string | null
  totalActiveStudents: number
  totalAssignments: number
  rankings: CourseLeaderboardEntry[]
}

export interface SuggestCourseWeekPayload {
  weekNumber?: number
  startDate: string
  title?: string
  goal?: string
  topicId?: number
}

export interface CopyCourseWeekPayload {
  targetCourseId?: number
  targetWeekNumber?: number
  startDate: string
  title?: string
}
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
  effectiveDeadlineAt?: string | null
  extension?: AssignmentExtension | null
  createdAt?: string
  updatedAt?: string
  submissionStats?: AssignmentSubmissionStats | null
  /** VOCABULARY: number of words fixed when the assignment was given */
  wordCount?: number | null
  /** The given student's submission, on student lists; score only once graded */
  mySubmission?: {
    id: number
    status: AssignmentSubmissionStatus
    score?: number | null
    submittedAt?: string | null
    commentedAt?: string | null
    hasTeacherComment?: boolean
  } | null
}

export type AssignmentPayload = {
  title: string
  description?: string
  moduleType: ModuleType
  refId: number
  deadlineAt?: string
}

export type AssignmentExtensionStatus = 'REQUESTED' | 'APPROVED' | 'REJECTED'

export type AssignmentExtension = {
  id: number
  assignmentId: number
  assignmentTitle?: string
  courseId: number
  courseName?: string
  studentId: number
  studentName: string
  studentEmail?: string
  studentAvatarUrl?: string | null
  originalDeadline?: string | null
  requestedDeadline: string
  reason?: string | null
  status: AssignmentExtensionStatus
  decidedById?: number | null
  decidedByName?: string | null
  decidedAt?: string | null
  createdAt: string
}

export type SubmissionStudent = { id: number; fullName: string; email: string; avatarUrl?: string | null }

export type AssignmentSubmission = {
  id: number
  assignmentId: number
  studentId: number
  studentInfo?: SubmissionStudent | null
  resultRefId?: number | null
  autoScore?: number | null
  score?: number | null
  scoreOverriddenById?: number | null
  scoreOverriddenByName?: string | null
  scoreOverriddenAt?: string | null
  late?: boolean
  gradingRevision?: number
  status: AssignmentSubmissionStatus
  submittedAt?: string | null
  teacherCommentText?: string | null
  teacherAudioCommentUrl?: string | null
  commentedAt?: string | null
  gradedAt?: string | null
  updatedAt?: string
}

export type CourseReviewPeriodType = 'WEEK' | 'BLOCK' | 'FINAL'
export type CourseReviewStatus = 'PENDING' | 'DRAFT' | 'PUBLISHED'

export interface CourseReview {
  id: number
  courseId: number
  courseName: string
  studentId: number
  studentName: string
  studentEmail?: string | null
  studentAvatarUrl?: string | null
  periodType: CourseReviewPeriodType
  periodIndex: number
  periodStart: string
  periodEnd: string
  dueAt: string
  status: CourseReviewStatus
  overallRating?: number | null
  skillRatings?: Record<string, number> | null
  commentText?: string | null
  commentAudioUrl?: string | null
  statsSnapshot?: {
    totalAssignments?: number
    submittedCount?: number
    lateCount?: number
    missingCount?: number
    averageScore?: number | null
    skillAverages?: Record<string, number>
    activeDays?: number
  } | null
  aiDraft: boolean
  reviewerId?: number | null
  reviewerName?: string | null
  publishedAt?: string | null
  overdueNotifiedAt?: string | null
  daysRemaining: number
  overdue: boolean
  createdAt: string
  updatedAt: string
}

export interface SaveCourseReviewPayload {
  overallRating?: number
  skillRatings?: Record<string, number>
  commentText?: string
  commentAudioUrl?: string
}

export interface AiDraftReviewPayload {
  periodType: CourseReviewPeriodType
  periodIndex: number
  studentIds?: number[]
}

export interface OverdueReviewSummary {
  reviewId: number
  courseId: number
  courseName: string
  teacherId?: number | null
  teacherName?: string | null
  teacherEmail?: string | null
  studentId: number
  studentName: string
  periodType: CourseReviewPeriodType
  periodIndex: number
  dueAt: string
  daysOverdue: number
}

export type MinigameGameType = 'MATCHING_FLASH' | 'LISTEN_CHOOSE' | 'WORD_SCRAMBLE' | 'FILL_CONTEXT'

/** One word of a vocabulary submission: its latest round after the assignment was given. */
export type VocabularySnapshotWord = {
  vocabularyId: number
  word: string
  roundId: number
  score?: number | null
  attempts: number
  wrongGameTypes: MinigameGameType[]
  completedAt?: string | null
}

/** Result of a vocabulary assignment, frozen when the student submitted. */
export type VocabularySnapshot = {
  version: number
  assignedAt: string
  submittedAt: string
  wordCount: number
  averageScore: number
  totalDurationSeconds: number
  words: VocabularySnapshotWord[]
}

export type VocabularyStudentProgress = {
  studentId: number
  fullName: string
  done: number
  replayNeeded: number
  submissionStatus?: AssignmentSubmissionStatus | null
  lastPlayedAt?: string | null
}

export type VocabularyAssignmentProgress = { assignmentId: number; total: number; students: VocabularyStudentProgress[] }

export type SubmissionResult = {
  moduleType: ModuleType
  /** null for a vocabulary submission, whose result is the snapshot */
  resultId?: number | null
  completedAt?: string | null
  overallScore?: number | null
  fluencyScore?: number | null
  completenessScore?: number | null
  taskCompletionScore?: number | null
  intonationScore?: number | null
  stressCorrect?: boolean | null
  studentAudioUrl?: string | null
  /** VOCABULARY submitted before word lists: one mini-game round of the assigned topic */
  correctCount?: number | null
  totalQuestions?: number | null
  durationSeconds?: number | null
  xpEarned?: number | null
  vocabularySnapshot?: VocabularySnapshot | null
  /** READING, LISTENING, GRAMMAR: the graded attempt, question by question */
  skillExerciseResult?: SkillExerciseResult | null
  /** SPEAKING: AI conversation transcript and turn-by-turn evaluations */
  speakingSessionResult?: SpeakingSessionReport | null
  /** PRONUNCIATION: phoneme-level and accuracy details */
  pronunciationDetail?: Record<string, unknown> | null
}

export type AssignmentSubmissionDetail = { submission: AssignmentSubmission; result?: SubmissionResult | null }

export type GradeSubmissionPayload = {
  score: number
  status: 'GRADED'
  teacherCommentText?: string
  teacherAudioCommentUrl?: string
}

export type SpeakerRole = 'STUDENT' | 'AI'

export interface GrammarCorrection {
  original: string
  correction: string
  explanation: string
}

export interface VocabularySuggestion {
  original: string
  suggestion: string
  reason: string
}

export interface SpeakingTurnResponse {
  id: number
  turnIndex: number
  speaker: SpeakerRole
  status: string
  evaluationStatus: string
  errorCode?: string | null
  transcriptText?: string | null
  audioUrl?: string | null
  audioMetrics?: any
  audioStatus?: string | null
  audioErrorCode?: string | null
  audioAnalysisStatus?: string | null
  durationSeconds?: number | null
  grammarErrors?: GrammarCorrection[]
  vocabularySuggestions?: VocabularySuggestion[]
  createdAt?: string
}

export interface SpeakingReportSummary {
  sessionId: number
  scenarioId?: number | null
  scenarioTitleVi?: string | null
  scenarioTitleEn?: string | null
  cefrLevel?: CefrLevel | null
  startedAt?: string | null
  endedAt?: string | null
  hintUsedCount?: number | null
  taskCompletionScore?: number | null
  fluencyScore?: number | null
  intonationScore?: number | null
  xpEarned?: number | null
}

export interface SessionEvaluationResponse {
  sessionId: number
  status: string
  fluencyScore?: number | null
  taskCompletionScore?: number | null
  intonationScore?: number | null
  xpEarned?: number | null
  hintUsedCount?: number | null
  studentTurnLimit?: number | null
  evaluation?: any
  turns?: SpeakingTurnResponse[]
}

export interface SpeakingScenario {
  id: number
  titleVi: string
  titleEn?: string
  contextDescription?: string
  aiRoleName?: string
  aiRoleAvatarUrl?: string | null
  aiSystemPrompt?: string
  goalDescription?: string
  hintPhrases?: string[] | null
  hintPhrasesJson?: string | null
  cefrLevel?: CefrLevel | null
  topicId?: number | null
  topicName?: string | null
  isActive?: boolean
  contentScope?: ContentScope
  ownerId?: number | null
  /** Teacher or admin who created a system scenario; null for older ones (admin-owned). */
  createdById?: number | null
  createdByName?: string | null
  /** Teacher scenarios reach learners only once an admin approves them; a teacher's edit sends them back to PENDING. */
  reviewStatus?: ScenarioReviewStatus
  reviewNote?: string | null
  deletedAt?: string | null
  createdAt?: string
  updatedAt?: string
}

export interface SpeakingScenarioRequest {
  titleVi: string
  titleEn: string
  contextDescription: string
  aiRoleName: string
  aiRoleAvatarUrl: string
  aiSystemPrompt: string
  goalDescription: string
  hintPhrasesJson: string
  cefrLevel: CefrLevel
  topicId?: number | null
  isActive?: boolean
  contentScope?: ContentScope
}

export type ScenarioReviewStatus = 'PENDING' | 'APPROVED' | 'REJECTED'

export interface SpeakingScenarioFilterParams {
  custom?: boolean
  reviewStatus?: ScenarioReviewStatus | ''
  id?: number
  title?: string
  topicId?: number | ''
  isActive?: boolean | ''
  cefrLevel?: CefrLevel | ''
  page?: number
  size?: number
  sort?: string
}

export interface ScenarioSuggestRequest {
  description?: string
  title?: string
  situation?: string
  aiRole?: string
  aiBehavior?: string
  goals?: string[]
  cefrLevel?: CefrLevel
  hints?: string[]
}

export interface CustomScenarioRequest {
  title: string
  situation: string
  aiRole: string
  aiBehavior?: string
  goals: string[]
  cefrLevel?: CefrLevel
  hints?: string[]
}

export interface ScenarioSuggestResponse {
  rejected: boolean
  rejectReason?: string | null
  suggestion?: CustomScenarioRequest | null
  changes?: { field: string; note: string }[]
}

export interface SpeakingScenarioStats {
  total: number
  activeCount: number
  inactiveCount: number
  customCount: number
  byLevel: Record<CefrLevel, number>
}
export type IpaPhoneme = { id: number; symbol: string; phonemeType?: string; nameVi?: string | null }
export type IpaExampleWord = { id: number; word: string; ipaTranscription?: string | null; meaningVi?: string | null }
export type IpaPhonemeDetail = IpaPhoneme & { exampleWords: IpaExampleWord[] }
export type AudioUploadResponse = { url: string }

export type NotificationType = 'STREAK_REMINDER' | 'ASSIGNMENT_DUE' | 'NEW_MATERIAL' | 'TEACHER_COMMENT' | 'SYSTEM' | 'ASSIGNMENT' | 'GRADE' | 'ANNOUNCEMENT'

export type NotificationTargetRef = {
  route: string
  [param: string]: string | number | null | undefined
}

export type AppNotification = {
  id: number
  title: string
  message?: string | null
  isRead: boolean
  type?: NotificationType | null
  /**
   * Where tapping it leads, the same for web and mobile: a route plus its ids, e.g.
   * { route: 'SUBMISSION', courseId, assignmentId, submissionId }. Each client maps the route to its own screen.
   */
  target?: NotificationTargetRef | null
  createdAt: string
}

// ==========================================
// Placement Test Question Bank Types (Admin)
// ==========================================

export type QuestionSkill = 'VOCABULARY' | 'GRAMMAR' | 'READING' | 'LISTENING' | 'PRONUNCIATION'

export type PlacementQuestionType =
  | 'MULTIPLE_CHOICE'
  | 'FILL_BLANK'
  | 'READING_COMPREHENSION'
  | 'LISTENING'
  | 'PRONUNCIATION'

export interface AdminPlacementQuestion {
  id: number
  cefrLevel: CefrLevel
  skill: QuestionSkill
  questionType: PlacementQuestionType
  contentJson: string
  correctAnswer: string
  timeoutSeconds: number
  difficultyIndex?: number | null
  placementAudioUrl?: string | null
  isActive: boolean
  createdAt: string
  updatedAt?: string | null
}

export interface AdminQuestionRequestPayload {
  cefrLevel: CefrLevel
  skill: QuestionSkill
  questionType: PlacementQuestionType
  contentJson: string
  correctAnswer: string
  timeoutSeconds: number
  difficultyIndex?: number | null
  isActive?: boolean
}

export interface QuestionBankCellStat {
  cefrLevel: CefrLevel
  skill: QuestionSkill
  activeCount: number
  inactiveCount: number
}

export interface QuestionBankStats {
  totalActive: number
  totalInactive: number
  byLevel: Record<string, number>
  bySkill: Record<string, number>
  breakdown: QuestionBankCellStat[]
}

export interface MultipleChoiceContent {
  question: string
  options: string[]
  explanation?: string
}

export interface FillBlankContent {
  question: string
  options?: string[]
  explanation?: string
}

export interface ReadingComprehensionContent {
  passage: string
  question: string
  options: string[]
  explanation?: string
}

export interface ListeningContent {
  transcript: string
  audioUrl?: string
  question: string
  options: string[]
  explanation?: string
}

export interface PronunciationContent {
  word: string
  referenceText?: string
  ipaTranscription: string
  assessmentFocus: string
  instruction?: string
}

/** GET /teacher/students/{studentId}/progress — learner-wide numbers, no assignments or grades. */
export type ProgressRange = '7d' | '30d' | '90d'

export interface LearnerSkill {
  skill: 'VOCABULARY' | 'SPEAKING' | 'PRONUNCIATION' | 'READING' | 'LISTENING' | 'GRAMMAR' | string
  cefrLevel?: string | null
  source: 'PLACEMENT' | 'PRACTICE' | string
  mastery?: number | null
  trend?: 'UP' | 'DOWN' | 'STABLE' | string | null
  lastPracticedAt?: string | null
}

export interface StudentProgressDay {
  date: string
  studied: boolean
  totalMinutes: number
  activityCount: number
  overallMastery?: number | null
}

/** Roadmap item status: LOCKED, AVAILABLE, IN_PROGRESS, COMPLETED */
export interface RoadmapModuleProgress {
  moduleKey: string
  /** VOCABULARY, SPEAKING, IPA_PRONUNCIATION */
  type: string
  title: string
  cefrLevel?: string | null
  status?: string
  doneCount?: number | null
  totalCount?: number | null
  progressPercent?: number | null
  completedAt?: string | null
  days?: RoadmapModuleDay[] | null
}

export interface RoadmapModuleDay {
  dayNumber: number
  contentItemIds: number[]
  remainingContentItemIds?: number[] | null
  doneCount?: number | null
  isCompleted?: boolean | null
}

/** One of the 7 days of a stage, summed over its modules */
export interface RoadmapStageDay {
  dayNumber: number
  totalCount: number
  doneCount: number
  isCompleted: boolean
}

export interface RoadmapWeek {
  weekNumber: number
  title?: string
  description?: string | null
  status?: string
  progressPercent?: number | null
  modules?: RoadmapModuleProgress[]
  currentDay?: number | null
  days?: RoadmapStageDay[] | null
}

/** The day of the roadmap the student is on, and whether they are stuck on it */
export interface RoadmapDayStatus {
  week: number
  day: number
  /** First date Today Plan offered this day; null before it was offered */
  since?: string | null
  calendarDays: number
  /** Earlier dates on which the student practised the day, passed or not, but left part of that date's share undone */
  workedDays: number
  isStalled: boolean
}

/** SM-2 learning status of a word */
export type LearningStatus = 'NEW' | 'LEARNING' | 'REVIEWING' | 'MASTERED'

/** GET /teacher/students/{id}/pronunciation */
export interface StudentPronunciation {
  practiceCount: number
  averageScore?: number | null
  lastPracticedAt?: string | null
  phonemesPracticed: number
  phonemesTotal: number
  /** Weakest (lowest average) first */
  phonemes: {
    phonemeId: number
    symbol: string
    nameVi?: string | null
    type: string
    commonVietnameseError: boolean
    practiceCount: number
    averageScore?: number | null
    bestScore?: number | null
  }[]
}

/** One row of GET /teacher/students/{id}/pronunciation/practices */
export interface StudentPronunciationPractice {
  id: number
  practicedAt: string
  word: string
  ipaTranscription?: string | null
  meaningVi?: string | null
  phonemeId: number
  phonemeSymbol: string
  overallScore?: number | null
  fluencyScore?: number | null
  completenessScore?: number | null
  stressCorrect?: boolean | null
}

/** GET /teacher/students/{id}/vocabulary */
export interface StudentVocabulary {
  statusCounts: Record<string, number>
  totalWords: number
  dueForReview: number
  topics: { topicId: number; nameVi: string; nameEn: string; done: number; total: number; mastered: number; averageScore?: number | null }[]
  frequentlyWrongWords: { vocabularyId: number; word: string; wrongAnswers: number }[]
}

/** One row of GET /teacher/students/{id}/vocabulary/words */
export interface StudentWord {
  vocabularyId: number
  word: string
  definitionVi?: string | null
  topicName?: string | null
  status: string
  correctCount?: number | null
  incorrectCount?: number | null
  lastPracticedAt?: string | null
  nextReviewAt?: string | null
}

/** One row of GET /teacher/students/{id}/speaking-sessions */
export interface StudentSpeakingSession {
  sessionId: number
  scenarioId: number
  scenarioTitle: string
  cefrLevel?: string | null
  status: string
  startedAt?: string | null
  endedAt?: string | null
  durationSeconds?: number | null
  taskCompletionScore?: number | null
  fluencyScore?: number | null
  intonationScore?: number | null
  hintUsedCount?: number | null
  overallFeedback?: string | null
}

/** GET /teacher/students/{id}/speaking-sessions/{sessionId}: the session report shown to the student */
export interface SpeakingSessionReport {
  sessionId: number
  status: string
  fluencyScore?: number | null
  taskCompletionScore?: number | null
  intonationScore?: number | null
  xpEarned?: number | null
  hintUsedCount?: number | null
  /** The AI report; general_feedback holds strengths, weaknesses, overall_feedback */
  evaluation?: Record<string, unknown> | null
  turns: {
    id: number
    turnIndex: number
    speaker: 'STUDENT' | 'AI' | string
    transcriptText?: string | null
    grammarErrors?: { original: string; correction: string; explanation?: string | null }[] | null
    vocabularySuggestions?: { original: string; suggestion: string; reason?: string | null }[] | null
  }[]
}

/** GET /courses/{id}/syllabus/summary: whole syllabus, whatever the list's filters */
export interface SyllabusSummary {
  lessons: number
  lastWeek?: number | null
}

/** GET /teacher/courses/{id}/assignments/summary: every assignment of the course, whatever the list's search */
export interface AssignmentSummary {
  total: number
  /** No deadline, or deadline not passed */
  open: number
  activeStudents: number
  pendingGrading: number
  submitted: number
  /** total × activeStudents */
  expected: number
}

/** GET /teacher/courses/{id}/students/summary: whole course, whatever the list's filter */
export interface CourseStudentSummary {
  total: number
  active: number
  inactive: number
  averageScore?: number | null
  gradedStudents: number
}

/** GET /teacher/students/{id}/activities: one day, newest first */
export interface StudentActivity {
  date: string
  totalSeconds: number
  items: {
    occurredAt: string
    /** LearningEventType name, or ASSIGNMENT_SUBMITTED */
    type: string
    skill?: string | null
    title?: string | null
    score?: number | null
    durationSeconds?: number | null
  }[]
  /** Milestones reached that day, newest first */
  milestones?: {
    /** STREAK, ACTIVITY_COUNT, SKILL_MASTERY, ROADMAP_MODULE, ROADMAP_WEEK, ROADMAP */
    type: string
    key: string
    achievedAt: string
    payload: Record<string, unknown>
  }[]
  /** The plan suggested to the student that day, as stored; null when they did not open it */
  plan?: {
    date: string
    estimatedMinutes: number
    completedMinutes: number
    progressPercent: number
    isCompleted: boolean
    activities: {
      recommendationId: string
      /** VOCABULARY_REVIEW, VOCABULARY_TOPIC, ROADMAP_MODULE, PRONUNCIATION, SPEAKING, ASSIGNMENT, SKILL_EXERCISE */
      type: string
      title: string
      estimatedMinutes: number
      /** SRS_DUE, ROADMAP_NEXT, WEAK_PHONEME, WEAK_SKILL, GOAL_FOCUS, ASSIGNMENT_OVERDUE, ASSIGNMENT_DUE, COURSE_SYLLABUS, SKILL_REFRESH, KEEP_STREAK */
      reasonCode: string
      /** TODO, IN_PROGRESS, COMPLETED */
      status: string
      completedUnits: number
      totalUnits: number
      progressPercent: number
      isCompleted: boolean
    }[]
  } | null
}

export interface TeacherStudentProgress {
  student: UserSummary
  stats?: {
    totalXp?: number
    currentStreak?: number
    longestStreak?: number | null
    totalStudyMinutes?: number | null
    lastActivityDate?: string | null
    streakFreezeCount?: number | null
  } | null
  profile?: {
    cefr?: string | null
    cefrSource?: string | null
    overallMastery?: number | null
    skills: LearnerSkill[]
  } | null
  summary?: {
    today?: { totalMinutes: number; activityCount: number } | null
    streak?: { current: number; studiedToday: boolean } | null
    focusSkills: string[]
    changes?: { comparedWith?: string | null; skills: { skill: string; from: number; to: number; delta: number }[] } | null
  } | null
  history: { range: ProgressRange; days: StudentProgressDay[] }
  /** When the current roadmap was generated: week 1 starts that day */
  roadmapStartedAt?: string | null
  /** Null without a roadmap, once it is finished, or while the stage quiz is pending */
  roadmapDay?: RoadmapDayStatus | null
  roadmap?: {
    roadmapVersion?: number
    completed: boolean
    /** CEFR the roadmap started from. */
    cefrLevel?: string | null
    currentCefrLevel?: string | null
    targetCefrLevel?: string | null
    totalWeeks: number
    completedWeeks: number
    currentWeek?: number | null
    currentDay?: number | null
    totalModules: number
    completedModules: number
    percentCompleted: number
    currentModuleKey?: string | null
    nextSuggestedModule?: string | null
    milestones?: RoadmapWeek[]
  } | null
}

/** One roadmap of a student (GET /teacher/students/{id}/roadmaps), newest first. */
export interface RoadmapHistoryItem {
  version: number
  current: boolean
  cefrLevel?: string | null
  targetCefrLevel?: string | null
  totalWeeks: number
  generatedAt: string
  /** When a newer roadmap replaced it; null for the current one. */
  supersededAt?: string | null
  completedModules: number
  totalModules: number
  percentCompleted: number
  /** The final test that closed it, if any. */
  finalCefrBefore?: CefrLevel | null
  finalCefrAfter?: CefrLevel | null
  finalSkipped: boolean
}

export type TestHistoryStatus = 'COMPLETED' | 'IN_PROGRESS' | 'SKIPPED'

/** One placement or final test (GET /teacher/students/{id}/tests); a skipped one has no sessionId. */
export interface TestHistoryItem {
  sessionId?: number | null
  purpose: 'PLACEMENT' | 'FINAL'
  roadmapVersion?: number | null
  status: TestHistoryStatus
  startedAt?: string | null
  finishedAt?: string | null
  cefrBefore?: CefrLevel | null
  cefr?: CefrLevel | null
  answered: number
  correct: number
  totalQuestions: number
}

export interface TestSkillResult {
  skill: string
  cefr?: CefrLevel | null
  answered: number
  correct: number
  score?: number | null
}

/** One answered question as the student saw it. */
export interface TestAnswerReview {
  index: number
  questionId: number
  skill: string
  cefrLevel?: CefrLevel | null
  questionType?: string | null
  /** question, options, passage, audioUrl, word, referenceText, ipaTranscription… depending on the type. */
  content: Record<string, unknown>
  answerGiven?: string | null
  correctAnswer?: string | null
  explanation?: string | null
  correct: boolean
  timeSpentMs?: number | null
  pronunciationScore?: number | null
  accuracyScore?: number | null
  fluencyScore?: number | null
  completenessScore?: number | null
  answeredAt?: string | null
}

export interface TestDetail {
  summary: TestHistoryItem
  skills: TestSkillResult[]
  answers: TestAnswerReview[]
}

/** Announcements and assignment reminders sent by a teacher or an admin (/announcements). */
export type AnnouncementKind = 'ANNOUNCEMENT' | 'ASSIGNMENT_REMINDER'
export type AnnouncementAudience =
  | 'ALL_STUDENTS' | 'ALL_TEACHERS' | 'ALL_USERS' | 'COURSE' | 'SELECTED_STUDENTS' | 'SELECTED_USERS'

export interface Announcement {
  id: number
  kind: AnnouncementKind
  audience: AnnouncementAudience
  courseId?: number | null
  courseName?: string | null
  assignmentId?: number | null
  assignmentTitle?: string | null
  title: string
  body: string
  recipientCount: number
  senderId: number
  senderName?: string | null
  createdAt: string
}

export interface AnnouncementPayload {
  audience: AnnouncementAudience
  courseId?: number
  /** SELECTED_USERS only (admins): the people picked by hand. */
  userIds?: number[]
  title: string
  body: string
}

/** An assignment of a course with how many ACTIVE students have not submitted it. */
export interface ReminderAssignment {
  id: number
  title: string
  moduleType: ModuleType
  deadlineAt?: string | null
  pendingCount: number
}

export interface PendingStudent {
  studentId: number
  fullName: string
  email: string
  avatarUrl?: string | null
}

export interface AssignmentReminderResult {
  remindedCount: number
  /** Already reminded of this assignment in the current hour, so left alone */
  skippedCount: number
  announcement?: Announcement | null
}

/** One skill row of an end-of-roadmap report (GET /teacher/students/{id}/final-assessments). */
export interface FinalAssessmentSkill {
  skill: string
  /** false for speaking: not in the test, from practice only */
  inTest: boolean
  cefrBefore?: string | null
  cefrAfter?: string | null
  scoreBefore?: number | null
  scoreAfter?: number | null
  levelGain?: number | null
  practiceScore?: number | null
  evidence: number
  lowEvidence: boolean
}

export interface FinalAssessment {
  id: number
  roadmapVersion: number
  status: 'PENDING' | 'READY'
  skipped: boolean
  placementSkipped: boolean
  cefrBefore?: string | null
  cefrAfter: string
  skills: FinalAssessmentSkill[]
  overview: { weeks: number; studyMinutes: number; activeDays: number; activities: number }
  strengths: string[]
  weaknesses: string[]
  feedback?: {
    summary: string
    strengths: { skill: string; text: string }[]
    weaknesses: { skill: string; text: string; advice: string }[]
  } | null
  feedbackSource?: 'AI' | 'TEMPLATE' | null
  recommendation: { rule?: string; targetCefr?: string; focusSkills?: string[]; dailyStudyMinutes?: number | null }
  nextRoadmapVersion?: number | null
  completedAt: string
}

export type LeaderboardMetric = 'XP' | 'STUDY_TIME'
export type LeaderboardPeriod = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'ALL_TIME'

/** Score is XP for metric XP and minutes for STUDY_TIME. */
export interface GlobalLeaderboardEntry {
  rank: number
  userId: number
  displayName: string
  avatarUrl?: string | null
  score: number
  currentViewer: boolean
  /** Set for teacher viewers: the entry is a student of one of their courses. */
  myStudent: boolean
}

export interface GlobalLeaderboardResponse {
  metric: LeaderboardMetric
  period: LeaderboardPeriod
  periodStart: string
  periodEnd: string
  resetsAt?: string | null
  totalParticipants: number
  top: GlobalLeaderboardEntry[]
  around: GlobalLeaderboardEntry[]
}

export interface AdminLeaderboardEntry {
  rank: number
  userId: number
  fullName: string
  email: string
  avatarUrl?: string | null
  score: number
  /** Set when a teacher views the ranking and the student is in one of their courses. */
  myStudent?: boolean
}

export interface AdminLeaderboardPage {
  metric: LeaderboardMetric
  period: LeaderboardPeriod
  periodStart: string
  periodEnd: string
  resetsAt?: string | null
  totalParticipants: number
  matched: number
  page: number
  size: number
  entries: AdminLeaderboardEntry[]
}

export interface LeaderboardExclusion {
  userId: number
  fullName: string
  email: string
  reason: string
  excludedByName?: string | null
  createdAt: string
}

export type LeaderboardJobStatus = 'RUNNING' | 'SUCCESS' | 'PARTIAL' | 'FAILED'

export interface LeaderboardJobRun {
  id: number
  jobType: string
  runDate: string
  status: LeaderboardJobStatus
  dryRun: boolean
  globalNotifications: number
  courseCount: number
  courseNotifications: number
  error?: string | null
  startedAt: string
  finishedAt?: string | null
}

export type LeagueTier = 'BRONZE' | 'SILVER' | 'GOLD' | 'SAPPHIRE' | 'DIAMOND'

export type LeagueZone = 'PROMOTION' | 'SAFE' | 'DEMOTION'
export type LeagueOutcome = 'PROMOTED' | 'DEMOTED' | 'STAY'
export type LeagueIneligibleReason = 'EXCLUDED' | 'HIDDEN' | 'INACTIVE'

export interface LeagueWeek {
  weekStart: string
  weekEnd: string
  current: boolean
  settled: boolean
  members: number
}

export interface LeagueOverview {
  /** Server switch `league.enabled`; while false students get an error on the league screen and the nightly job does nothing. */
  enabled: boolean
  weekStart: string
  weekEnd: string
  settled: boolean
  totalMembers: number
  /** promoted, demoted and kept stay 0 until the week is settled. */
  tiers: Array<{ tier: LeagueTier; cohorts: number; members: number; promoted: number; demoted: number; kept: number }>
  /** Rules this week runs under; null until the week's rules are fixed (league off, or the daily job has not run). */
  activeRules: LeagueRules | null
}

export interface LeagueCohortSummary {
  id: number
  number: number
  tier: LeagueTier
  settled: boolean
  members: number
  totalXp: number
  topXp: number
  promoted: number
  demoted: number
}

export interface LeagueCohortPage {
  weekStart: string
  tier: LeagueTier
  page: number
  size: number
  total: number
  cohorts: LeagueCohortSummary[]
}

/** rank, zone and outcome are null for members who are not ranked (see ineligibleReason). */
export interface LeagueCohortMember {
  rank: number | null
  userId: number
  fullName: string
  email: string
  avatarUrl?: string | null
  xp: number
  zone: LeagueZone | null
  outcome: LeagueOutcome | null
  ineligibleReason: LeagueIneligibleReason | null
}

/** For a week in progress zone is a projection; once settled it is what happened. */
export interface LeagueCohortDetail {
  cohortId: number
  number: number
  weekStart: string
  weekEnd: string
  tier: LeagueTier
  settled: boolean
  rankedCount: number
  promoteSlots: number
  demoteSlots: number
  minXpToPromote: number
  members: LeagueCohortMember[]
}

export interface LeagueStudentHit {
  userId: number
  fullName: string
  email: string
  avatarUrl?: string | null
  tier: LeagueTier
  cohortId: number | null
  cohortNumber: number | null
}

export interface LeagueStudentWeek {
  weekStart: string
  cohortId: number
  cohortNumber: number
  tier: LeagueTier
  size: number
  rank: number | null
  xp: number
  zone: LeagueZone | null
}

export interface LeagueStudentHistoryEntry {
  weekStart: string
  tier: LeagueTier
  cohortId: number
  cohortNumber: number
  rank: number
  xp: number
  outcome: LeagueOutcome
}

export interface LeagueStudentDetail {
  userId: number
  fullName: string
  email: string
  avatarUrl?: string | null
  tier: LeagueTier
  ineligibleReason: LeagueIneligibleReason | null
  /** Null until the student has XP this week. */
  currentWeek: LeagueStudentWeek | null
  history: LeagueStudentHistoryEntry[]
}

export type SettingGroup = 'MINIGAME_XP' | 'REVIEW_XP' | 'PRONUNCIATION_XP' | 'SPEAKING_XP' | 'DAILY_GOAL' | 'LEAGUE'

export type MinigameXpConfig = {
  matchingFlash: number
  listenChoose: number
  wordScramble: number
  fillContext: number
  speedBonusXp: number
  fastAnswerSeconds: number
}

export type ReviewXpConfig = { again: number; hard: number; fair: number; good: number; easy: number }

export type PronunciationXpConfig = {
  minScoreForXp: number
  mediumScore: number
  highScore: number
  xpLow: number
  xpMedium: number
  xpHigh: number
  dailyXpCap: number
}

export type SpeakingXpConfig = { baseXp: number; maxHintBonus: number; penaltyPerHint: number; customScenarioXp: number }

export type DailyGoalConfig = { options: number[] }

export type LeagueRules = { cohortSize: number; promoteCount: number; demoteCount: number; minXpToPromote: number }

export interface SettingValueMap {
  MINIGAME_XP: MinigameXpConfig
  REVIEW_XP: ReviewXpConfig
  PRONUNCIATION_XP: PronunciationXpConfig
  SPEAKING_XP: SpeakingXpConfig
  DAILY_GOAL: DailyGoalConfig
  LEAGUE: LeagueRules
}

/** `version` is 0 while the group uses its defaults; send it back unchanged when saving. */
export interface SystemSetting<G extends SettingGroup = SettingGroup> {
  group: G
  value: SettingValueMap[G]
  defaultValue: SettingValueMap[G]
  customized: boolean
  version: number
  updatedById: number | null
  updatedByName: string | null
  updatedAt: string | null
}

export type AnySystemSetting = { [G in SettingGroup]: SystemSetting<G> }[SettingGroup]

export interface SettingFieldError {
  field: string
  message: string
}

export type SettingAuditAction = 'UPDATE' | 'RESET'

export interface SettingAudit {
  id: number
  group: SettingGroup
  action: SettingAuditAction
  oldValue: SettingValueMap[SettingGroup]
  newValue: SettingValueMap[SettingGroup]
  changedById: number | null
  changedByName: string | null
  changedAt: string
}

export interface AlgorithmParameters {
  fsrs: {
    desiredRetention: number
    maximumIntervalDays: number
    /** FSRS-5 weights w0..w18 */
    weights: number[]
    gradeByRating: Record<string, number>
  }
  vocabularyReview: {
    sessionWords: number
    lowRecall: number
    highRecall: number
    slowFactor: number
    fastFactor: number
    learningStabilityDays: number
    masteredStabilityDays: number
    proficientStabilityDays: number
    masteredSpacingDays: number
    requiredTypedCorrect: number
    requiredUsageCorrect: number
  }
  placement: {
    skillOrder: string[]
    levels: string[]
    startLevel: string
    placementQuestions: number
    finalTestQuestions: number
    /** BAYES_1PL_V1 or STAIRCASE (older servers send neither) */
    model?: string
    irtSkills?: string[]
    priorMean?: number
    priorSd?: number
    gridMin?: number
    gridMax?: number
    gridStep?: number
    gridPoints?: number
  }
  learner: {
    placementConfidence: number
    finalTestConfidence: number
    eloStudentAlpha: number
    eloStudentBeta: number
    eloItemAlpha: number
    eloItemBeta: number
    /** Starting Elo rating of A1..C2 */
    eloCefrAnchors: number[]
    kalmanInitialVariance: number
    kalmanProcessNoisePerDay: number
    kalmanPronunciationNoise: number
    kalmanSpeakingNoise: number
  }
  recommendation: {
    rulesVersion: string
    defaultBudgetMinutes: number
    weakPhonemeThreshold: number
    assignmentHorizonDays: number
    maxWeakPhonemes: number
    recentPracticeMinutes: number
    refreshAfterMinutes: number
    maxOverdueAssignments: number
    courseSyllabusWords: number
    algorithmVersion: string
    targetCorrect: number
    fitWidth: number
    spacingHours: number
    deadlineHours: number
    /** Next item of a skill already in the plan is worth this times its value */
    diversityFactor: number
    priorityWeights: { goal: number; roadmap: number; deadline: number }
    /** Learning gain per activity type, 1 until measured */
    effect: Record<string, number>
  }
}

// ── Teacher - Student Chat (Pro Max) ──────────────────────────────
export interface ChatContact {
  counterpartId: number
  fullName: string
  email: string
  avatarUrl: string | null
  role: 'TEACHER' | 'STUDENT' | 'ADMIN'
  courseNames: string[]
  canChat: boolean
  cannotChatReason?: string | null
  conversationId?: number | null
}

export type ChatConversationType = 'DIRECT' | 'GROUP'
export type ChatMemberRole = 'ADMIN' | 'MEMBER'

export interface ChatMember {
  userId: number
  fullName: string
  email?: string | null
  avatarUrl: string | null
  role: 'TEACHER' | 'STUDENT' | 'ADMIN'
  memberRole: ChatMemberRole
  lastReadId: number
}

export interface ChatConversation {
  id: number
  type?: ChatConversationType
  /** Group name, or the counterpart's name for a direct chat. */
  name?: string | null
  avatarUrl?: string | null
  memberCount?: number
  createdById?: number | null
  /** Direct chats only. */
  counterpartId: number | null
  counterpartName: string | null
  counterpartEmail?: string | null
  counterpartAvatar: string | null
  counterpartRole: 'TEACHER' | 'STUDENT' | 'ADMIN' | null
  lastMessageId?: number | null
  lastMessageSenderId?: number | null
  lastMessageContent?: string | null
  lastMessageAt: string | null
  unreadCount: number
  canSend: boolean
  myLastReadId?: number
  /** Messages up to this id were deleted from the current user's view; 0 if never. */
  myClearedBeforeId?: number
  members?: ChatMember[]
}

export interface ChatReplyPreview {
  id: number
  senderId: number
  senderName: string
  content: string | null
  attachmentType?: ChatAttachmentKind | null
  attachmentName?: string | null
  deleted: boolean
}

export interface ChatMessage {
  id: number
  conversationId: number
  senderId: number
  senderName: string
  senderAvatar: string | null
  clientMessageId: string
  content: string
  attachmentUrl: string | null
  attachmentName?: string | null
  attachmentType?: ChatAttachmentKind | null
  attachmentSize?: number | null
  kind?: 'USER' | 'SYSTEM'
  replyTo?: ChatReplyPreview | null
  editedAt?: string | null
  deleted?: boolean
  createdAt: string
  isMine: boolean
  /** Local-only status for optimistic rendering. */
  status?: 'SENDING' | 'SENT' | 'FAILED'
}

export interface ChatMessageWindow {
  messages: ChatMessage[]
  hasMoreBefore: boolean
  hasMoreAfter: boolean
}

export type ChatAttachmentKind = 'IMAGE' | 'VIDEO' | 'AUDIO' | 'FILE'

export interface ChatAttachmentUpload {
  url: string
  name: string
  type: ChatAttachmentKind
  size: number
}

export interface ChatUnreadCount {
  unreadCount: number
}

export interface RealtimeTicket {
  ticket: string
  expiresInSeconds: number
}

export interface RealtimeEvent<T = unknown> {
  eventId: string
  type: 'chat.message' | 'chat.read' | string
  sentAt: string
  targetUserId: number
  data: T
}

export interface ChatMessageEventData {
  conversationId: number
  message: ChatMessage
}

export interface ChatReadEventData {
  conversationId: number
  readerId: number
  lastReadMessageId: number
}

export interface ChatConversationEventData {
  conversationId: number
}


// ── Adaptive v2: model evaluation (admin) ─────────────────────────
export type EvaluationStatus = 'OK' | 'NOT_ENOUGH_DATA'

/** Lower log-loss and RMSE are better; higher AUC and accuracy are better. Null when the test part is empty. */
export interface PredictionMetrics {
  answers: number
  logLoss: number | null
  rmse: number | null
  auc: number | null
  accuracy: number | null
}

export interface EloParams {
  studentAlpha: number
  studentBeta: number
  itemAlpha: number
  itemBeta: number
}

export interface KalmanErrors {
  scores: number
  mae: number | null
  rmse: number | null
}

export interface ModelEvaluation {
  from: string
  to: string
  generatedAt: string
  elo: {
    status: EvaluationStatus
    answers: number
    testAnswers: number
    learners: number
    items: number
    current: EloParams
    currentMetrics: PredictionMetrics
    itemMeanBaseline: PredictionMetrics
    studentMeanBaseline: PredictionMetrics
    beatsBaselines: boolean
    best: EloParams
    bestMetrics: PredictionMetrics
    grid: Array<{ studentAlpha: number; studentBeta: number; logLoss: number | null; auc: number | null }>
  }
  kalman: Array<{
    skill: 'PRONUNCIATION' | 'SPEAKING' | string
    status: EvaluationStatus
    scores: number
    testScores: number
    learners: number
    processNoisePerDay: number
    measurementNoise: number
    estimatedMeasurementNoise: number | null
    current: KalmanErrors
    movingAverageBaseline: KalmanErrors
    lastScoreBaseline: KalmanErrors
    beatsMovingAverage: boolean
    bestProcessNoisePerDay: number
    best: KalmanErrors
    grid: Array<{ processNoisePerDay: number; rmse: number | null }>
  }>
}

export type CalibrationStatus = 'OK' | 'TOO_LOW' | 'TOO_HIGH' | 'NOT_ENOUGH_DATA'

export interface ReviewCalibration {
  from: string
  to: string
  slowFactor: number
  fastFactor: number
  minReviews: number
  ratings: Array<{
    rating: 'AGAIN' | 'HARD' | 'GOOD' | 'EASY'
    reviews: number
    recalledNextPct: number | null
    predictedRecallPct: number | null
    averageGapDays: number | null
    targetLowPct: number | null
    targetHighPct: number | null
    status: CalibrationStatus
    suggestion: string | null
  }>
  fsrsCalibration: Array<{ fromPct: number; toPct: number; reviews: number; predictedPct: number | null; rememberedPct: number | null }>
}

export interface RecommendationOutcome {
  type: string | null
  shown: number
  startedPct: number | null
  completedPct: number | null
  averageReward: number | null
  averageMasteryGain: number | null
}

/** GET /admin/adaptive/roadmap-metrics: percentages 0–100, durations in calendar days (first and last day counted) */
export interface RoadmapMetrics {
  from: string
  to: string
  stallDays: number
  days: {
    dayNumber: number
    started: number
    finished: number
    finishedPct: number | null
    finishedSameDayPct: number | null
    stalled: number
    avgCalendarDays: number | null
  }[]
  stages: { completed: number; avgCalendarDays: number | null; medianCalendarDays: number | null }
}

export interface RecommendationMetrics {
  from: string
  to: string
  algorithmVersion: string
  targetCorrect: number
  overall: RecommendationOutcome
  byType: RecommendationOutcome[]
  fitCurve: Array<{ fromPct: number; toPct: number; shown: number; completedPct: number | null; averageMasteryGain: number | null }>
}

export interface AhpResult {
  criteria: string[]
  judges: number
  weights: Record<string, number>
  lambdaMax: number
  consistencyIndex: number
  consistencyRatio: number
  consistent: boolean
  judgeConsistencyRatios: number[]
  priorityWeights: Record<string, number>
  configuration: Record<string, string>
}

// ===== AI tutor =====

export type TutorDocumentStatus = 'PENDING' | 'PROCESSING' | 'READY' | 'NO_TEXT' | 'FAILED'
export type TutorMaterialAiStatus = TutorDocumentStatus | 'UNSUPPORTED'
export type TutorMessageRole = 'USER' | 'ASSISTANT'
export type TutorMessageMode = 'ASK' | 'SUMMARY'
export type TutorMessageStatus = 'STREAMING' | 'COMPLETED' | 'CANCELLED' | 'FAILED'
export type TutorSourceType = 'GRAMMAR_POINT' | 'EXERCISE_ITEM' | 'VOCABULARY' | 'MATERIAL' | 'ATTACHMENT'
export type TutorActionType = 'OPEN_EXERCISE' | 'OPEN_GRAMMAR' | 'OPEN_VOCABULARY' | 'OPEN_MATERIAL'
export type TutorFileType = 'PDF' | 'DOCX' | 'PPTX' | 'XLSX' | 'TXT'
export type TutorPageUnit = 'PAGE' | 'SLIDE' | 'SHEET' | 'SECTION'

export interface TutorDocument {
  id: number
  kind: 'MATERIAL' | 'ATTACHMENT'
  materialId: number | null
  courseId: number | null
  conversationId: number | null
  title: string
  fileType: TutorFileType
  status: TutorDocumentStatus
  pageCount: number | null
  truncated: boolean | null
  hasSummary: boolean | null
  expiresAt: string | null
}

export interface TutorConversation {
  id: number
  title: string | null
  document: TutorDocument | null
  /** Only in the conversation detail; null in the list. */
  attachments: TutorDocument[] | null
  /** The course material it was opened on was deleted: history stays, new questions are refused (9505). */
  documentRemoved?: boolean
  createdAt: string
  updatedAt: string
}

export interface TutorCitation {
  n: number
  sourceType: TutorSourceType
  sourceId: number
  courseId?: number
  title: string
  page?: number
  unit?: TutorPageUnit
}

export interface TutorAction {
  type: TutorActionType
  id: number
  label: string
  courseId?: number
  page?: number
  unit?: TutorPageUnit
}

export interface TutorMessage {
  id: number
  conversationId: number
  role: TutorMessageRole
  mode: TutorMessageMode
  documentId: number | null
  content: string
  citations: TutorCitation[]
  actions: TutorAction[]
  status: TutorMessageStatus
  createdAt: string
}

export interface TutorConfig {
  /** false: every other tutor endpoint answers 503 (9512). */
  enabled: boolean
  maxMessageChars: number
  dailyLimit: number | null
  attachment: { fileTypes: TutorFileType[]; maxBytes: number; maxPerConversation: number; retentionDays: number }
}

export interface TutorSendMessageRequest {
  content?: string
  mode?: TutorMessageMode
  documentId?: number
  clientMessageId: string
}

export interface TutorSendMessageResponse {
  userMessageId: number
  assistantMessageId: number | null
  status: TutorMessageStatus
}

/** tutor.* realtime events; they may arrive out of order (backend docs/ai_tutor/realtime-tutor.md). */
export type TutorRealtimeEvent =
  | { type: 'tutor.delta'; data: { messageId: number; conversationId: number; seq: number; text: string } }
  | { type: 'tutor.citations'; data: { messageId: number; conversationId: number; items: TutorCitation[] } }
  | { type: 'tutor.actions'; data: { messageId: number; conversationId: number; items: TutorAction[] } }
  | { type: 'tutor.done'; data: { messageId: number; conversationId: number; status: TutorMessageStatus; content: string;
      citations: TutorCitation[]; actions: TutorAction[]; inputTokens: number | null; outputTokens: number | null } }
  | { type: 'tutor.error'; data: { messageId: number; conversationId: number; status: 'FAILED'; code: number; message: string; content: string } }
  | { type: 'tutor.document'; data: { documentId: number; conversationId: number | null; status: TutorDocumentStatus; pageCount: number | null; truncated: boolean } }

export interface TutorUsage {
  from: string
  to: string
  days: { date: string; questions: number; summaries: number; inputTokens: number; outputTokens: number; failed: number }[]
  byRole: { role: string; questions: number; inputTokens: number; outputTokens: number }[]
  topUsers: { userId: number; fullName: string; role: string; questions: number; inputTokens: number; outputTokens: number }[]
  failureRate: number
  documents: Record<string, number>
}

export interface CatSimulationMetrics {
  mae: number
  rmse: number
  cefrExactPct: number
  cefrWithinOnePct: number
  coverage90Pct: number | null
  averageSd: number | null
  p95SelectionMs: number
}

export interface CatSimulation {
  purpose: 'PLACEMENT' | 'FINAL'
  itemsPerSkill: number
  learners: number
  seed: number
  priorMean: number
  priorSd: number
  bankSizes: Record<string, number>
  syntheticBanks: string[]
  scenarios: Array<{ key: string; label: string; guessing: number; difficultyNoise: number; staircase: CatSimulationMetrics; bayes: CatSimulationMetrics }>
}

export interface AdminTeachingDayLoad {
  date: string
  sessions: number
  minutes: number
}

export interface AdminTeacherLoad {
  teacherId: number
  fullName: string | null
  email: string
  avatarUrl: string | null
  /** Courses enrolling or in progress. */
  runningCourses: number
  sessions: number
  minutes: number
  /** Pairs of the teacher's live sessions that overlap; cancelled sessions are not counted. */
  clashes: number
  /** Monday first, seven entries. */
  days: AdminTeachingDayLoad[]
}

export interface AdminTeachingWeek {
  from: string
  to: string
  teachers: AdminTeacherLoad[]
}
