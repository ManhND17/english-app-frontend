import { FormEvent, useEffect, useState } from 'react'
import { ClipboardList, Save, X } from 'lucide-react'
import Button from '../common/Button'
import DatePicker from '../common/DatePicker'
import AssignmentTargetPicker from './AssignmentTargetPicker'
import { assignmentService } from '../../services/assignmentService'
import type { Assignment, ModuleType, SpeakingScenario, Topic } from '../../types'
import { fromDateTimeInputValue, toDateTimeInputValue } from '../../utils/format'

export interface AssignmentFormModalProps {
  courseId: number
  /** null = give a new assignment */
  assignment: Assignment | null
  topics: Topic[]
  scenarios: SpeakingScenario[]
  onClose: () => void
  onSaved: (assignment: Assignment, created: boolean) => void
}

type FormState = { title: string; description: string; moduleType: ModuleType; refId: number | ''; deadlineAt: string }
type FormErrors = { title?: string; refId?: boolean }

const TITLE_MAX = 300

function toForm(assignment: Assignment | null): FormState {
  if (!assignment) return { title: '', description: '', moduleType: 'VOCABULARY', refId: '', deadlineAt: '' }
  return {
    title: assignment.title,
    description: assignment.description || '',
    moduleType: assignment.moduleType,
    refId: assignment.refId,
    deadlineAt: toDateTimeInputValue(assignment.deadlineAt),
  }
}

export default function AssignmentFormModal({ courseId, assignment, topics, scenarios, onClose, onSaved }: AssignmentFormModalProps) {
  const isEdit = assignment !== null
  const [form, setForm] = useState<FormState>(() => toForm(assignment))
  const [errors, setErrors] = useState<FormErrors>({})
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const targetLocked = (assignment?.submissionStats?.submittedCount ?? 0) > 0
  const topic = form.moduleType === 'VOCABULARY' ? topics.find(item => item.id === form.refId) : undefined
  const sameTopic = isEdit && assignment.moduleType === 'VOCABULARY' && assignment.refId === form.refId
  const deadlineInPast = form.deadlineAt !== '' && new Date(form.deadlineAt).getTime() < Date.now()

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape' && !saving) onClose() }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose, saving])

  const update = (patch: Partial<FormState>) => setForm(current => ({ ...current, ...patch }))

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const title = form.title.trim()
    const next: FormErrors = {
      title: !title ? 'Vui lòng nhập tên bài tập.' : title.length > TITLE_MAX ? `Tên bài tập tối đa ${TITLE_MAX} ký tự.` : undefined,
      refId: form.refId === '' ? true : undefined,
    }
    setErrors(next)
    if (next.title || next.refId) return
    setSaving(true)
    setError('')
    try {
      const payload = {
        title,
        description: form.description.trim() || undefined,
        moduleType: form.moduleType,
        refId: Number(form.refId),
        deadlineAt: fromDateTimeInputValue(form.deadlineAt),
      }
      const saved = isEdit
        ? await assignmentService.update(courseId, assignment.id, payload)
        : await assignmentService.create(courseId, payload)
      onSaved(saved, !isEdit)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu bài tập.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="cc-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget && !saving) onClose() }}>
      <section className="cc-modal cf-modal" role="dialog" aria-modal="true" aria-labelledby="as-form-title">
        <header className="cf-modal-header">
          <h2 id="as-form-title">{isEdit ? 'Chỉnh sửa bài tập' : 'Giao bài tập mới'}</h2>
          <button type="button" className="cc-modal-close" aria-label="Đóng" disabled={saving} onClick={onClose}><X size={18} /></button>
        </header>

        <form onSubmit={submit} noValidate>
          <div className="cf-modal-body cf-form scroll-area scroll-area--vertical">
            <div className="cf-field cf-span-2">
              <label htmlFor="as-title-input">Tên bài tập <span className="cf-required">*</span></label>
              <input id="as-title-input" className={`cf-input${errors.title ? ' cf-input--error' : ''}`} value={form.title} maxLength={TITLE_MAX} autoFocus disabled={saving} placeholder="Ví dụ: Luyện từ vựng chủ đề Travel" onChange={event => { update({ title: event.target.value }); setErrors(current => ({ ...current, title: undefined })) }} />
              {errors.title && <span className="cf-error">{errors.title}</span>}
            </div>

            <AssignmentTargetPicker
              moduleType={form.moduleType}
              refId={form.refId}
              topics={topics}
              scenarios={scenarios}
              disabled={saving}
              locked={targetLocked}
              invalid={errors.refId}
              onModuleTypeChange={moduleType => update({ moduleType })}
              onRefIdChange={refId => { update({ refId }); setErrors(current => ({ ...current, refId: undefined })) }}
            />

            {form.moduleType === 'VOCABULARY' && form.refId !== '' && (
              <div className="cf-field cf-span-2">
                <span className="as-target-hint">
                  {sameTopic && assignment.wordCount
                    ? `Bài tập gồm ${assignment.wordCount} từ, chốt lúc giao bài. Từ admin thêm vào chủ đề sau đó không tính vào bài.`
                    : `Khi giao, bài tập chốt các từ đang xuất bản và chơi được của chủ đề${topic ? ` (chủ đề có ${topic.vocabularyCount} từ)` : ''}. Chủ đề cần ít nhất 4 từ chơi được.`}
                  {isEdit && !sameTopic && ' Đổi chủ đề sẽ chốt lại danh sách từ và tính tiến độ của học viên lại từ đầu.'}
                </span>
              </div>
            )}

            <div className="cf-field cf-span-2">
              <label htmlFor="as-deadline-input">Hạn nộp</label>
              <DatePicker id="as-deadline-input" withTime value={form.deadlineAt} disabled={saving} placeholder="Không giới hạn" aria-label="Hạn nộp" onChange={deadlineAt => update({ deadlineAt })} />
              {deadlineInPast && <span className="as-target-locked">Hạn nộp đã qua: bài nộp mới sẽ bị đánh dấu "Nộp trễ".</span>}
            </div>

            <div className="cf-field cf-span-2">
              <label htmlFor="as-description-input">Hướng dẫn / yêu cầu</label>
              <textarea id="as-description-input" className="cf-input cf-textarea" value={form.description} disabled={saving} placeholder="Mô tả yêu cầu, tiêu chí chấm…" onChange={event => update({ description: event.target.value })} />
            </div>

            {error && <div className="cc-modal-error cf-span-2" role="alert">{error}</div>}
          </div>

          <footer className="cc-modal-footer">
            <Button variant="secondary" disabled={saving} onClick={onClose}>Hủy</Button>
            <Button type="submit" variant="primary" icon={isEdit ? <Save size={16} /> : <ClipboardList size={16} />} loading={saving} loadingText="Đang lưu…">
              {isEdit ? 'Lưu thay đổi' : 'Giao bài tập'}
            </Button>
          </footer>
        </form>
      </section>
    </div>
  )
}
