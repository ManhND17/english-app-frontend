import { useCallback, useEffect, useState } from 'react'
import { Bot, MessagesSquare, Mic, Sparkles, User, X } from 'lucide-react'
import Pagination from '../common/Pagination'
import { studentLearningService } from '../../services/studentLearningService'
import type { PageResponse, SpeakingSessionReport, StudentSpeakingSession } from '../../types'
import { formatDateTime } from '../../utils/format'
import { usePagination } from '../../hooks/usePagination'

const STATUS_LABELS: Record<string, string> = {
  COMPLETED: 'Đã chấm',
  EVALUATING: 'AI đang chấm',
  ONGOING: 'Chưa xong',
  EVALUATION_FAILED: 'AI chấm lỗi',
  CANCELLED: 'Đã hủy',
}
const minutes = (seconds?: number | null) => seconds == null ? '—' : seconds < 60 ? `${seconds} giây` : `${Math.round(seconds / 60)} phút`
const scoreText = (value?: number | null) => value == null ? '—' : String(value)

function Scores({ task, fluency, intonation }: { task?: number | null; fluency?: number | null; intonation?: number | null }) {
  return (
    <dl className="sd-speak-scores">
      <div><dt>Nhiệm vụ</dt><dd>{scoreText(task)}</dd></div>
      <div><dt>Trôi chảy</dt><dd>{scoreText(fluency)}</dd></div>
      <div><dt>Ngữ điệu</dt><dd>{scoreText(intonation)}</dd></div>
    </dl>
  )
}

