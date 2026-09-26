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

  return (
    <div className="cc-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="grade-modal-title" onClick={event => { if (event.target === event.currentTarget && !saving) onClose() }}>
      <div className="cc-modal as-grade-modal">
        <div className="cc-modal-header">
          <div>
            <p>{submission?.status === 'GRADED' ? 'CHẤM LẠI BÀI NỘP' : 'CHẤM ĐIỂM BÀI NỘP'}</p>
            <h2 id="grade-modal-title">{student?.fullName || (submission ? `Học viên #${submission.studentId}` : 'Bài nộp')}</h2>
          </div>
          <button type="button" className="cc-modal-close" aria-label="Đóng" disabled={saving} onClick={onClose}><X size={18} /></button>
        </div>

        {loading ? <div className="cc-loading">Đang tải bài nộp…</div> : !submission ? (
          <div className="cc-modal-content">
            <div className="cc-modal-error">{error || 'Không tìm thấy bài nộp.'}</div>
          </div>
        ) : (
          <form className="cc-modal-form as-grade-form" onSubmit={submit}>
            <div className="cc-modal-content">
              <div className="cc-modal-meta">
                <span>{assignment.title}</span>
                <span>{moduleTypeLabels[assignment.moduleType]}</span>
                <span>Nộp lúc {formatDateTime(submission.submittedAt)}</span>
                <SubmissionStatusBadge status={submission.status} />
                {submission.status === 'GRADED' && <span>Điểm hiện tại: {formatScore(submission.score)}</span>}
              </div>
              {student?.email && <small className="as-muted">{student.email}</small>}
              <SubmissionResultSummary result={detail?.result} />

              <label className="as-field">Điểm (0 – 100) <span className="cc-required">*</span>
                <input type="text" inputMode="decimal" value={score} disabled={saving} placeholder="Ví dụ: 85.5" onChange={event => setScore(event.target.value)} />
              </label>
              <label className="as-field">Nhận xét bằng văn bản
                <textarea value={comment} maxLength={MAX_COMMENT_LENGTH} disabled={saving} placeholder="Nhận xét điểm mạnh, lỗi cần sửa…" onChange={event => setComment(event.target.value)} />
                <small>{comment.length}/{MAX_COMMENT_LENGTH} ký tự</small>
              </label>
              <div className="as-field">
                <span>Nhận xét bằng giọng nói</span>
                <AudioCommentInput value={audio} disabled={saving} onChange={setAudio} onError={setError} />
              </div>
              {error && <div className="cc-modal-error as-grade-error" role="alert">{error}</div>}
            </div>
            <div className="cc-modal-footer">
              <Button variant="secondary" disabled={saving} onClick={onClose}>Hủy</Button>
              <Button type="submit" variant="primary" icon={<Save size={16} />} loading={saving} loadingText="Đang lưu…">
                {submission.status === 'GRADED' ? 'Cập nhật điểm' : 'Lưu điểm'}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
