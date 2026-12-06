import { useState, type CSSProperties } from 'react'
import { ArrowDownRight, ArrowRight, ArrowUpRight, BookOpen, CalendarClock, CalendarDays, Check, ChevronDown, Map as MapIcon, Mic, Target, Volume2 } from 'lucide-react'
import type { ProgressRange, RoadmapCheckpointInfo, RoadmapDayStatus, RoadmapModuleProgress, RoadmapWeek, StudentProgressDay, TeacherStudentProgress } from '../../types'
import { formatDate, formatNumber } from '../../utils/format'

/** Cards of the student detail page built from GET /teacher/students/{id}/progress. */

const SKILL_LABELS: Record<string, string> = {
  VOCABULARY: 'Từ vựng',
  SPEAKING: 'Nói',
  PRONUNCIATION: 'Phát âm',
  READING: 'Đọc',
  LISTENING: 'Nghe',
  GRAMMAR: 'Ngữ pháp',
}
export const RANGES: { value: ProgressRange; label: string }[] = [
  { value: '7d', label: '7 ngày' },
  { value: '30d', label: '30 ngày' },
  { value: '90d', label: '90 ngày' },
]

export const skillLabel = (skill: string) => SKILL_LABELS[skill] ?? skill
const score = (value?: number | null) => value == null ? '—' : Number(value).toFixed(1)

function TrendIcon({ trend }: { trend?: string | null }) {
  if (trend === 'UP') return <ArrowUpRight size={14} className="sm-trend sm-trend--up" aria-label="Tăng" />
  if (trend === 'DOWN') return <ArrowDownRight size={14} className="sm-trend sm-trend--down" aria-label="Giảm" />
  return <ArrowRight size={14} className="sm-trend" aria-label="Ổn định" />
}

/** Study minutes per day; one series, so no legend — the card title names it. */
function StudyMinutesChart({ days }: { days: StudentProgressDay[] }) {
  const [hovered, setHovered] = useState<number | null>(null)
  const max = Math.max(1, ...days.map(day => day.totalMinutes))
  const total = days.reduce((sum, day) => sum + day.totalMinutes, 0)
  const studied = days.filter(day => day.studied).length
  const active = hovered == null ? null : days[hovered]

  return (
    <div className="sm-chart">
      <div className="sm-chart-summary">
        <span><strong>{formatNumber(total)}</strong> phút</span>
        <span><strong>{studied}</strong>/{days.length} ngày có học</span>
      </div>
      <div className="sm-chart-plot sd-chart-plot" role="img"
        aria-label={`Phút học mỗi ngày: tổng ${total} phút trong ${days.length} ngày, ${studied} ngày có học`}
        onMouseLeave={() => setHovered(null)}>
        {days.map((day, index) => (
          <button key={day.date} type="button" className="sm-chart-hit" tabIndex={-1}
            onMouseEnter={() => setHovered(index)} onFocus={() => setHovered(index)} aria-hidden="true">
            <i className={`sm-chart-bar${day.totalMinutes === 0 ? ' sm-chart-bar--empty' : ''}${hovered === index ? ' sm-chart-bar--active' : ''}`}
              style={{ height: day.totalMinutes === 0 ? undefined : `${Math.max(4, (day.totalMinutes / max) * 100)}%` }} />
          </button>
        ))}
        {active && (
          <div className="sm-chart-tooltip" style={{ left: `${((hovered! + 0.5) / days.length) * 100}%` }}>
            <strong>{formatDate(active.date)}</strong>
            <span>{active.totalMinutes} phút · {active.activityCount} hoạt động</span>
          </div>
        )}
      </div>
      <div className="sm-chart-axis">
        <span>{formatDate(days[0]?.date)}</span>
        <span>{formatDate(days[days.length - 1]?.date)}</span>
      </div>
    </div>
  )
}

export function StudyTimeCard({ data, range, onRangeChange }: { data: TeacherStudentProgress; range: ProgressRange; onRangeChange: (range: ProgressRange) => void }) {
  return (
    <section className="cc-form-card sd-card">
      <div className="sd-card-head">
        <h2 className="cm-section-title"><CalendarClock size={17} /> Thời gian học mỗi ngày</h2>
        <div className="sm-range" role="group" aria-label="Khoảng thời gian">
          {RANGES.map(option => (
            <button key={option.value} type="button" aria-pressed={range === option.value}
              className={`sm-range-btn${range === option.value ? ' sm-range-btn--active' : ''}`}
              onClick={() => onRangeChange(option.value)}>{option.label}</button>
          ))}
        </div>
      </div>
      <StudyMinutesChart days={data.history.days} />
    </section>
  )
}