/** The AI report of one session: scores, strengths / weaknesses / overall comment, and the transcript with corrections. */
function SessionReportModal({ studentId, session, onClose }: { studentId: number; session: StudentSpeakingSession; onClose: () => void }) {
  const [report, setReport] = useState<SpeakingSessionReport | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    studentLearningService.speakingSession(studentId, session.sessionId)
      .then(result => { if (!cancelled) setReport(result) })
      .catch(err => { if (!cancelled) setError(err instanceof Error ? err.message : 'Không tải được báo cáo.') })
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKeyDown)
    return () => { cancelled = true; window.removeEventListener('keydown', onKeyDown) }
  }, [studentId, session.sessionId, onClose])

  const feedback = (report?.evaluation?.general_feedback ?? {}) as Record<string, unknown>
  const text = (key: string) => typeof feedback[key] === 'string' ? feedback[key] as string : null

  return (
    <div className="cc-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}>
      <section className="cc-modal sd-report-modal" role="dialog" aria-modal="true" aria-labelledby="sd-report-title">
        <header className="cf-modal-header">
          <h2 id="sd-report-title">{session.scenarioTitle}</h2>
          <button type="button" className="cc-modal-close" aria-label="Đóng" onClick={onClose}><X size={18} /></button>
        </header>
        <div className="sd-report-body scroll-area scroll-area--vertical">
          <p className="sm-muted">{formatDateTime(session.startedAt)} · {minutes(session.durationSeconds)} · dùng gợi ý {session.hintUsedCount ?? 0} lần</p>
          {error ? <p className="sm-muted">{error}</p> : !report ? <p className="sm-muted">Đang tải báo cáo…</p> : (
            <>
              <Scores task={report.taskCompletionScore} fluency={report.fluencyScore} intonation={report.intonationScore} />
              <section className="sd-report-section" aria-labelledby="sd-report-feedback">
                <h3 id="sd-report-feedback" className="sd-report-subtitle"><Sparkles size={15} /> Nhận xét của AI</h3>
                {(text('strengths') || text('weaknesses') || text('overall_feedback')) ? (
                  <div className="sd-report-feedback">
                    {text('strengths') && <div className="sd-feedback sd-feedback--good"><h4>Điểm mạnh</h4><p>{text('strengths')}</p></div>}
                    {text('weaknesses') && <div className="sd-feedback sd-feedback--improve"><h4>Cần cải thiện</h4><p>{text('weaknesses')}</p></div>}
                    {text('overall_feedback') && <div className="sd-feedback sd-feedback--overall"><h4>Nhận xét chung</h4><p>{text('overall_feedback')}</p></div>}
                  </div>
                ) : <p className="sm-muted">Phiên này chưa có nhận xét của AI.</p>}
              </section>

              <section className="sd-report-section" aria-labelledby="sd-report-transcript">
                <h3 id="sd-report-transcript" className="sd-report-subtitle"><MessagesSquare size={15} /> Hội thoại
                  {report.turns.length > 0 && <span className="sd-count">{report.turns.length} lượt</span>}</h3>
                {report.turns.length === 0 ? <p className="sm-muted">Chưa có lượt nói nào.</p> : (
                  <ol className="sd-transcript">
                    {report.turns.map(turn => (
                      <li key={turn.id} className={`sd-turn sd-turn--${turn.speaker === 'AI' ? 'ai' : 'student'}`}>
                        <span className="sd-turn-who" aria-hidden="true">{turn.speaker === 'AI' ? <Bot size={14} /> : <User size={14} />}</span>
                        <div className="sd-turn-body">
                          <p>{turn.transcriptText || <em>(không có lời thoại)</em>}</p>
                          {turn.grammarErrors?.map((item, index) => (
                            <p key={`g${index}`} className="sd-turn-fix"><s>{item.original}</s> → <strong>{item.correction}</strong>{item.explanation ? ` · ${item.explanation}` : ''}</p>
                          ))}
                          {turn.vocabularySuggestions?.map((item, index) => (
                            <p key={`v${index}`} className="sd-turn-fix">{item.original} → <strong>{item.suggestion}</strong>{item.reason ? ` · ${item.reason}` : ''}</p>
                          ))}
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
              </section>
            </>
          )}
        </div>
      </section>
    </div>
  )
}

/** The student's speaking sessions, newest first, with scores and the AI's short comment; a click opens the report. */
export default function StudentSpeakingTab({ studentId }: { studentId: number }) {
  const { page, size, setPage, setSize } = usePagination({ defaultSize: 10 })
  const [sessions, setSessions] = useState<PageResponse<StudentSpeakingSession> | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [opened, setOpened] = useState<StudentSpeakingSession | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setSessions(await studentLearningService.speakingSessions(studentId, page, size))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không tải được các phiên luyện nói.')
    } finally {
      setLoading(false)
    }
  }, [studentId, page, size])

  useEffect(() => { void load() }, [load])
  const close = useCallback(() => setOpened(null), [])

  return (
    <div className="sd-tab-body">
      <section className="cc-form-card sd-card sd-card--flush">
        <div className="sd-card-head sd-card-head--padded">
          <h2 className="cm-section-title"><Mic size={17} /> Các phiên luyện nói
            {sessions && <span className="sd-count">{sessions.totalElements} phiên</span>}</h2>
        </div>
        <div className="sd-card-inner">
        {loading && !sessions ? <p className="sm-muted">Đang tải…</p>
          : error ? <p className="sm-muted">{error}</p>
          : !sessions || sessions.content.length === 0 ? <p className="sm-muted">Học viên chưa luyện nói với AI.</p>
          : (
            <ul className="sd-speak-list">
              {sessions.content.map(session => (
                <li key={session.sessionId}>
                  <button type="button" className="sd-speak" onClick={() => setOpened(session)} title="Xem báo cáo đầy đủ">
                    <div className="sd-speak-head">
                      <strong>{session.scenarioTitle}</strong>
                      {session.cefrLevel && <span className="cm-level">{session.cefrLevel}</span>}
                      <span className={`sd-speak-status sd-speak-status--${session.status.toLowerCase()}`}>{STATUS_LABELS[session.status] ?? session.status}</span>
                    </div>
                    <span className="sd-speak-meta">{formatDateTime(session.startedAt)} · {minutes(session.durationSeconds)} · gợi ý {session.hintUsedCount ?? 0} lần</span>
                    <Scores task={session.taskCompletionScore} fluency={session.fluencyScore} intonation={session.intonationScore} />
                    {session.overallFeedback && <p className="sd-speak-feedback"><Sparkles size={14} aria-hidden="true" /> {session.overallFeedback}</p>}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        {sessions && sessions.totalElements > 0 && (
          <Pagination page={page} totalPages={sessions.totalPages} totalElements={sessions.totalElements} itemName="phiên"
            loading={loading} size={size} onPageChange={setPage} onSizeChange={setSize} />
        )}
      </section>
      {opened && <SessionReportModal studentId={studentId} session={opened} onClose={close} />}
    </div>
  )
}
