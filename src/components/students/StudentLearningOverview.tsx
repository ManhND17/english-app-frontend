import { useEffect, useState } from 'react'
import { ArrowDownRight, ArrowRight, ArrowUpRight, Flame, Map as MapIcon, Target, TrendingUp } from 'lucide-react'
import { courseService } from '../../services/courseService'
import type { ProgressRange, StudentProgressDay, TeacherStudentProgress } from '../../types'
import { formatDate, formatNumber } from '../../utils/format'

const SKILL_LABELS: Record<string, string> = {
  VOCABULARY: 'Từ vựng',
  SPEAKING: 'Nói',
  PRONUNCIATION: 'Phát âm',
  READING: 'Đọc',
  LISTENING: 'Nghe',
  GRAMMAR: 'Ngữ pháp',
}
const RANGES: { value: ProgressRange; label: string }[] = [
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

/** Study minutes per day; one series, so no legend — the section title names it. */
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
      <div className="sm-chart-plot" role="img"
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

export default function StudentLearningOverview({ studentId }: { studentId: number }) {
  const [range, setRange] = useState<ProgressRange>('30d')
  const [data, setData] = useState<TeacherStudentProgress | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    courseService.getStudentProgress(studentId, range)
      .then(result => { if (!cancelled) setData(result) })
      .catch(err => { if (!cancelled) setError(err instanceof Error ? err.message : 'Không tải được số liệu học tập.') })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [studentId, range])

  if (loading && !data) return <section className="sm-drawer-section"><p className="sm-muted">Đang tải số liệu học tập…</p></section>
  if (error && !data) return <section className="sm-drawer-section"><p className="sm-muted">{error}</p></section>
  if (!data) return null

  const { profile, summary, roadmap, history } = data
  const roadmapModule = roadmap?.milestones?.flatMap(week => week.modules ?? [])
    .find(module => module.moduleKey === roadmap.currentModuleKey)
  const changes = summary?.changes?.skills ?? []

  return (
    <>
      <section className="sm-drawer-section">
        <div className="sm-drawer-section-head">
          <h3><Flame size={16} /> Hôm nay</h3>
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

      <section className="sm-drawer-section">
        <div className="sm-drawer-section-head">
          <h3><Target size={16} /> Trình độ & kỹ năng</h3>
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
          </>
        ) : <p className="sm-muted">Chưa có dữ liệu trình độ (chưa làm bài kiểm tra đầu vào).</p>}
      </section>

      {changes.length > 0 && (
        <section className="sm-drawer-section">
          <h3><TrendingUp size={16} /> Thay đổi so với {formatDate(summary?.changes?.comparedWith)}</h3>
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
        </section>
      )}

      <section className="sm-drawer-section">
        <div className="sm-drawer-section-head">
          <h3><MapIcon size={16} /> Lộ trình</h3>
          {roadmap && <strong>{roadmap.completedModules}/{roadmap.totalModules} module</strong>}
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
              {!roadmap.completed && <div><dt>Đang học</dt><dd>{roadmapModule?.title ?? '—'}</dd></div>}
            </dl>
          </>
        ) : <p className="sm-muted">Học viên chưa có lộ trình.</p>}
      </section>

      <section className="sm-drawer-section">
        <div className="sm-drawer-section-head">
          <h3>Thời gian học mỗi ngày</h3>
          <div className="sm-range" role="group" aria-label="Khoảng thời gian">
            {RANGES.map(option => (
              <button key={option.value} type="button" aria-pressed={range === option.value}
                className={`sm-range-btn${range === option.value ? ' sm-range-btn--active' : ''}`}
                onClick={() => setRange(option.value)}>{option.label}</button>
            ))}
          </div>
        </div>
        <StudyMinutesChart days={history.days} />
      </section>
    </>
  )
}
