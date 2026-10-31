import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, CheckCircle2, ClipboardCheck, XCircle } from 'lucide-react'
import { courseService } from '../../services/courseService'
import type { TestAnswerReview, TestDetail, TestHistoryItem } from '../../types'
import { formatDateTime } from '../../utils/format'
import { skillLabel } from './StudentProgressCards'

const PURPOSE_LABELS = { PLACEMENT: 'Kiểm tra đầu vào', FINAL: 'Kiểm tra cuối khóa' } as const
const STATUS_LABELS = { COMPLETED: 'Hoàn thành', IN_PROGRESS: 'Chưa hoàn thành', SKIPPED: 'Đã bỏ qua' } as const
const seconds = (ms?: number | null) => (ms == null ? '—' : `${Math.max(1, Math.round(ms / 1000))} giây`)
const text = (value: unknown) => (typeof value === 'string' ? value : value == null ? '' : String(value))

/**
 * "Bài kiểm tra" on the student page: placement and final tests, newest first; opening one shows each skill's
 * result and every question as the student saw it, with their answer and the right one.
 */
export default function StudentTestsTab({ studentId }: { studentId: number }) {
  const [items, setItems] = useState<TestHistoryItem[] | null>(null)
  const [error, setError] = useState('')
  const [openId, setOpenId] = useState<number | null>(null)

  useEffect(() => {
    let cancelled = false
    courseService.getStudentTests(studentId)
      .then(result => { if (!cancelled) setItems(result) })
      .catch(err => { if (!cancelled) setError(err instanceof Error ? err.message : 'Không tải được lịch sử bài kiểm tra.') })
    return () => { cancelled = true }
  }, [studentId])

  if (openId !== null) return <TestDetailView studentId={studentId} sessionId={openId} onBack={() => setOpenId(null)} />

  return (
    <section className="cc-form-card sd-card">
      <div className="sd-card-head">
        <h2 className="cm-section-title"><ClipboardCheck size={17} /> Lịch sử bài kiểm tra
          {items && <span className="sd-count">{items.length}</span>}</h2>
      </div>
      {error ? <p className="sm-muted">{error}</p>
        : !items ? <p className="sm-muted">Đang tải…</p>
        : items.length === 0 ? <p className="sm-muted">Học viên chưa làm bài kiểm tra nào.</p>
        : (
          <table className="sm-table sm-student-table sd-test-table">
            <thead>
              <tr><th>Bài</th><th>Thời gian</th><th>Kết quả</th><th>Đúng</th><th>Trạng thái</th></tr>
            </thead>
            <tbody>
              {items.map((item, index) => {
                const clickable = item.sessionId != null
                return (
                  <tr key={item.sessionId ?? `skip-${index}`} className={`sm-row${clickable ? ' sd-test-row' : ''}`}
                    onClick={clickable ? () => setOpenId(item.sessionId!) : undefined} title={clickable ? 'Xem chi tiết' : undefined}>
                    <td>
                      <div className="sd-assignment-cell">
                        <strong>{PURPOSE_LABELS[item.purpose]}</strong>
                        {item.roadmapVersion != null && <span>Lộ trình v{item.roadmapVersion}</span>}
                      </div>
                    </td>
                    <td className="sm-student-date">{item.finishedAt ? formatDateTime(item.finishedAt) : item.startedAt ? `Bắt đầu ${formatDateTime(item.startedAt)}` : '—'}</td>
                    <td>
                      {item.cefr ? (
                        <span className="sd-test-cefr">
                          {item.cefrBefore && <><span>{item.cefrBefore}</span><ArrowRight size={12} aria-hidden="true" /></>}
                          <b>{item.cefr}</b>
                        </span>
                      ) : '—'}
                    </td>
                    <td className="sm-student-date">{item.status === 'SKIPPED' ? '—' : `${item.correct}/${item.answered}${item.status === 'IN_PROGRESS' ? ` (làm ${item.answered}/${item.totalQuestions} câu)` : ''}`}</td>
                    <td><span className={`sd-test-status sd-test-status--${item.status.toLowerCase()}`}>{STATUS_LABELS[item.status]}</span></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
    </section>
  )
}

type Filter = 'ALL' | 'WRONG' | string

function TestDetailView({ studentId, sessionId, onBack }: { studentId: number; sessionId: number; onBack: () => void }) {
  const [detail, setDetail] = useState<TestDetail | null>(null)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState<Filter>('ALL')

  useEffect(() => {
    let cancelled = false
    courseService.getStudentTest(studentId, sessionId)
      .then(result => { if (!cancelled) setDetail(result) })
      .catch(err => { if (!cancelled) setError(err instanceof Error ? err.message : 'Không tải được bài kiểm tra.') })
    return () => { cancelled = true }
  }, [studentId, sessionId])

  const answers = useMemo(() => (detail?.answers ?? []).filter(answer =>
    filter === 'ALL' ? true : filter === 'WRONG' ? !answer.correct : answer.skill === filter), [detail, filter])

  return (
    <section className="cc-form-card sd-card">
      <div className="sd-card-head">
        <h2 className="cm-section-title">
          <button type="button" className="sd-test-back" onClick={onBack} aria-label="Quay lại danh sách"><ArrowLeft size={16} /></button>
          {detail ? PURPOSE_LABELS[detail.summary.purpose] : 'Bài kiểm tra'}
          {detail?.summary.finishedAt && <span className="sd-count">{formatDateTime(detail.summary.finishedAt)}</span>}
        </h2>
      </div>
      {error ? <p className="sm-muted">{error}</p> : !detail ? <p className="sm-muted">Đang tải…</p> : (
        <>
          <div className="sd-test-summary">
            <div className="sd-test-overall">
              <small>Trình độ</small>
              <strong>{detail.summary.cefrBefore ? `${detail.summary.cefrBefore} → ` : ''}{detail.summary.cefr ?? '—'}</strong>
              <small>{detail.summary.correct}/{detail.summary.answered} câu đúng</small>
            </div>
            <ul className="sd-test-skills">
              {detail.skills.map(skill => (
                <li key={skill.skill}>
                  <span>{skillLabel(skill.skill)}</span>
                  <b>{skill.cefr ?? '—'}</b>
                  <small>{skill.correct}/{skill.answered} đúng{skill.score != null ? ` · ${skill.score} điểm` : ''}</small>
                </li>
              ))}
            </ul>
          </div>

          <div className="sd-test-filters" role="group" aria-label="Lọc câu hỏi">
            {(['ALL', 'WRONG', ...detail.skills.map(skill => skill.skill)] as Filter[]).map(key => (
              <button key={key} type="button" className={filter === key ? 'is-active' : undefined} onClick={() => setFilter(key)}>
                {key === 'ALL' ? `Tất cả (${detail.answers.length})` : key === 'WRONG' ? `Câu sai (${detail.answers.filter(answer => !answer.correct).length})` : skillLabel(key)}
              </button>
            ))}
          </div>

          {answers.length === 0 ? <p className="sm-muted">Không có câu nào.</p> : (
            <ol className="sd-test-answers">
              {answers.map(answer => <AnswerCard key={answer.index} answer={answer} />)}
            </ol>
          )}
        </>
      )}
    </section>
  )
}

function AnswerCard({ answer }: { answer: TestAnswerReview }) {
  const content = answer.content ?? {}
  const options = Array.isArray(content.options) ? (content.options as unknown[]).map(text) : []
  const prompt = text(content.question) || text(content.instruction)
  const spoken = answer.questionType === 'PRONUNCIATION'
  return (
    <li className={`sd-test-answer${answer.correct ? ' sd-test-answer--right' : ' sd-test-answer--wrong'}`}>
      <div className="sd-test-answer-head">
        <span className="sd-test-index">Câu {answer.index}</span>
        <span className="sd-test-tag sd-test-tag--skill">{skillLabel(answer.skill)}</span>
        {answer.cefrLevel && <span className="sd-test-tag sd-test-tag--cefr">{answer.cefrLevel}</span>}
        <span className="sd-test-time">{seconds(answer.timeSpentMs)}</span>
        {answer.correct ? <CheckCircle2 size={17} className="sd-test-ok" aria-label="Đúng" /> : <XCircle size={17} className="sd-test-bad" aria-label="Sai" />}
      </div>
      {text(content.passage) && <p className="sd-test-passage">{text(content.passage)}</p>}
      {text(content.audioUrl) && <audio controls preload="none" src={text(content.audioUrl)}>Trình duyệt không hỗ trợ audio.</audio>}
      {prompt && <p className="sd-test-question">{prompt}</p>}
      {spoken && (
        <p className="sd-test-reference">{text(content.referenceText) || text(content.word)}{text(content.ipaTranscription) && <span className="sd-test-ipa"> {text(content.ipaTranscription)}</span>}</p>
      )}
      {options.length > 0 ? (
        <ul className="sd-test-options">
          {options.map(option => {
            const chosen = option === answer.answerGiven
            const right = option === answer.correctAnswer
            return (
              // Green: the right answer (also when the student picked it); red: a wrong pick. No labels needed.
              <li key={option} className={`${right ? 'is-right' : ''}${chosen && !right ? ' is-wrong' : ''}`}
                aria-label={`${option}${right ? ', đáp án đúng' : ''}${chosen ? ', học viên chọn' : ''}`}>
                <span>{option}</span>
                {right && <CheckCircle2 size={15} aria-hidden="true" />}
                {chosen && !right && <XCircle size={15} aria-hidden="true" />}
              </li>
            )
          })}
        </ul>
      ) : !spoken && (
        <dl className="sd-test-given">
          <div><dt>Học viên trả lời</dt><dd className={answer.correct ? 'is-right' : 'is-wrong'}>{answer.answerGiven || '—'}</dd></div>
          {!answer.correct && <div><dt>Đáp án đúng</dt><dd className="is-right">{answer.correctAnswer || '—'}</dd></div>}
        </dl>
      )}
      {spoken && answer.pronunciationScore != null && (
        <dl className="sd-test-given">
          <div><dt>Điểm phát âm</dt><dd>{answer.pronunciationScore}</dd></div>
          {answer.accuracyScore != null && <div><dt>Chính xác</dt><dd>{answer.accuracyScore}</dd></div>}
          {answer.fluencyScore != null && <div><dt>Lưu loát</dt><dd>{answer.fluencyScore}</dd></div>}
          {answer.completenessScore != null && <div><dt>Đầy đủ</dt><dd>{answer.completenessScore}</dd></div>}
        </dl>
      )}
      {answer.explanation && <p className="sd-test-explanation">{answer.explanation}</p>}
    </li>
  )
}
