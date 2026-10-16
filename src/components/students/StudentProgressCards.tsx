import { useState } from 'react'
import { ArrowDownRight, ArrowRight, ArrowUpRight, CalendarClock, Check, Flame, Map as MapIcon, Target, TrendingUp } from 'lucide-react'
import type { ProgressRange, StudentProgressDay, TeacherStudentProgress } from '../../types'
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

const skillLabel = (skill: string) => SKILL_LABELS[skill] ?? skill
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

export function TodayCard({ data }: { data: TeacherStudentProgress }) {
  const { summary } = data
  return (
    <section className="cc-form-card sd-card">
      <div className="sd-card-head">
        <h2 className="cm-section-title"><Flame size={17} /> Hôm nay</h2>
        {summary?.streak && (
          <span className={`sm-chip${summary.streak.studiedToday ? ' sm-chip--ok' : ''}`}>
            {summary.streak.studiedToday ? 'Đã học hôm nay' : 'Chưa học hôm nay'}
          </span>
        )}
      </div>
      {summary ? (
        <div className="sm-stat-grid">
          <div className="sm-stat"><span className="sm-stat-label">Chuỗi hiện tại</span><strong>{summary.streak?.current ?? 0} ngày</strong></div>
          <div className="sm-stat"><span className="sm-stat-label">Học hôm nay</span><strong>{summary.today?.totalMinutes ?? 0} phút</strong><small>{summary.today?.activityCount ?? 0} hoạt động</small></div>
        </div>
      ) : <p className="sm-muted">Học viên chưa làm bài kiểm tra đầu vào.</p>}
    </section>
  )
}

export function SkillsCard({ data }: { data: TeacherStudentProgress }) {
  const { profile, summary } = data
  const changes = summary?.changes?.skills ?? []
  return (
    <section className="cc-form-card sd-card">
      <div className="sd-card-head">
        <h2 className="cm-section-title"><Target size={17} /> Trình độ & kỹ năng</h2>
        {profile?.cefr && <span className="sm-chip">CEFR {profile.cefr}</span>}
      </div>
      {profile ? (
        <>
          <p className="sm-muted">Điểm tổng <strong>{score(profile.overallMastery)}</strong>/100</p>
          <ul className="sm-skill-list">
            {profile.skills.map(skill => (
              <li key={skill.skill}>
                <span className="sm-skill-name">{skillLabel(skill.skill)}
                  {skill.source === 'PLACEMENT' && <small className="sm-skill-source">Theo placement</small>}
                </span>
                <div className="sm-progress">
                  <div className="sm-progress-track"><i style={{ width: `${Math.min(100, Number(skill.mastery ?? 0))}%` }} /></div>
                  <span>{score(skill.mastery)}</span>
                </div>
                {skill.source === 'PRACTICE' ? <TrendIcon trend={skill.trend} /> : <span className="sm-trend" />}
              </li>
            ))}
          </ul>
          {summary && summary.focusSkills.length > 0 && (
            <p className="sm-muted">Cần tập trung: <strong>{summary.focusSkills.map(skillLabel).join(', ')}</strong></p>
          )}
          {changes.length > 0 && (
            <div className="sd-subsection">
              <h3 className="sd-subtitle"><TrendingUp size={15} /> Thay đổi so với {formatDate(summary?.changes?.comparedWith)}</h3>
              <ul className="sm-change-list">
                {changes.map(change => (
                  <li key={change.skill}>
                    <span>{skillLabel(change.skill)}</span>
                    <span className="sm-muted">{score(change.from)} → {score(change.to)}</span>
                    <strong className={change.delta >= 0 ? 'sm-delta--up' : 'sm-delta--down'}>
                      {change.delta >= 0 ? '+' : ''}{Number(change.delta).toFixed(1)}
                    </strong>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      ) : <p className="sm-muted">Chưa có dữ liệu trình độ (chưa làm bài kiểm tra đầu vào).</p>}
    </section>
  )
}

export function RoadmapCard({ data }: { data: TeacherStudentProgress }) {
  const { roadmap } = data
  const currentModule = roadmap?.milestones?.flatMap(week => week.modules ?? [])
    .find(module => module.moduleKey === roadmap.currentModuleKey)
  return (
    <section className="cc-form-card sd-card">
      <div className="sd-card-head">
        <h2 className="cm-section-title"><MapIcon size={17} /> Lộ trình học</h2>
        {roadmap && <strong className="sd-head-value">{roadmap.completedModules}/{roadmap.totalModules} module</strong>}
      </div>
      {roadmap ? (
        <>
          <div className="sm-progress sm-progress--lg">
            <div className="sm-progress-track"><i style={{ width: `${Math.min(100, roadmap.percentCompleted)}%` }} /></div>
            <span>{Math.round(roadmap.percentCompleted)}%</span>
          </div>
          <dl className="sm-info-list sm-info-list--compact">
            <div><dt>Trình độ</dt><dd>{roadmap.currentCefrLevel ?? '—'} → {roadmap.targetCefrLevel ?? '—'}</dd></div>
            <div><dt>Tuần</dt><dd>{roadmap.completed ? 'Đã hoàn thành' : `Tuần ${roadmap.currentWeek ?? '—'}/${roadmap.totalWeeks}`}</dd></div>
            {!roadmap.completed && <div><dt>Đang học</dt><dd title={currentModule?.title}>{currentModule?.title ?? '—'}</dd></div>}
          </dl>
          {roadmap.milestones && roadmap.milestones.length > 0 && (
            <ol className="sd-weeks">
              {roadmap.milestones.map(week => {
                const modules = week.modules ?? []
                const done = modules.filter(module => module.status === 'COMPLETED').length
                const finished = modules.length > 0 && done === modules.length
                const current = week.weekNumber === roadmap.currentWeek && !roadmap.completed
                return (
                  <li key={week.weekNumber} className={`sd-week${finished ? ' sd-week--done' : ''}${current ? ' sd-week--current' : ''}`}>
                    <span className="sd-week-dot" aria-hidden="true">{finished ? <Check size={11} strokeWidth={3} /> : week.weekNumber}</span>
                    <span className="sd-week-title">Tuần {week.weekNumber}{week.title ? ` · ${week.title}` : ''}</span>
                    <span className="sd-week-count">{done}/{modules.length}</span>
                  </li>
                )
              })}
            </ol>
          )}
        </>
      ) : <p className="sm-muted">Học viên chưa có lộ trình.</p>}
    </section>
  )
}
