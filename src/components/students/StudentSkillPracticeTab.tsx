import { useCallback, useEffect, useState } from 'react'
import { BookOpenText, CalendarClock, Headphones, History, ListFilter, SpellCheck, X } from 'lucide-react'
import Pagination from '../common/Pagination'
import ScrollArea from '../common/ScrollArea'
import SkillExerciseResultView from '../skill-exercises/SkillExerciseResultView'
import { studentLearningService } from '../../services/studentLearningService'
import type { PracticeSkill, SkillExerciseAttemptSummary, SkillExerciseResult, StudentSkillPractice } from '../../skillExerciseTypes'
import type { PageResponse } from '../../types'
import { formatDate, formatDateTime } from '../../utils/format'
import { usePagination } from '../../hooks/usePagination'

const SKILLS: Record<PracticeSkill, { label: string; icon: JSX.Element }> = {
  READING: { label: 'Đọc', icon: <BookOpenText size={14} /> },
  LISTENING: { label: 'Nghe', icon: <Headphones size={14} /> },
  GRAMMAR: { label: 'Ngữ pháp', icon: <SpellCheck size={14} /> },
}
/** Score band: below 60 needs work, 60–79 fair, 80+ good. */
const band = (score?: number | null) => score == null ? 'none' : score < 60 ? 'low' : score < 80 ? 'mid' : 'high'
const minutes = (seconds?: number | null) => seconds == null ? '—' : seconds < 60 ? `${seconds} giây` : `${Math.round(seconds / 60)} phút`

/** One submitted attempt, question by question, for the teacher. */
function AttemptModal({ studentId, attempt, onClose }: { studentId: number; attempt: SkillExerciseAttemptSummary; onClose: () => void }) {
  const [result, setResult] = useState<SkillExerciseResult | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    studentLearningService.skillAttempt(studentId, attempt.attemptId)
      .then(value => { if (!cancelled) setResult(value) })
      .catch(err => { if (!cancelled) setError(err instanceof Error ? err.message : 'Không tải được kết quả lượt làm.') })
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKeyDown)
    return () => { cancelled = true; window.removeEventListener('keydown', onKeyDown) }
  }, [studentId, attempt.attemptId, onClose])

  return (
    <div className="cc-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}>
      <section className="cc-modal sd-report-modal" role="dialog" aria-modal="true" aria-labelledby="sd-attempt-title">
        <header className="cf-modal-header">
          <h2 id="sd-attempt-title">{attempt.title}</h2>
          <button type="button" className="cc-modal-close" aria-label="Đóng" onClick={onClose}><X size={18} /></button>
        </header>
        <div className="sd-report-body scroll-area scroll-area--vertical">
          <p className="sm-muted">
            {SKILLS[attempt.skill].label} · {attempt.cefrLevel} · lần {attempt.attemptNo} · {formatDateTime(attempt.submittedAt)} · {minutes(attempt.durationSeconds)}
            {' · '}<strong className={`sd-score sd-score--${band(attempt.score)}`}>{attempt.score}/100</strong> ({attempt.correctCount}/{attempt.totalCount} câu đúng)
          </p>
          {error ? <p className="sm-muted">{error}</p> : !result ? <p className="sm-muted">Đang tải kết quả…</p> : <SkillExerciseResultView result={result} />}
        </div>
      </section>
    </div>
  )
}

/**
 * The student's reading, listening and grammar practice: one fixed summary card per skill, then every submitted
 * attempt, newest first, filtered by the skill select; a row opens the attempt question by question.
 */