/**
 * The student's level: CEFR and overall score (from the placement test, then updated by practice), the target of the
 * roadmap, and one row per skill with its recent change; the skills to focus on are marked.
 */
export function LevelCard({ data }: { data: TeacherStudentProgress }) {
  const { profile, summary, roadmap } = data
  const changes = new Map((summary?.changes?.skills ?? []).map(change => [change.skill, change]))
  const focus = new Set(summary?.focusSkills ?? [])
  return (
    <section className="cc-form-card sd-card sd-level">
      <div className="sd-card-head">
        <h2 className="cm-section-title"><Target size={17} /> Trình độ & kỹ năng hiện tại</h2>
      </div>
      {profile ? (
        <div className="sd-level-row">
          <div className="sd-level-summary">
            <div className="sd-level-ring" style={{ '--p': Math.min(100, Number(profile.overallMastery ?? 0)) } as CSSProperties}
              title="Điểm tổng của các kỹ năng">
              <strong>{score(profile.overallMastery)}</strong>
              <span>/100</span>
            </div>
            <dl className="sd-level-cefr">
              <div><dt>Hiện tại</dt><dd>{profile.cefr ?? '—'}</dd></div>
              {roadmap?.targetCefrLevel && <div><dt>Mục tiêu</dt><dd className="sd-level-cefr--target">{roadmap.targetCefrLevel}</dd></div>}
            </dl>
          </div>
          <ul className="sd-level-skills">
            {profile.skills.map(skill => {
              const change = changes.get(skill.skill)
              const isFocus = focus.has(skill.skill)
              return (
                <li key={skill.skill} className={isFocus ? 'sd-level-skill--focus' : undefined}
                  title={`${skillLabel(skill.skill)}: ${skill.source === 'PLACEMENT' ? 'theo kiểm tra đầu vào' : 'theo luyện tập'}${skill.cefrLevel ? ` · ${skill.cefrLevel}` : ''}${isFocus ? ' · cần tập trung' : ''}`}>
                  <span className="sd-level-skill-name">{skillLabel(skill.skill)}</span>
                  <div className="sm-progress-track"><i style={{ width: `${Math.min(100, Number(skill.mastery ?? 0))}%` }} /></div>
                  <strong>{score(skill.mastery)}</strong>
                  <span className="sd-level-skill-change">
                    {change ? (
                      <span className={change.delta >= 0 ? 'sm-delta--up' : 'sm-delta--down'}>{change.delta >= 0 ? '+' : ''}{Number(change.delta).toFixed(1)}</span>
                    ) : skill.source === 'PRACTICE' ? <TrendIcon trend={skill.trend} /> : null}
                  </span>
                </li>
              )
            })}
          </ul>
        </div>
      ) : <p className="sm-muted">Chưa có dữ liệu trình độ (học viên chưa làm bài kiểm tra đầu vào).</p>}
    </section>
  )
}

const MODULE_TYPES: Record<string, { label: string; unit: string; icon: JSX.Element }> = {
  VOCABULARY: { label: 'Từ vựng', unit: 'từ', icon: <BookOpen size={14} /> },
  SPEAKING: { label: 'Luyện nói', unit: 'kịch bản', icon: <Mic size={14} /> },
  IPA_PRONUNCIATION: { label: 'Phát âm', unit: 'âm', icon: <Volume2 size={14} /> },
}
const STATUS_LABELS: Record<string, string> = {
  COMPLETED: 'Hoàn thành',
  IN_PROGRESS: 'Đang học',
  AVAILABLE: 'Chưa bắt đầu',
  LOCKED: 'Chưa mở khóa',
}

const DAY_MS = 24 * 60 * 60 * 1000

/** Local calendar date as yyyy-MM-dd, for formatDate (never toISOString, which shifts to UTC). */
const isoDay = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
const addDays = (date: Date, days: number) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)
const dayMonth = (date: Date) => `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}`

/** Planned dates of week n: 7 days from the roadmap start, e.g. "05/10 – 11/10/2026". */
function weekRange(start: Date, weekNumber: number) {
  const from = addDays(start, (weekNumber - 1) * 7)
  const to = addDays(from, 6)
  return `${dayMonth(from)} – ${dayMonth(to)}/${to.getFullYear()}`
}

