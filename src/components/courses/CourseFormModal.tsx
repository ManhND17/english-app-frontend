import { FormEvent, useEffect, useState } from 'react'
import { AlertTriangle, CheckCircle2, Crown, Gem, Save, Users, X } from 'lucide-react'
import Button from '../common/Button'
import { CEFR_LEVELS, COURSE_PLANS, courseDurationWeeks, formatPlanPrice } from './courseDisplay'
import { courseService } from '../../services/courseService'
import { subscriptionPlanService } from '../../services/subscriptionPlanService'
import type { CefrLevel, Course, CoursePayload, PlanName, SubscriptionPlan, UserSummary } from '../../types'
import DatePicker from '../common/DatePicker'

export interface CourseFormModalProps {
  /** null = create a new course */
  course: Course | null
  teachers: UserSummary[]
  onClose: () => void
  onSaved: (course: Course, created: boolean) => void
}

type FormErrors = Partial<Record<'name' | 'teacherId' | 'endDate', string>>

const NAME_MAX = 150
const DESCRIPTION_MAX = 1000
const PLAN_ICONS: Record<PlanName, JSX.Element> = { BASIC: <Users size={16} />, PREMIUM: <Gem size={16} />, PRO_MAX: <Crown size={16} /> }
const planRank = (plan?: PlanName) => COURSE_PLANS.findIndex(item => item.value === (plan ?? 'BASIC'))

function toForm(course: Course | null): CoursePayload {
  return {
    name: course?.name ?? '',
    teacherId: course?.teacher?.id ?? '',
    description: course?.description ?? '',
    cefrTarget: course?.cefrTarget ?? '',
    requiredPlan: course?.requiredPlan ?? 'BASIC',
    startDate: course?.startDate ?? '',
    endDate: course?.endDate ?? '',
    isActive: course?.isActive ?? true,
  }
}

