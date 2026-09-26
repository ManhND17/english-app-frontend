import { FormEvent, useEffect, useState } from 'react'
import { ArrowLeft, Save } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import Button from '../components/common/Button'
import MessageComponent from '../components/MessageComponent'
import AssignmentTargetPicker from '../components/assignments/AssignmentTargetPicker'
import { assignmentService } from '../services/assignmentService'
import { learningTargetService } from '../services/learningTargetService'
import type { Assignment, ModuleType, SpeakingScenario, Topic } from '../types'
import { fromDateTimeInputValue, toDateTimeInputValue } from '../utils/format'
import DatePicker from '../components/common/DatePicker'

export interface AssignmentFormPageProps {
  courseId: number
  assignmentId?: number
}

type FormState = { title: string; description: string; moduleType: ModuleType; refId: number | ''; deadlineAt: string }
type NavigationState = { courseName?: string; assignment?: Assignment } | null

const TITLE_MAX = 300
const emptyForm: FormState = { title: '', description: '', moduleType: 'VOCABULARY', refId: '', deadlineAt: '' }

function toForm(assignment: Assignment): FormState {
  return {
    title: assignment.title,
    description: assignment.description || '',
    moduleType: assignment.moduleType,
    refId: assignment.refId,
    deadlineAt: toDateTimeInputValue(assignment.deadlineAt),
  }
}

export default function AssignmentFormPage({ courseId, assignmentId }: AssignmentFormPageProps) {
  const location = useLocation()
  const navigate = useNavigate()
  const navState = location.state as NavigationState
  const isEdit = assignmentId !== undefined
  const courseName = navState?.courseName || `Khóa học CRS-${courseId}`
  const listUrl = `/assignments?courseId=${courseId}`
  const [form, setForm] = useState<FormState>(emptyForm)
  const [original, setOriginal] = useState<Assignment | null>(null)
  const [topics, setTopics] = useState<Topic[]>([])
  const [scenarios, setScenarios] = useState<SpeakingScenario[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    if (!Number.isInteger(courseId) || courseId <= 0) { setError('Mã khóa học không hợp lệ.'); setLoading(false); return }
    let cancelled = false
    void (async () => {
      const [topicResult, scenarioResult] = await Promise.allSettled([learningTargetService.listTopics(), learningTargetService.listScenarios()])
      if (cancelled) return
      if (topicResult.status === 'fulfilled') setTopics(topicResult.value)
      if (scenarioResult.status === 'fulfilled') setScenarios(scenarioResult.value)
      if (topicResult.status === 'rejected' && scenarioResult.status === 'rejected') setError('Không thể tải danh mục chủ đề và kịch bản luyện nói.')
      if (!isEdit) { setLoading(false); return }
      try {
        // Backend has no single-assignment endpoint; reuse the row passed from the list or look it up in the course list.
        const fromList = navState?.assignment?.id === assignmentId ? navState?.assignment : undefined
        const assignment = fromList || (await assignmentService.list(courseId, { size: 100 })).content.find(item => item.id === assignmentId)
        if (cancelled) return
        if (!assignment) { setNotFound(true); return }
        setOriginal(assignment)
        setForm(toForm(assignment))
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Không thể tải bài tập.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => { cancelled = true }
  // navState is intentionally read only on mount; re-running when it changes would reset user edits.
  }, [assignmentId, courseId, isEdit])

  const targetLocked = Boolean(original && (original.submissionStats?.submittedCount ?? 0) > 0)

  const validate = (): string => {
    if (!form.title.trim()) return 'Vui lòng nhập tên bài tập.'
    if (form.title.trim().length > TITLE_MAX) return `Tên bài tập tối đa ${TITLE_MAX} ký tự.`
    if (form.refId === '') return 'Vui lòng chọn nội dung được giao.'
    return ''
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const validationError = validate()
    if (validationError) { setError(validationError); return }
    setSaving(true)
    setError('')
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim() || undefined,
        moduleType: form.moduleType,
        refId: Number(form.refId),
        deadlineAt: fromDateTimeInputValue(form.deadlineAt),
      }
      if (isEdit && assignmentId) await assignmentService.update(courseId, assignmentId, payload)
      else await assignmentService.create(courseId, payload)
      navigate(listUrl, { state: { notice: isEdit ? `Đã cập nhật bài tập "${payload.title}".` : `Đã giao bài tập "${payload.title}" cho học viên.` } })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu bài tập.')
    } finally {
      setSaving(false)
    }
  }

  const deadlineInPast = form.deadlineAt !== '' && new Date(form.deadlineAt).getTime() < Date.now()

  const header = (
    <div className="cm-detail-header">
      <div className="cm-detail-nav">
        <Button variant="ghost" size="sm" icon={<ArrowLeft size={16} />} onClick={() => navigate(listUrl)}>Danh sách bài tập</Button>
        <div className="cm-breadcrumb-divider">/</div>
        <span className="cm-breadcrumb-current">{isEdit ? 'Chỉnh sửa bài tập' : 'Giao bài tập mới'}</span>
      </div>
    </div>
  )

  if (loading) return <div className="cc-loading">Đang tải dữ liệu…</div>
  if (notFound) return <div className="cc-page">{header}<MessageComponent inline type="error" message="Không tìm thấy bài tập cần chỉnh sửa." /></div>

  return (
    <div className="cc-page">
      {header}
      <MessageComponent type="error" message={error} onClose={() => setError('')} />
      <section className="cc-form-card">
        <div className="cc-form-header">
          <h2>{isEdit ? 'Chỉnh sửa bài tập' : 'Giao bài tập mới'}</h2>
          <p>{courseName}{isEdit ? '' : ' · Học viên đang học trong khóa sẽ nhận thông báo.'}</p>
        </div>
        <form className="cc-form as-form" onSubmit={submit}>
          <label>
            <span>Tên bài tập <span className="cc-required">*</span></span>
            <input value={form.title} maxLength={TITLE_MAX} disabled={saving} placeholder="Ví dụ: Luyện từ vựng chủ đề Travel" onChange={event => setForm({ ...form, title: event.target.value })} />
          </label>
          <label>
            <span>Hướng dẫn / yêu cầu</span>
            <textarea value={form.description} disabled={saving} placeholder="Mô tả yêu cầu, tiêu chí chấm…" onChange={event => setForm({ ...form, description: event.target.value })} />
          </label>
          <AssignmentTargetPicker
            moduleType={form.moduleType}
            refId={form.refId}
            topics={topics}
            scenarios={scenarios}
            disabled={saving}
            locked={targetLocked}
            onModuleTypeChange={moduleType => setForm(current => ({ ...current, moduleType }))}
            onRefIdChange={refId => setForm(current => ({ ...current, refId }))}
          />
          <label>
            <span>Hạn nộp</span>
            <DatePicker withTime value={form.deadlineAt} disabled={saving} aria-label="Hạn nộp" onChange={value => setForm({ ...form, deadlineAt: value })} />
            <small>{deadlineInPast ? 'Hạn nộp đã qua: bài nộp mới sẽ bị đánh dấu "Nộp trễ".' : 'Để trống nếu không giới hạn thời gian. Bài nộp sau hạn được đánh dấu "Nộp trễ".'}</small>
          </label>
          <div className="cc-actions">
            <Button variant="secondary" disabled={saving} onClick={() => navigate(listUrl)}>Hủy</Button>
            <Button type="submit" variant="primary" icon={<Save size={16} />} loading={saving} loadingText="Đang lưu…">{isEdit ? 'Lưu thay đổi' : 'Giao bài tập'}</Button>
          </div>
        </form>
      </section>
    </div>
  )
}
