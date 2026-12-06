import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Activity, Award, BookOpen, BookOpenText, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, ClipboardList, Flag, Flame, Gamepad2, GraduationCap, Layers, Map as MapIcon, Mic, Send, Trophy, Volume2 } from 'lucide-react'
import DatePicker from '../common/DatePicker'
import { courseService } from '../../services/courseService'
import type { StudentActivity } from '../../types'
import { formatNumber } from '../../utils/format'

const ACTIVITY_TYPES: Record<string, { label: string; icon: JSX.Element }> = {
  VOCAB_REVIEWED: { label: 'Ôn flashcard', icon: <Layers size={14} /> },
  VOCAB_ROUND_COMPLETED: { label: 'Chơi mini-game', icon: <Gamepad2 size={14} /> },
  PRONUNCIATION_PRACTICED: { label: 'Luyện phát âm', icon: <Volume2 size={14} /> },
  SPEAKING_SESSION_EVALUATED: { label: 'Luyện nói với AI', icon: <Mic size={14} /> },
  SKILL_EXERCISE_COMPLETED: { label: 'Làm bài luyện kỹ năng', icon: <BookOpenText size={14} /> },
  ASSIGNMENT_SUBMITTED: { label: 'Nộp bài tập', icon: <Send size={14} /> },
  PLACEMENT_COMPLETED: { label: 'Làm bài kiểm tra đầu vào', icon: <GraduationCap size={14} /> },
}

/** The activities the study time chart counts; a submission or a placement test is shown but not counted. */
const STUDY_TYPES = new Set(['VOCAB_REVIEWED', 'VOCAB_ROUND_COMPLETED', 'PRONUNCIATION_PRACTICED', 'SPEAKING_SESSION_EVALUATED', 'SKILL_EXERCISE_COMPLETED'])

const SKILL_NAMES: Record<string, string> = {
  VOCABULARY: 'Từ vựng', SPEAKING: 'Nói', PRONUNCIATION: 'Phát âm', READING: 'Đọc', LISTENING: 'Nghe', GRAMMAR: 'Ngữ pháp',
}
type Milestone = Pick<NonNullable<StudentActivity['milestones']>[number], 'type' | 'payload'>
/** A reached milestone in words, from its type and stored payload; also used by the learning log. */
export function describeMilestone(milestone: Milestone): { label: string; icon: JSX.Element } {
  const value = (field: string) => milestone.payload?.[field]
  switch (milestone.type) {
    case 'STREAK': return { label: `Học liên tục ${value('streak')} ngày`, icon: <Flame size={15} /> }
    case 'ACTIVITY_COUNT': return { label: `Đạt ${value('threshold')} hoạt động học`, icon: <Trophy size={15} /> }
    case 'SKILL_MASTERY': return {
      label: `${SKILL_NAMES[String(value('skill'))] ?? value('skill')} đạt ${value('threshold')} điểm`,
      icon: <Award size={15} />,
    }
    case 'ROADMAP_MODULE': return { label: `Xong một bài của chặng ${value('weekNumber')} lộ trình`, icon: <MapIcon size={15} /> }
    case 'ROADMAP_WEEK': return { label: `Hoàn thành chặng ${value('weekNumber')} lộ trình`, icon: <MapIcon size={15} /> }
    case 'ROADMAP': return { label: 'Hoàn thành toàn bộ lộ trình', icon: <Flag size={15} /> }
    default: return { label: milestone.type, icon: <Award size={15} /> }
  }
}

const PLAN_TYPES: Record<string, { label: string; className: string; icon: JSX.Element }> = {
  VOCABULARY_REVIEW: { label: 'Ôn từ vựng', className: 'vocabulary', icon: <Layers size={14} /> },
  VOCABULARY_TOPIC: { label: 'Mini-game chủ đề', className: 'vocabulary', icon: <Gamepad2 size={14} /> },
  ROADMAP_MODULE: { label: 'Lộ trình', className: 'roadmap', icon: <MapIcon size={14} /> },
  ROADMAP_CHECKPOINT: { label: 'Kiểm tra cuối chặng', className: 'roadmap', icon: <MapIcon size={14} /> },
  PRONUNCIATION: { label: 'Phát âm', className: 'ipa_pronunciation', icon: <Volume2 size={14} /> },
  SPEAKING: { label: 'Luyện nói', className: 'speaking', icon: <Mic size={14} /> },
  ASSIGNMENT: { label: 'Bài tập', className: 'assignment', icon: <ClipboardList size={14} /> },
  SKILL_EXERCISE: { label: 'Bài luyện kỹ năng', className: 'skill_exercise', icon: <BookOpenText size={14} /> },
}
const PLAN_REASONS: Record<string, string> = {
  SRS_DUE: 'Từ đến hạn ôn',
  ROADMAP_NEXT: 'Bước tiếp theo của lộ trình',
  WEAK_PHONEME: 'Âm còn yếu',
  WEAK_SKILL: 'Kỹ năng còn yếu',
  SKILL_REFRESH: 'Giữ phong độ kỹ năng',
  GOAL_FOCUS: 'Theo mục tiêu học',
  ASSIGNMENT_OVERDUE: 'Bài tập quá hạn',
  ASSIGNMENT_DUE: 'Bài tập sắp đến hạn',
  COURSE_SYLLABUS: 'Theo giáo trình khóa học',
  KEEP_STREAK: 'Giữ chuỗi học',
}
/** Plan item status -> roadmap status chip colours (todo = light blue, in progress = solid blue, done = green). */
const PLAN_STATUS: Record<string, { label: string; chip: string }> = {
  TODO: { label: 'Chưa làm', chip: 'available' },
  IN_PROGRESS: { label: 'Đang làm', chip: 'in_progress' },
  COMPLETED: { label: 'Hoàn thành', chip: 'completed' },
}

