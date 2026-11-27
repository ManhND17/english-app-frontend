import { FormEvent, useEffect, useRef, useState } from 'react'
import { AlertTriangle, CheckCircle2, Crown, Gem, ImagePlus, Save, Users, X } from 'lucide-react'
import Button from '../common/Button'
import { CEFR_LEVELS, COURSE_PLANS, COURSE_STATUSES, DEFAULT_MAX_STUDENTS, courseDurationWeeks, deriveCourseStatus, formatPlanPrice } from './courseDisplay'
import { courseService } from '../../services/courseService'
import { subscriptionPlanService } from '../../services/subscriptionPlanService'
import { uploadService } from '../../services/uploadService'
import type { CefrLevel, Course, CoursePayload, PlanName, SubscriptionPlan, UserSummary } from '../../types'
import DatePicker from '../common/DatePicker'

export interface CourseFormProps {
  /** null = create a new course */
  course: Course | null
  teachers: UserSummary[]
  /** 'inline' renders inside a page card; 'modal' renders scrollable body + footer for CourseFormModal. */
  mode?: 'inline' | 'modal'
  /** Shown next to Save when given (e.g. "Hủy" on the new-course page or inside modal). */
  onCancel?: () => void
  onSavingChange?: (saving: boolean) => void
  onSaved: (course: Course, created: boolean) => void
}

type FormErrors = Partial<Record<'name' | 'teacherId' | 'endDate' | 'maxStudents' | 'enrollmentCloseAt', string>>

const NAME_MAX = 150
const DESCRIPTION_MAX = 1000
const SHORT_DESCRIPTION_MAX = 300
const FEATURED_ORDER_LAST = 999
const PLAN_ICONS: Record<PlanName, JSX.Element> = { BASIC: <Users size={16} />, PREMIUM: <Gem size={16} />, PRO_MAX: <Crown size={16} /> }
const planRank = (plan?: PlanName) => Math.max(0, COURSE_PLANS.findIndex(item => item.value === (plan ?? 'PREMIUM')))

function toForm(course: Course | null): CoursePayload {
  return {
    name: course?.name ?? '',
    teacherId: course?.teacher?.id ?? '',
    description: course?.description ?? '',
    cefrTarget: course?.cefrTarget ?? '',
    requiredPlan: course?.requiredPlan && course.requiredPlan !== 'BASIC' ? course.requiredPlan : 'PREMIUM',
    maxStudents: course?.maxStudents ?? DEFAULT_MAX_STUDENTS,
    status: course?.status ?? 'DRAFT',
    enrollmentOpenAt: course?.enrollmentOpenAt ?? '',
    enrollmentCloseAt: course?.enrollmentCloseAt ?? '',
    startDate: course?.startDate ?? '',
    endDate: course?.endDate ?? '',
    isActive: course?.isActive ?? true,
    shortDescription: course?.shortDescription ?? '',
    thumbnailUrl: course?.thumbnailUrl ?? '',
    isFeatured: course?.isFeatured ?? false,
    featuredOrder: course?.featuredOrder ?? undefined,
  }
}