/**
 * The roadmap's planned calendar: week 1 starts the day it was generated, one week per milestone. The pace compares
 * the week the student is on with the week the calendar is in.
 */
function roadmapPlan(startedAt: string | null | undefined, totalWeeks: number, currentWeek: number | null | undefined,
                     completed: boolean) {
  if (!startedAt) return { start: null, end: null, pace: { label: '', tone: '' } }
  const [y, m, d] = startedAt.slice(0, 10).split('-').map(Number)
  const start = new Date(y, m - 1, d)
  const end = addDays(start, totalWeeks * 7 - 1)
  if (completed || currentWeek == null) return { start, end, pace: { label: '', tone: '' } }
  const today = new Date()
  const calendarWeek = Math.floor((new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime() - start.getTime()) / DAY_MS / 7) + 1
  const behind = Math.min(calendarWeek, totalWeeks) - currentWeek
  const pace = behind > 0 ? { label: `chậm ${behind} chặng so với dự kiến`, tone: 'late' }
    : behind < 0 ? { label: `vượt ${-behind} chặng so với dự kiến`, tone: 'ahead' }
    : { label: 'đúng tiến độ', tone: 'ok' }
  return { start, end, pace }
}

/** Stage titles are now just the topic; this still strips the "Tuần N:" prefix of roadmaps not yet migrated. */
const weekTitle = (title?: string) => (title ?? '').replace(/^\s*tuần\s*\d+\s*[:·\-–]\s*/i, '').trim()
const percent = (value?: number | null) => Math.max(0, Math.min(100, Math.round(Number(value ?? 0))))

function StatusChip({ status }: { status?: string }) {
  const key = status ?? 'AVAILABLE'
  return <span className={`sd-rm-status sd-rm-status--${key.toLowerCase()}`}>{STATUS_LABELS[key] ?? key}</span>
}

function ModuleRow({ module }: { module: RoadmapModuleProgress }) {
  const type = MODULE_TYPES[module.type] ?? { label: module.type, unit: '', icon: <BookOpen size={14} /> }
  const total = module.totalCount ?? 0
  const done = module.doneCount ?? 0
  const value = module.progressPercent ?? (total > 0 ? (done / total) * 100 : 0)
  return (
    <li className={`sd-rm-module sd-rm--${(module.status ?? 'AVAILABLE').toLowerCase()}`}>
      <span className={`sd-rm-type sd-rm-type--${module.type.toLowerCase()}`} title={type.label}>{type.icon}</span>
      <div className="sd-rm-module-main">
        <div className="sd-rm-module-title">
          <strong title={module.title}>{module.title}</strong>
        </div>
        <span className="sd-rm-module-meta">
          {type.label}{module.cefrLevel ? ` · ${module.cefrLevel}` : ''}
          {module.status === 'COMPLETED' && module.completedAt ? ` · xong ${formatDate(module.completedAt)}` : ''}
        </span>
      </div>
      <div className="sd-rm-module-progress">
        <div className="sm-progress">
          <div className="sm-progress-track"><i style={{ width: `${percent(value)}%` }} /></div>
          <span>{total > 0 ? `${done}/${total} ${type.unit}` : `${percent(value)}%`}</span>
        </div>
      </div>
      <StatusChip status={module.status} />
    </li>
  )
}

function CheckpointBadge({ checkpoint }: { checkpoint?: RoadmapCheckpointInfo | null }) {
  if (!checkpoint || checkpoint.state === 'LOCKED') return null
  const best = checkpoint.bestScorePercent
  const text = checkpoint.state === 'PASSED' ? `Kiểm tra: đạt${best != null ? ` ${best}%` : ''}`
    : checkpoint.attempts > 0 ? `Kiểm tra: chưa đạt${best != null ? ` (cao nhất ${best}%)` : ''}`
    : 'Chờ kiểm tra cuối chặng'
  const title = `${checkpoint.questionCount} câu, đạt từ ${checkpoint.passPercent}%; đã làm ${checkpoint.attempts} lần`
  return <span className={`sd-rm-checkpoint sd-rm-checkpoint--${checkpoint.state.toLowerCase()}`} title={title}>{text}</span>
}

