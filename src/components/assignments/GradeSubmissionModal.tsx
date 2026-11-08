import { FormEvent, useEffect, useState } from 'react'
import { Save, X } from 'lucide-react'
import Button from '../common/Button'
import AudioCommentInput, { type AudioCommentValue } from './AudioCommentInput'
import SubmissionResultSummary from './SubmissionResultSummary'
import SubmissionStatusBadge from './SubmissionStatusBadge'
import { assignmentService } from '../../services/assignmentService'
import type { Assignment, AssignmentSubmission, AssignmentSubmissionDetail } from '../../types'
import { formatScore, moduleTypeLabels } from '../../utils/assignment'
import { formatDateTime } from '../../utils/format'

export interface GradeSubmissionModalProps {
  courseId: number
  assignment: Assignment
  submissionId: number
  onClose: () => void
  onGraded: (submission: AssignmentSubmission) => void
}

const MAX_COMMENT_LENGTH = 5000

function validateScore(raw: string): string {
  if (raw.trim() === '') return 'Vui lòng nhập điểm.'
  const score = Number(raw)
  if (!Number.isFinite(score) || score < 0 || score > 100) return 'Điểm phải nằm trong khoảng 0 – 100.'
  if (!/^\d{1,3}([.,]\d{1,2})?$/.test(raw.trim())) return 'Điểm chỉ được có tối đa 2 chữ số thập phân.'
  return ''
}

export default function GradeSubmissionModal({ courseId, assignment, submissionId, onClose, onGraded }: GradeSubmissionModalProps) {
  const [detail, setDetail] = useState<AssignmentSubmissionDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [score, setScore] = useState('')
  const [comment, setComment] = useState('')
  const [audio, setAudio] = useState<AudioCommentValue>({ kind: 'none' })

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    assignmentService.getSubmission(courseId, assignment.id, submissionId)
      .then(result => {
        if (cancelled) return
        setDetail(result)
        const submission = result.submission
        setScore(submission.score === null || submission.score === undefined ? '' : String(submission.score))
        setComment(submission.teacherCommentText || '')
        setAudio(submission.teacherAudioCommentUrl ? { kind: 'existing', url: submission.teacherAudioCommentUrl } : { kind: 'none' })
      })
      .catch(err => { if (!cancelled) setError(err instanceof Error ? err.message : 'Không thể tải bài nộp.') })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [assignment.id, courseId, submissionId])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape' && !saving) onClose() }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose, saving])

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const scoreError = validateScore(score)
    if (scoreError) { setError(scoreError); return }
    setSaving(true)
    setError('')
    try {
      let audioUrl: string | undefined
      if (audio.kind === 'existing') audioUrl = audio.url
      if (audio.kind === 'new') audioUrl = (await assignmentService.uploadAudioComment(audio.blob, audio.fileName)).url
      const graded = await assignmentService.grade(courseId, assignment.id, submissionId, {
        score: Number(score.replace(',', '.')),
        status: 'GRADED',
        teacherCommentText: comment.trim() || undefined,
        teacherAudioCommentUrl: audioUrl,
      })
      onGraded(graded)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu kết quả chấm điểm.')
    } finally {
      setSaving(false)
    }
  }

  const submission = detail?.submission
  const student = submission?.studentInfo

  const title = student?.fullName || (submission ? `Học viên #${submission.studentId}` : 'Bài nộp')

  return (
    <div className="cc-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget && !saving) onClose() }}>
      <section className="cc-modal cf-modal as-grade-modal" role="dialog" aria-modal="true" aria-labelledby="grade-modal-title">
        <header className="cf-modal-header">
          <div className="as-grade-heading">
            <h2 id="grade-modal-title">{submission?.status === 'GRADED' ? 'Chấm lại' : 'Chấm điểm'} · {title}</h2>
            {student?.email && <span>{student.email}</span>}
          </div>
          <button type="button" className="cc-modal-close" aria-label="Đóng" disabled={saving} onClick={onClose}><X size={18} /></button>
        </header>

        {loading ? <div className="cc-loading">Đang tải bài nộp…</div> : !submission ? (
          <div className="cf-modal-body">
            <div className="cc-modal-error" role="alert">{error || 'Không tìm thấy bài nộp.'}</div>
          </div>
        ) : (
          <form onSubmit={submit} noValidate>
            <div className="cf-modal-body cf-form scroll-area scroll-area--vertical">
              <div className="as-grade-meta cf-span-2">
                <span><strong>{assignment.title}</strong> · {moduleTypeLabels[assignment.moduleType]}</span>
                <span>Nộp lúc {formatDateTime(submission.submittedAt)}</span>
                <SubmissionStatusBadge status={submission.status} />
                {submission.late && <span className="as-badge as-badge--late">Nộp trễ theo lộ trình</span>}
                {submission.autoScore !== null && submission.autoScore !== undefined && (
                  <span>Điểm hệ thống chấm: <strong>{formatScore(submission.autoScore)}</strong></span>
                )}
                {submission.status === 'GRADED' && (
                  <span>
                    Điểm chính thức: <strong>{formatScore(submission.score)}</strong>
                    {submission.scoreOverriddenByName && (
                      <small> (Giáo viên {submission.scoreOverriddenByName} cập nhật lúc {formatDateTime(submission.scoreOverriddenAt)})</small>
                    )}
                  </span>
                )}
              </div>

              <div className="cf-span-2"><SubmissionResultSummary result={detail?.result} /></div>

              <div className="cf-field">
                <label htmlFor="grade-score-input">Điểm (0 – 100) <span className="cf-required">*</span></label>
                <input id="grade-score-input" className="cf-input as-score-input" type="text" inputMode="decimal" value={score} autoFocus disabled={saving} placeholder="Ví dụ: 85.5" onChange={event => setScore(event.target.value)} />
              </div>

              <div className="cf-field cf-span-2">
                <label htmlFor="grade-comment-input">Nhận xét</label>
                <textarea id="grade-comment-input" className="cf-input cf-textarea" value={comment} maxLength={MAX_COMMENT_LENGTH} disabled={saving} placeholder="Nhận xét điểm mạnh, lỗi cần sửa…" onChange={event => setComment(event.target.value)} />
                <span className="cf-counter">{comment.length}/{MAX_COMMENT_LENGTH}</span>
              </div>

              <div className="cf-field cf-span-2">
                <span className="cf-label">Nhận xét bằng giọng nói</span>
                <AudioCommentInput value={audio} disabled={saving} onChange={setAudio} onError={setError} />
              </div>

              {error && <div className="cc-modal-error cf-span-2" role="alert">{error}</div>}
            </div>
            <footer className="cc-modal-footer">
              <Button variant="secondary" disabled={saving} onClick={onClose}>Hủy</Button>
              <Button type="submit" variant="primary" icon={<Save size={16} />} loading={saving} loadingText="Đang lưu…">
                {submission.status === 'GRADED' ? 'Cập nhật điểm' : 'Lưu điểm'}
              </Button>
            </footer>
          </form>
        )}
      </section>
    </div>
  )
}