export default function StudentSkillPracticeTab({ studentId }: { studentId: number }) {
  const [overview, setOverview] = useState<StudentSkillPractice | null>(null)
  const [overviewError, setOverviewError] = useState('')
  const [skill, setSkill] = useState<PracticeSkill | ''>('')
  const { page, size, setPage, setSize } = usePagination({ defaultSize: 20 })
  const [attempts, setAttempts] = useState<PageResponse<SkillExerciseAttemptSummary> | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [opened, setOpened] = useState<SkillExerciseAttemptSummary | null>(null)

  useEffect(() => {
    let cancelled = false
    studentLearningService.skillPractice(studentId)
      .then(result => { if (!cancelled) setOverview(result) })
      .catch(err => { if (!cancelled) setOverviewError(err instanceof Error ? err.message : 'Không tải được số liệu luyện kỹ năng.') })
    return () => { cancelled = true }
  }, [studentId])

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setAttempts(await studentLearningService.skillAttempts(studentId, { skill: skill || undefined, page, size }))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không tải được lịch sử làm bài.')
    } finally {
      setLoading(false)
    }
  }, [studentId, skill, page, size])

  useEffect(() => { void load() }, [load])
  const close = useCallback(() => setOpened(null), [])

  return (
    <div className="sd-tab-body">
      {overviewError && <p className="sm-muted">{overviewError}</p>}
      {overview && (
        <section className="sd-stats sd-stats--three" aria-label="Bài luyện kỹ năng">
          {overview.skills.map(item => (
            <div key={item.skill} className="sd-stat">
              <span className="sd-stat-label">{SKILLS[item.skill].label}</span>
              <strong className="sd-stat-value">{item.averageScore ?? '—'}<small>{item.averageScore == null ? 'chưa làm' : '/100 trung bình'}</small></strong>
              {item.attemptCount === 0 ? (
                <span className="sd-stat-sub">Chưa nộp bài nào</span>
              ) : (
                <span className="sd-practice-meta">
                  <span className="sd-practice-chip"><strong>{item.attemptCount}</strong> lượt</span>
                  <span className="sd-practice-chip"><strong>{item.exerciseCount}</strong> bài</span>
                  <span className="sd-practice-last" title="Ngày nộp bài gần nhất">
                    <CalendarClock size={13} aria-hidden="true" />
                    Nộp gần nhất: <strong>{item.lastSubmittedAt ? formatDate(item.lastSubmittedAt) : '—'}</strong>
                  </span>
                </span>
              )}
              <span className="sd-stat-bar" aria-hidden="true"><i style={{ width: `${Math.min(100, item.averageScore ?? 0)}%` }} /></span>
            </div>
          ))}
        </section>
      )}

      <section className="cc-form-card sd-card sd-card--flush">
        <div className="sd-card-head sd-card-head--padded">
          <h2 className="cm-section-title"><History size={17} /> Lịch sử làm bài
            {attempts && <span className="sd-count">{attempts.totalElements} lượt</span>}</h2>
          <div className="sd-filters">
            <ListFilter size={15} aria-hidden="true" />
            <select className="cm-select" value={skill} aria-label="Lọc theo kỹ năng"
              onChange={event => { setSkill(event.target.value as PracticeSkill | ''); setPage(0) }}>
              <option value="">Mọi kỹ năng</option>
              {(Object.keys(SKILLS) as PracticeSkill[]).map(key => <option key={key} value={key}>{SKILLS[key].label}</option>)}
            </select>
          </div>
        </div>
        <ScrollArea direction="horizontal" className="sm-table-wrap">
          <table className="sm-table sm-student-table">
            <thead>
              <tr>
                <th>Thời gian</th>
                <th>Bài luyện</th>
                <th>Kỹ năng</th>
                <th>Điểm</th>
                <th>Số câu đúng</th>
                <th>Thời gian làm</th>
              </tr>
            </thead>
            <tbody>
              {loading && !attempts ? (
                <tr><td colSpan={6}><span className="cm-muted">Đang tải…</span></td></tr>
              ) : error ? (
                <tr><td colSpan={6}><span className="cm-muted">{error}</span></td></tr>
              ) : !attempts || attempts.content.length === 0 ? (
                <tr><td colSpan={6}><div className="sm-empty"><History size={28} /><strong>Chưa có lượt làm bài nào</strong></div></td></tr>
              ) : attempts.content.map(item => (
                <tr key={item.attemptId} className="sm-row sd-row--clickable" tabIndex={0} title="Xem từng câu"
                  onClick={() => setOpened(item)} onKeyDown={event => { if (event.key === 'Enter') setOpened(item) }}>
                  <td className="sm-student-date">{formatDateTime(item.submittedAt)}</td>
                  <td>
                    <div className="sd-assignment-cell">
                      <strong>{item.title}</strong>
                      <span>{item.cefrLevel} · lần làm thứ {item.attemptNo}</span>
                    </div>
                  </td>
                  <td><span className="sd-skill-chip">{SKILLS[item.skill].icon} {SKILLS[item.skill].label}</span></td>
                  <td><strong className={`sd-score sd-score--${band(item.score)}`}>{item.score}</strong></td>
                  <td className="sm-student-date">{item.correctCount}/{item.totalCount}</td>
                  <td className="sm-student-date">{minutes(item.durationSeconds)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollArea>
        {attempts && attempts.totalElements > 0 && (
          <Pagination page={page} totalPages={attempts.totalPages} totalElements={attempts.totalElements} itemName="lượt"
            loading={loading} size={size} onPageChange={setPage} onSizeChange={setSize} />
        )}
      </section>
      {opened && <AttemptModal studentId={studentId} attempt={opened} onClose={close} />}
    </div>
  )
}