function StageDays({ week, stalledDay }: { week: RoadmapWeek; stalledDay: number | null }) {
  if (!week.days || week.days.length === 0) return null
  return (
    <ol className="sd-rm-days" aria-label={`Các ngày học của chặng ${week.weekNumber}`}>
      {week.days.map(day => {
        const state = day.isCompleted ? 'done' : day.dayNumber === week.currentDay ? 'current' : 'todo'
        const stalled = day.dayNumber === stalledDay
        return (
          <li key={day.dayNumber} className={`sd-rm-day sd-rm-day--${state}${stalled ? ' sd-rm-day--stalled' : ''}`}
            title={stalled ? 'Đã luyện nhiều ngày mà chưa xong phần được giao' : undefined}>
            <span>Ngày {day.dayNumber}</span>
            <strong>{day.isCompleted ? <Check size={12} strokeWidth={3} aria-label="Đã xong" /> : `${day.doneCount}/${day.totalCount}`}</strong>
          </li>
        )
      })}
    </ol>
  )
}

function dayLabel(roadmap: RoadmapView, status: RoadmapDayStatus | null | undefined) {
  if (roadmap.completed) return { text: '—', title: undefined, tone: '' }
  if (roadmap.pendingCheckpointWeek != null) {
    return { text: `Chờ kiểm tra cuối chặng ${roadmap.pendingCheckpointWeek}`, title: undefined, tone: '' }
  }
  if (!status) return { text: roadmap.currentDay != null ? `Ngày ${roadmap.currentDay}/7` : '—', title: undefined, tone: '' }
  const since = status.since ? ` · từ ${formatDate(status.since)}` : ''
  const title = status.since
    ? `Được giao từ ${formatDate(status.since)} (${status.calendarDays} ngày lịch); luyện mà chưa xong phần được giao ở ${status.workedDays} ngày trước`
    : 'Kế hoạch học hằng ngày chưa giao ngày này lần nào'
  return {
    text: `Ngày ${status.day}/7${since}${status.isStalled ? ` · kẹt ${status.workedDays} ngày` : ''}`,
    title,
    tone: status.isStalled ? 'late' : '',
  }
}

export type RoadmapView = NonNullable<TeacherStudentProgress['roadmap']>

/** The current roadmap of the student. */
export function RoadmapCard({ data }: { data: TeacherStudentProgress }) {
  const { roadmap } = data
  return (
    <section className="cc-form-card sd-card">
      <div className="sd-card-head">
        <h2 className="cm-section-title"><MapIcon size={17} /> Lộ trình hiện tại
          {roadmap && <span className="sd-count">{roadmap.completedModules}/{roadmap.totalModules} hoàn thành</span>}</h2>
      </div>
      {roadmap ? <RoadmapBody roadmap={roadmap} startedAt={data.roadmapStartedAt} roadmapDay={data.roadmapDay} /> : <p className="sm-muted">Học viên chưa có lộ trình.</p>}
    </section>
  )
}

/**
 * Progress, summary and the weeks of one roadmap. A replaced roadmap (`endedAt`) shows when it ran and how far the
 * student got, without the pace and the suggestions of the live one.
 */