/** Local calendar date as yyyy-MM-dd (never toISOString, which shifts to UTC). */
const isoDate = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
const shiftDay = (day: string, days: number) => {
  const [y, m, d] = day.split('-').map(Number)
  return isoDate(new Date(y, m - 1, d + days))
}
const time = (value: string) => value.slice(11, 16)
/** Rows of done activities shown before "Xem thêm". */
const COLLAPSED_ROWS = 2
const duration = (seconds?: number | null) => {
  if (!seconds) return null
  return seconds < 60 ? `${seconds} giây` : `${Math.round(seconds / 60)} phút`
}

/** What the student did on one day, newest first; opens on today and steps back day by day. */
export default function StudentActivityCard({ studentId }: { studentId: number }) {
  const today = isoDate(new Date())
  const [day, setDay] = useState(today)
  const [data, setData] = useState<StudentActivity | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    courseService.getStudentActivities(studentId, day)
      .then(result => { if (!cancelled) setData(result) })
      .catch(err => { if (!cancelled) setError(err instanceof Error ? err.message : 'Không tải được hoạt động.') })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [studentId, day])

  const items = data?.date === day ? data.items : []
  const milestones = data?.date === day ? data.milestones ?? [] : []
  const studyCount = items.filter(item => STUDY_TYPES.has(item.type)).length
  const submittedCount = items.filter(item => item.type === 'ASSIGNMENT_SUBMITTED').length
  const plan = data?.date === day ? data.plan : null
  const planDone = plan?.activities.filter(item => item.isCompleted).length ?? 0
  const isToday = day === today

  // The activity grid is auto-fill, so how many cards make two rows depends on its width: count its columns.
  const activityList = useRef<HTMLOListElement>(null)
  const [columns, setColumns] = useState(4)
  const [showAllActivities, setShowAllActivities] = useState(false)
  useEffect(() => { setShowAllActivities(false) }, [day])
  const hasItems = items.length > 0
  useLayoutEffect(() => {
    const list = activityList.current
    if (!list) return
    const measure = () => setColumns(Math.max(1, getComputedStyle(list).gridTemplateColumns.split(' ').filter(Boolean).length))
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(list)
    return () => observer.disconnect()
  }, [hasItems, loading])
  const collapsedCount = columns * COLLAPSED_ROWS
  const canCollapse = items.length > collapsedCount
  const visibleItems = canCollapse && !showAllActivities ? items.slice(0, collapsedCount) : items

  return (
    <section className="cc-form-card sd-card">
      <div className="sd-card-head">
        <h2 className="cm-section-title"><Activity size={17} /> Hoạt động {isToday ? 'hôm nay' : 'trong ngày'}</h2>
        <div className="sd-day-nav" role="group" aria-label="Chọn ngày">
          <button type="button" aria-label="Ngày trước" onClick={() => setDay(shiftDay(day, -1))}><ChevronLeft size={16} /></button>
          <DatePicker className="sd-day-picker" value={day} max={today} clearable={false} aria-label="Chọn ngày"
            onChange={value => { if (value) setDay(value) }} />
          <button type="button" aria-label="Ngày sau" disabled={isToday} onClick={() => setDay(shiftDay(day, 1))}><ChevronRight size={16} /></button>
        </div>
      </div>

      {loading && !data ? <p className="sm-muted">Đang tải hoạt động…</p>
        : error ? <p className="sm-muted">{error}</p>
        : (
          <>
            <div className="sd-subhead">
              <h3>Kế hoạch được đề xuất</h3>
              {plan && plan.activities.length > 0 && (
                <>
                  <span className="sd-count">{planDone}/{plan.activities.length} hoàn thành</span>
                  <span className="sd-subhead-meta">Dự kiến ~{plan.estimatedMinutes} phút</span>
                </>
              )}
            </div>
            {!plan ? (
              <p className="sm-muted">{isToday ? 'Học viên chưa mở kế hoạch học hôm nay.' : 'Học viên không mở kế hoạch học ngày này.'}</p>
            ) : plan.activities.length === 0 ? (
              <p className="sm-muted">Không có hoạt động nào được đề xuất.</p>
            ) : (
              <ul className="sd-rm-modules sd-plan">
                {plan.activities.map(item => {
                  const type = PLAN_TYPES[item.type] ?? { label: item.type, className: 'vocabulary', icon: <BookOpen size={14} /> }
                  const status = PLAN_STATUS[item.status] ?? PLAN_STATUS.TODO
                  return (
                    <li key={item.recommendationId} className={`sd-rm-module sd-rm--${status.chip}`}>
                      <span className={`sd-rm-type sd-rm-type--${type.className}`} title={type.label}>{type.icon}</span>
                      <div className="sd-rm-module-main">
                        <div className="sd-rm-module-title"><strong title={item.title}>{item.title}</strong></div>
                        <span className="sd-rm-module-meta">
                          {[type.label, PLAN_REASONS[item.reasonCode], item.estimatedMinutes ? `~${item.estimatedMinutes} phút` : null].filter(Boolean).join(' · ')}
                        </span>
                      </div>
                      <div className="sd-rm-module-progress">
                        <div className="sm-progress">
                          <div className="sm-progress-track"><i style={{ width: `${Math.min(100, Math.round(item.progressPercent))}%` }} /></div>
                          <span>{item.completedUnits}/{item.totalUnits}</span>
                        </div>
                      </div>
                      <span className={`sd-rm-status sd-rm-status--${status.chip}`}>{status.label}</span>
                    </li>
                  )
                })}
              </ul>
            )}

            <div className="sd-subhead">
              <h3>Hoạt động đã làm</h3>
              <span className="sd-count">{studyCount} hoạt động học</span>
              {submittedCount > 0 && <span className="sd-count">{submittedCount} bài nộp</span>}
              <span className="sd-subhead-meta">{formatNumber(Math.floor((data?.totalSeconds ?? 0) / 60))} phút học</span>
            </div>
            {items.length === 0 ? (
              <p className="sm-muted">{isToday ? 'Học viên chưa có hoạt động nào hôm nay.' : 'Không có hoạt động nào trong ngày này.'}</p>
            ) : (
              <>
              <ol className="sd-activity-row" ref={activityList}>
                {visibleItems.map((item, index) => {
                  const type = ACTIVITY_TYPES[item.type] ?? { label: item.type, icon: <BookOpen size={14} /> }
                  const spent = duration(item.durationSeconds)
                  return (
                    <li key={`${item.occurredAt}-${index}`} className="sd-activity">
                      <div className="sd-activity-top">
                        <span className="sd-activity-icon" aria-hidden="true">{type.icon}</span>
                        <span className="sd-activity-time">{time(item.occurredAt)}</span>
                        {item.score != null && <span className="sd-activity-score">{item.score}<small>/100</small></span>}
                      </div>
                      <strong className="sd-activity-label">{type.label}</strong>
                      <span className="sd-activity-detail" title={item.title ?? undefined}>
                        {[item.title, spent].filter(Boolean).join(' · ') || '—'}
                      </span>
                    </li>
                  )
                })}
              </ol>
              {canCollapse && (
                <button type="button" className="cm-link-button sd-show-more" aria-expanded={showAllActivities}
                  onClick={() => setShowAllActivities(current => !current)}>
                  {showAllActivities
                    ? <>Thu gọn <ChevronUp size={14} /></>
                    : <>Xem thêm {items.length - collapsedCount} hoạt động <ChevronDown size={14} /></>}
                </button>
              )}
              </>
            )}

            <div className="sd-subhead">
              <h3>Mốc đạt được</h3>
              <span className="sd-count">{milestones.length} mốc</span>
            </div>
            {milestones.length === 0 ? (
              <p className="sm-muted">{isToday ? 'Hôm nay học viên chưa đạt mốc mới nào.' : 'Không đạt mốc mới nào trong ngày này.'}</p>
            ) : (
              <ul className="sd-milestones">
                {milestones.map(milestone => {
                  const view = describeMilestone(milestone)
                  return (
                    <li key={`${milestone.type}-${milestone.key}`} className="sd-milestone">
                      <span className="sd-milestone-icon" aria-hidden="true">{view.icon}</span>
                      <strong>{view.label}</strong>
                      <span className="sd-activity-time">{time(milestone.achievedAt)}</span>
                    </li>
                  )
                })}
              </ul>
            )}
          </>
        )}
    </section>
  )
}