/** The course's information, edited in place on the course page (Tổng quan tab) and on the new-course page. */
export default function CourseForm({ course, teachers, mode = 'inline', onCancel, onSavingChange, onSaved }: CourseFormProps) {
  const isEdit = course !== null
  const isModal = mode === 'modal'
  const [form, setForm] = useState<CoursePayload>(() => toForm(course))
  useEffect(() => { setForm(toForm(course)) }, [course])
  const [errors, setErrors] = useState<FormErrors>({})
  const [saving, setSaving] = useState(false)
  useEffect(() => { onSavingChange?.(saving) }, [onSavingChange, saving])
  const [error, setError] = useState('')
  const [uploading, setUploading] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const derivedStatus = deriveCourseStatus(form)
  const derivedLabel = COURSE_STATUSES.find(item => item.value === derivedStatus)
  const [plans, setPlans] = useState<Partial<Record<PlanName, SubscriptionPlan>>>({})

  useEffect(() => {
    let cancelled = false
    subscriptionPlanService.list()
      .then(list => { if (!cancelled) setPlans(Object.fromEntries(list.map(plan => [plan.name, plan]))) })
      .catch(() => { /* the cards still work without prices */ })
    return () => { cancelled = true }
  }, [])
  const weeks = courseDurationWeeks(form.startDate, form.endDate)
  /** Raising the tier of an existing course locks its students without the plan out (and removes them at night). */
  const planRaised = isEdit && planRank(form.requiredPlan) > planRank(course.requiredPlan)


  const set = <K extends keyof CoursePayload>(key: K, value: CoursePayload[K]) => {
    setForm(current => ({ ...current, [key]: value }))
    setErrors(current => ({ ...current, [key]: undefined }))
  }

  const uploadThumbnail = async (file: File | undefined) => {
    if (!file) return
    setUploading(true)
    setError('')
    try {
      set('thumbnailUrl', (await uploadService.image(file)).url)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải ảnh bìa lên.')
    } finally {
      setUploading(false)
    }
  }

  const validate = () => {
    const next: FormErrors = {}
    if (!form.name.trim()) next.name = 'Vui lòng nhập tên khóa học.'
    else if (form.name.trim().length > NAME_MAX) next.name = `Tên khóa học tối đa ${NAME_MAX} ký tự.`
    if (!form.teacherId) next.teacherId = 'Vui lòng chọn giáo viên phụ trách.'
    if (form.startDate && form.endDate && form.startDate > form.endDate) next.endDate = 'Ngày kết thúc phải sau ngày bắt đầu.'
    if (!Number.isInteger(form.maxStudents) || form.maxStudents < 1 || form.maxStudents > 500) next.maxStudents = 'Sĩ số từ 1 đến 500 học viên.'
    if (form.enrollmentOpenAt && form.enrollmentCloseAt && form.enrollmentOpenAt > form.enrollmentCloseAt) {
      next.enrollmentCloseAt = 'Hạn đăng ký phải sau ngày mở đăng ký.'
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (uploading || !validate()) return
    setSaving(true)
    setError('')
    const payload: CoursePayload = {
      name: form.name.trim(),
      teacherId: Number(form.teacherId),
      description: form.description?.trim() || undefined,
      cefrTarget: form.cefrTarget || undefined,
      requiredPlan: form.requiredPlan,
      maxStudents: form.maxStudents,
      status: deriveCourseStatus(form),
      enrollmentOpenAt: form.enrollmentOpenAt || undefined,
      enrollmentCloseAt: form.enrollmentCloseAt || undefined,
      startDate: form.startDate || undefined,
      endDate: form.endDate || undefined,
      isActive: form.isActive,
      // On edit, '' clears the value; on create an empty value is simply omitted.
      shortDescription: isEdit ? (form.shortDescription ?? '').trim() : form.shortDescription?.trim() || undefined,
      thumbnailUrl: isEdit ? form.thumbnailUrl ?? '' : form.thumbnailUrl || undefined,
      isFeatured: form.isFeatured,
      // Blank means "last": sending 999 also replaces an older order, which an omitted field could not.
      featuredOrder: form.isFeatured ? form.featuredOrder ?? FEATURED_ORDER_LAST : undefined,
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
    <form className={isModal ? undefined : 'cc-form-card cm-section cf-inline-form'} onSubmit={submit} noValidate>
      {!isModal && (
        <div className="sm-drawer-section-head">
          <h2 className="cm-section-title">{isEdit ? 'Thông tin khóa học' : 'Tạo khóa học mới'}</h2>
        </div>
      )}
          <div className={isModal ? 'cf-modal-body cf-form scroll-area scroll-area--vertical' : 'cf-form'}>
            <div className="cf-field cf-span-2">
              <label htmlFor="cf-name">Tên khóa học <span className="cf-required">*</span></label>
              <input id="cf-name" className={`cf-input${errors.name ? ' cf-input--error' : ''}`} value={form.name} maxLength={NAME_MAX} autoFocus={isModal} disabled={saving} placeholder="Ví dụ: IELTS Intensive – Band 6.5+" onChange={event => set('name', event.target.value)} />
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
              <span className="cf-label" id="cf-plan-label">Loại khóa học</span>
              <div className="cf-plans cf-plans--two" role="radiogroup" aria-labelledby="cf-plan-label">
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
                  <span>Học viên không có gói {COURSE_PLANS[planRank(form.requiredPlan)].label} trở lên sẽ bị khóa nội dung khóa học ngay khi lưu và được đưa ra khỏi khóa học vào 00:00.</span>
                </p>
              )}
            </div>

            <div className="cf-field">
              <label htmlFor="cf-max">Sĩ số tối đa <span className="cf-required">*</span></label>
              <input id="cf-max" type="number" min={1} max={500} className={`cf-input${errors.maxStudents ? ' cf-input--error' : ''}`}
                value={Number.isFinite(form.maxStudents) ? form.maxStudents : ''} disabled={saving}
                onChange={event => set('maxStudents', Number(event.target.value))} />
              {errors.maxStudents && <span className="cf-error">{errors.maxStudents}</span>}
            </div>

            <div className="cf-field">
              <span className="cf-label">Giai đoạn khóa</span>
              <div className="cf-derived-status">
                <span className={`cm-course-status cm-course-status--${derivedStatus.toLowerCase()}`}>{derivedLabel?.label}</span>
                <span className="cf-inline-note">{derivedLabel?.hint}</span>
              </div>
              <span className="cf-inline-note">Tự tính theo các ngày bên dưới: nháp → mở đăng ký → đang học → đã kết thúc.</span>
            </div>

            <div className="cf-field">
              <label htmlFor="cf-enroll-open">Ngày mở đăng ký</label>
              <DatePicker id="cf-enroll-open" value={form.enrollmentOpenAt ?? ''} max={form.enrollmentCloseAt || undefined} disabled={saving} onChange={value => set('enrollmentOpenAt', value)} />
            </div>

            <div className="cf-field">
              <label htmlFor="cf-enroll-close">Hạn đăng ký</label>
              <DatePicker id="cf-enroll-close" value={form.enrollmentCloseAt ?? ''} min={form.enrollmentOpenAt || undefined} invalid={Boolean(errors.enrollmentCloseAt)} disabled={saving} onChange={value => set('enrollmentCloseAt', value)} />
              {errors.enrollmentCloseAt
                ? <span className="cf-error">{errors.enrollmentCloseAt}</span>
                : <span className="cf-inline-note">Để trống: khóa học đang diễn ra vẫn nhận thêm học viên tới hết tuần 2.</span>}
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

            <div className="cf-field cf-span-2">
              <label htmlFor="cf-short">Mô tả ngắn (trang Khám phá)</label>
              <input id="cf-short" className="cf-input" value={form.shortDescription ?? ''} maxLength={SHORT_DESCRIPTION_MAX} disabled={saving} placeholder="Một câu giới thiệu khóa học. Để trống: dùng phần đầu của mô tả." onChange={event => set('shortDescription', event.target.value)} />
              <span className="cf-counter">{(form.shortDescription ?? '').length}/{SHORT_DESCRIPTION_MAX}</span>
            </div>

            <div className="cf-field cf-span-2">
              <span className="cf-label">Ảnh bìa (trang Khám phá)</span>
              {form.thumbnailUrl && <img src={form.thumbnailUrl} alt="Ảnh bìa khóa học" style={{ maxWidth: 240, maxHeight: 135, objectFit: 'cover', borderRadius: 8 }} />}
              <div className="cf-upload-actions">
                <input ref={fileInput} type="file" accept="image/*" hidden disabled={saving || uploading} onChange={event => { void uploadThumbnail(event.target.files?.[0]); event.target.value = '' }} />
                <Button variant="secondary" icon={<ImagePlus size={16} />} loading={uploading} loadingText="Đang tải…" disabled={saving} onClick={() => fileInput.current?.click()}>
                  {form.thumbnailUrl ? 'Đổi ảnh' : 'Tải ảnh lên'}
                </Button>
                {form.thumbnailUrl && <Button variant="secondary" icon={<X size={16} />} disabled={saving || uploading} onClick={() => set('thumbnailUrl', '')}>Xóa ảnh</Button>}
              </div>
              <span className="cf-inline-note">Tối đa 5 MB. Khuyến nghị tỉ lệ 16:9.</span>
            </div>

            <label className="cm-switch cf-switch cf-span-2">
              <input type="checkbox" checked={Boolean(form.isFeatured)} disabled={saving} onChange={event => set('isFeatured', event.target.checked)} />
              <span className="cm-switch-track" aria-hidden="true"><i /></span>
              <span className="cm-switch-text">
                <strong>Nổi bật trên trang Khám phá</strong>
                <small>Khóa nổi bật hiển thị trước cho học viên (kể cả gói Basic).</small>
              </span>
            </label>
            {form.isFeatured && (
              <div className="cf-field">
                <label htmlFor="cf-featured-order">Thứ tự nổi bật</label>
                <input id="cf-featured-order" type="number" min={0} max={999} className="cf-input" value={form.featuredOrder ?? ''} disabled={saving} onChange={event => set('featuredOrder', event.target.value === '' ? undefined : Number(event.target.value))} />
                <span className="cf-inline-note">Số nhỏ hiển thị trước (0–999). Để trống: xếp cuối cùng.</span>
              </div>
            )}

            <label className="cm-switch cf-switch cf-span-2">
              <input type="checkbox" checked={form.isActive} disabled={saving} onChange={event => set('isActive', event.target.checked)} />
              <span className="cm-switch-track" aria-hidden="true"><i /></span>
              <span className="cm-switch-text">
                <strong>{form.isActive ? 'Đang hoạt động' : 'Tạm ngưng'}</strong>
                <small>{form.isActive ? 'Học viên vào học và đăng ký bình thường.' : 'Học viên không vào học, không nhận đăng ký cho tới khi mở lại.'}</small>
              </span>
            </label>

            {error && <div className="cc-modal-error cf-span-2" role="alert">{error}</div>}
          </div>

          <footer className={isModal ? 'cc-modal-footer' : 'cf-inline-actions'}>
            {onCancel && <Button variant="secondary" disabled={saving} onClick={onCancel}>Hủy</Button>}
            <Button type="submit" variant="primary" icon={<Save size={16} />} loading={saving} loadingText="Đang lưu…" disabled={uploading}>{isEdit ? 'Lưu thay đổi' : 'Tạo khóa học'}</Button>
          </footer>
    </form>
  )
}