export function RoadmapBody({ roadmap, startedAt, endedAt, roadmapDay }: {
  roadmap: RoadmapView
  startedAt?: string | null
  endedAt?: string | null
  roadmapDay?: RoadmapDayStatus | null
}) {
  // Only the week the student is on starts open (none on a finished or replaced roadmap); the teacher opens the rest.
  const archived = endedAt !== undefined
  const currentWeek = archived ? null : roadmap.currentWeek ?? null
  const [toggled, setToggled] = useState<Record<number, boolean>>({})
  const isOpen = (weekNumber: number) => toggled[weekNumber] ?? weekNumber === currentWeek
  const toggle = (weekNumber: number) => setToggled(current => ({ ...current, [weekNumber]: !isOpen(weekNumber) }))
  const plan = roadmapPlan(startedAt, roadmap.totalWeeks, archived ? null : roadmap.currentWeek, roadmap.completed)
  const modules = roadmap.milestones?.flatMap(week => week.modules ?? []) ?? []
  const currentModule = modules.find(module => module.moduleKey === roadmap.currentModuleKey)
  const day = dayLabel(roadmap, roadmapDay)
  return (
    <>
      <div className="sm-progress sm-progress--lg">
        <div className="sm-progress-track"><i style={{ width: `${percent(roadmap.percentCompleted)}%` }} /></div>
        <span>{Math.round(roadmap.percentCompleted)}%</span>
      </div>
      {archived ? (
        <dl className="sd-rm-summary">
          <div><dt><CalendarDays size={13} /> Bắt đầu</dt><dd>{startedAt ? formatDate(startedAt) : '—'}</dd></div>
          <div><dt><CalendarDays size={13} /> Kết thúc</dt><dd>{endedAt ? formatDate(endedAt) : '—'}</dd></div>
          <div><dt>Trình độ</dt><dd>{roadmap.cefrLevel ?? '—'}{roadmap.targetCefrLevel ? ` → ${roadmap.targetCefrLevel}` : ''}</dd></div>
          <div><dt>Hoàn thành</dt><dd>{roadmap.completedModules}/{roadmap.totalModules} module · {roadmap.completedWeeks}/{roadmap.totalWeeks} chặng</dd></div>
        </dl>
      ) : (
        <dl className="sd-rm-summary">
          <div><dt><CalendarDays size={13} /> Bắt đầu</dt><dd>{plan.start ? formatDate(isoDay(plan.start)) : '—'}</dd></div>
          <div><dt><CalendarDays size={13} /> Kết thúc dự kiến</dt><dd>{plan.end ? formatDate(isoDay(plan.end)) : '—'}</dd></div>
          <div><dt>Tiến độ</dt><dd className={plan.pace.tone ? `sd-rm-pace--${plan.pace.tone}` : undefined}>
            {roadmap.completed ? 'Đã hoàn thành' : `Chặng ${roadmap.currentWeek ?? '—'}/${roadmap.totalWeeks}`}{plan.pace.label ? ` · ${plan.pace.label}` : ''}
          </dd></div>
          <div><dt>Đang học</dt><dd title={currentModule?.title}>{roadmap.completed ? '—' : currentModule?.title ?? '—'}</dd></div>
          <div><dt>Ngày học</dt><dd className={day.tone ? `sd-rm-pace--${day.tone}` : undefined} title={day.title}>{day.text}</dd></div>
        </dl>
      )}
      {roadmap.milestones && roadmap.milestones.length > 0 && (
        <ol className="sd-rm-weeks">
          {roadmap.milestones.map(week => {
            const weekModules = week.modules ?? []
            const doneModules = weekModules.filter(module => module.status === 'COMPLETED').length
            const status = week.status ?? (weekModules.length > 0 && doneModules === weekModules.length ? 'COMPLETED' : undefined)
            const title = weekTitle(week.title)
            const open = isOpen(week.weekNumber)
            const listId = `sd-rm-week-${roadmap.roadmapVersion ?? 0}-${week.weekNumber}`
            return (
              <li key={week.weekNumber} className={`sd-rm-week sd-rm--${(status ?? 'AVAILABLE').toLowerCase()}${open ? ' sd-rm-week--open' : ''}`}>
                <button type="button" className="sd-rm-week-head" aria-expanded={open} aria-controls={listId}
                  title={open ? 'Thu gọn' : 'Xem các module'} onClick={() => toggle(week.weekNumber)}>
                  <span className="sd-week-dot" aria-hidden="true">
                    {status === 'COMPLETED' ? <Check size={11} strokeWidth={3} /> : week.weekNumber}
                  </span>
                  <div className="sd-rm-week-title">
                    <div className="sd-rm-week-line">
                      <strong title={title}>Chặng {week.weekNumber}{title ? `: ${title}` : ''}</strong>
                      {plan.start && (
                        <span className="sd-rm-week-dates" title="Lịch dự kiến, mỗi chặng 7 ngày"><CalendarDays size={12} /> Dự kiến {weekRange(plan.start, week.weekNumber)}</span>
                      )}
                      <CheckpointBadge checkpoint={week.checkpoint} />
                    </div>
                    {week.description && <span>{week.description}</span>}
                  </div>
                  <span className="sd-rm-week-count">{doneModules}/{weekModules.length}</span>
                  <StatusChip status={status} />
                  <span className="sd-rm-chevron" aria-hidden="true"><ChevronDown size={18} /></span>
                </button>
                {weekModules.length > 0 && (
                  <div id={listId} className="sd-rm-collapse" aria-hidden={!open}>
                    <div className="sd-rm-week-body">
                      <StageDays week={week}
                        stalledDay={!archived && roadmapDay?.isStalled && roadmapDay.week === week.weekNumber ? roadmapDay.day : null} />
                      <ul className="sd-rm-modules">
                        {weekModules.map(module => (
                          <ModuleRow key={module.moduleKey} module={module} />
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </li>
            )
          })}
        </ol>
      )}
    </>
  )
}