export default function CourseFormModal({ course, teachers, onClose, onSaved }: CourseFormModalProps) {
  const isEdit = course !== null
  const [form, setForm] = useState<CoursePayload>(() => toForm(course))
  const [errors, setErrors] = useState<FormErrors>({})
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [plans, setPlans] = useState<Partial<Record<PlanName, SubscriptionPlan>>>({})

  useEffect(() => {
    let cancelled = false
    subscriptionPlanService.list()
      .then(list => { if (!cancelled) setPlans(Object.fromEntries(list.map(plan => [plan.name, plan]))) })
      .catch(() => { /* the cards still work without prices */ })
    return () => { cancelled = true }
  }, [])
  const weeks = courseDurationWeeks(form.startDate, form.endDate)
  /** Raising the tier of an existing class locks its students without the plan out (and removes them at night). */
  const planRaised = isEdit && planRank(form.requiredPlan) > planRank(course.requiredPlan)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape' && !saving) onClose() }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose, saving])

  const set = <K extends keyof CoursePayload>(key: K, value: CoursePayload[K]) => {
    setForm(current => ({ ...current, [key]: value }))
    setErrors(current => ({ ...current, [key]: undefined }))
  }

  const validate = () => {
    const next: FormErrors = {}
    if (!form.name.trim()) next.name = 'Vui lòng nhập tên khóa học.'
    else if (form.name.trim().length > NAME_MAX) next.name = `Tên khóa học tối đa ${NAME_MAX} ký tự.`
    if (!form.teacherId) next.teacherId = 'Vui lòng chọn giáo viên phụ trách.'
    if (form.startDate && form.endDate && form.startDate > form.endDate) next.endDate = 'Ngày kết thúc phải sau ngày bắt đầu.'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!validate()) return
    setSaving(true)
    setError('')
    const payload: CoursePayload = {
      name: form.name.trim(),
      teacherId: Number(form.teacherId),
      description: form.description?.trim() || undefined,
      cefrTarget: form.cefrTarget || undefined,
      requiredPlan: form.requiredPlan,
      startDate: form.startDate || undefined,
      endDate: form.endDate || undefined,
      isActive: form.isActive,
    }
    try {
      const saved = isEdit ? await courseService.update(course.id, payload) : await courseService.create(payload)
      onSaved(saved, !isEdit)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu khóa học.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="cc-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget && !saving) onClose() }}>
      <section className="cc-modal cf-modal" role="dialog" aria-modal="true" aria-labelledby="cf-modal-title">
        <header className="cf-modal-header">
          <h2 id="cf-modal-title">{isEdit ? 'Chỉnh sửa khóa học' : 'Tạo khóa học mới'}</h2>
          <button type="button" className="cc-modal-close" aria-label="Đóng" disabled={saving} onClick={onClose}><X size={18} /></button>
        </header>

        <form onSubmit={submit} noValidate>
          <div className="cf-modal-body cf-form scroll-area scroll-area--vertical">
            <div className="cf-field cf-span-2">
              <label htmlFor="cf-name">Tên khóa học <span className="cf-required">*</span></label>
              <input id="cf-name" className={`cf-input${errors.name ? ' cf-input--error' : ''}`} value={form.name} maxLength={NAME_MAX} autoFocus disabled={saving} placeholder="Ví dụ: IELTS Intensive – Band 6.5+" onChange={event => set('name', event.target.value)} />
              {errors.name && <span className="cf-error">{errors.name}</span>}
            </div>

            <div className="cf-field">
              <label htmlFor="cf-teacher">Giáo viên phụ trách <span className="cf-required">*</span></label>
              <select id="cf-teacher" className={`cf-input${errors.teacherId ? ' cf-input--error' : ''}`} value={form.teacherId} disabled={saving} onChange={event => set('teacherId', event.target.value ? Number(event.target.value) : '')}>
                <option value="">Chọn giáo viên</option>
                {teachers.map(item => <option key={item.id} value={item.id}>{item.fullName} · {item.email}</option>)}
              </select>
              {errors.teacherId && <span className="cf-error">{errors.teacherId}</span>}
            </div>

            <div className="cf-field">
              <span className="cf-label" id="cf-level-label">Trình độ mục tiêu</span>
              <div className="cf-segmented" role="radiogroup" aria-labelledby="cf-level-label">
                {CEFR_LEVELS.map(item => {
                  const selected = form.cefrTarget === item.value
                  return (
                    <label key={item.value} className={`cf-segment${selected ? ' cf-segment--selected' : ''}`} title={item.label}>
                      <input type="radio" name="cefr" value={item.value} checked={selected} disabled={saving} onChange={() => set('cefrTarget', item.value as CefrLevel)} onClick={() => { if (selected) set('cefrTarget', '') }} />
                      {item.value}
                    </label>
                  )
                })}
              </div>
            </div>

            <div className="cf-field cf-span-2">
              <span className="cf-label" id="cf-plan-label">Loại lớp</span>
              <div className="cf-plans" role="radiogroup" aria-labelledby="cf-plan-label">
                {COURSE_PLANS.map(item => {
                  const selected = form.requiredPlan === item.value
                  return (
                    <label key={item.value} className={`cf-plan${selected ? ' cf-plan--selected' : ''}`}>
                      <input type="radio" name="requiredPlan" value={item.value} checked={selected} disabled={saving} onChange={() => set('requiredPlan', item.value as PlanName)} />
                      <span className="cf-plan-icon" aria-hidden="true">{PLAN_ICONS[item.value]}</span>
                      <span className="cf-plan-text">
                        <strong>{item.label}</strong>
                        {plans[item.value] && <span className="cf-plan-price">{formatPlanPrice(plans[item.value]!)}</span>}
                        <small>{item.hint}</small>
                      </span>
                      <CheckCircle2 size={16} className="cf-plan-check" aria-hidden="true" />
                    </label>
                  )
                })}
              </div>
              {planRaised && (
                <p className="cf-plan-warning" role="status">
                  <AlertTriangle size={15} aria-hidden="true" />
                  <span>Học viên không có gói {COURSE_PLANS[planRank(form.requiredPlan)].label} trở lên sẽ bị khóa nội dung lớp ngay khi lưu và được đưa ra khỏi lớp vào 00:00.</span>
                </p>
              )}
            </div>

            <div className="cf-field">
              <label htmlFor="cf-start">Ngày bắt đầu</label>
              <DatePicker id="cf-start" value={form.startDate ?? ''} max={form.endDate || undefined} disabled={saving} onChange={value => set('startDate', value)} />
            </div>

            <div className="cf-field">
              <label htmlFor="cf-end">Ngày kết thúc {weeks && <span className="cf-inline-note">· khoảng {weeks} tuần</span>}</label>
              <DatePicker id="cf-end" value={form.endDate ?? ''} min={form.startDate || undefined} invalid={Boolean(errors.endDate)} disabled={saving} onChange={value => set('endDate', value)} />
              {errors.endDate && <span className="cf-error">{errors.endDate}</span>}
            </div>

            <div className="cf-field cf-span-2">
              <label htmlFor="cf-description">Mô tả</label>
              <textarea id="cf-description" className="cf-input cf-textarea" value={form.description} maxLength={DESCRIPTION_MAX} disabled={saving} placeholder="Mục tiêu, đối tượng học viên, nội dung chính…" onChange={event => set('description', event.target.value)} />
              <span className="cf-counter">{(form.description ?? '').length}/{DESCRIPTION_MAX}</span>
            </div>

            <label className="cm-switch cf-switch cf-span-2">
              <input type="checkbox" checked={form.isActive} disabled={saving} onChange={event => set('isActive', event.target.checked)} />
              <span className="cm-switch-track" aria-hidden="true"><i /></span>
              <span className="cm-switch-text"><strong>{form.isActive ? 'Đang mở' : 'Tạm ngưng'}</strong></span>
            </label>

            {error && <div className="cc-modal-error cf-span-2" role="alert">{error}</div>}
          </div>

          <footer className="cc-modal-footer">
            <Button variant="secondary" disabled={saving} onClick={onClose}>Hủy</Button>
            <Button type="submit" variant="primary" icon={<Save size={16} />} loading={saving} loadingText="Đang lưu…">{isEdit ? 'Lưu thay đổi' : 'Tạo khóa học'}</Button>
          </footer>
        </form>
      </section>
    </div>
  )
}
