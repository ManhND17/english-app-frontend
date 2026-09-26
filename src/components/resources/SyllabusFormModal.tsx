import { FormEvent, useEffect, useState } from 'react'
import { Check, Save, X } from 'lucide-react'
import Button from '../common/Button'
import { classroomContentService } from '../../services/classroomContentService'
import type { SyllabusItem, SyllabusItemPayload, TeachingMaterial, Topic } from '../../types'
import { optimizedImageUrl } from '../../utils/image'
import DatePicker from '../common/DatePicker'

export interface SyllabusFormModalProps {
  courseId: number
  /** null = add a new lesson */
  item: SyllabusItem | null
  /** Suggested week for a new lesson (next after the last one). */
  nextWeek: number
  materials: TeachingMaterial[]
  topics: Topic[]
  onClose: () => void
  onSaved: (item: SyllabusItem, created: boolean) => void
}

const TITLE_MAX = 300

export default function SyllabusFormModal({ courseId, item, nextWeek, materials, topics, onClose, onSaved }: SyllabusFormModalProps) {
  const isEdit = item !== null
  const [form, setForm] = useState<SyllabusItemPayload>(() => ({
    weekNumber: item?.weekNumber ?? nextWeek,
    title: item?.title ?? '',
    description: item?.description ?? '',
    scheduledDate: item?.scheduledDate ?? '',
    materialId: item?.materialId,
    sortOrder: item?.sortOrder ?? nextWeek,
    topicIds: item?.topics?.map(topic => topic.id) ?? [],
  }))
  const [errors, setErrors] = useState<{ title?: string; weekNumber?: string }>({})
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape' && !saving) onClose() }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose, saving])

  const set = <K extends keyof SyllabusItemPayload>(key: K, value: SyllabusItemPayload[K]) => {
    setForm(current => ({ ...current, [key]: value }))
    setErrors(current => ({ ...current, [key]: undefined }))
  }
  const toggleTopic = (topicId: number) => set('topicIds', form.topicIds?.includes(topicId)
    ? form.topicIds.filter(id => id !== topicId)
    : [...(form.topicIds ?? []), topicId])

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const next: { title?: string; weekNumber?: string } = {}
    if (!form.title.trim()) next.title = 'Vui lòng nhập tiêu đề bài học.'
    if (!Number.isInteger(form.weekNumber) || form.weekNumber < 1 || form.weekNumber > 99) next.weekNumber = 'Tuần học từ 1 đến 99.'
    setErrors(next)
    if (next.title || next.weekNumber) return
    setSaving(true)
    setError('')
    const payload: SyllabusItemPayload = {
      ...form,
      title: form.title.trim(),
      description: form.description?.trim() || undefined,
      scheduledDate: form.scheduledDate || undefined,
      materialId: form.materialId || undefined,
    }
    try {
      const saved = isEdit ? await classroomContentService.updateSyllabus(courseId, item.id, payload) : await classroomContentService.createSyllabus(courseId, payload)
      onSaved(saved, !isEdit)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu bài học.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="cc-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget && !saving) onClose() }}>
      <section className="cc-modal cf-modal" role="dialog" aria-modal="true" aria-labelledby="rs-syllabus-form-title">
        <header className="cf-modal-header">
          <h2 id="rs-syllabus-form-title">{isEdit ? 'Chỉnh sửa bài học' : 'Thêm bài học vào lộ trình'}</h2>
          <button type="button" className="cc-modal-close" aria-label="Đóng" disabled={saving} onClick={onClose}><X size={18} /></button>
        </header>

        <form onSubmit={submit} noValidate>
          <div className="cf-modal-body cf-form scroll-area scroll-area--vertical">
            <div className="cf-field cf-span-2">
              <label htmlFor="rs-syllabus-title-input">Tiêu đề bài học <span className="cf-required">*</span></label>
              <input id="rs-syllabus-title-input" className={`cf-input${errors.title ? ' cf-input--error' : ''}`} value={form.title} maxLength={TITLE_MAX} autoFocus disabled={saving} placeholder="Ví dụ: Unit 3 – Travel & Directions" onChange={event => set('title', event.target.value)} />
              {errors.title && <span className="cf-error">{errors.title}</span>}
            </div>

            <div className="cf-field">
              <label htmlFor="rs-week">Tuần học <span className="cf-required">*</span></label>
              <input id="rs-week" type="number" min={1} max={99} className={`cf-input${errors.weekNumber ? ' cf-input--error' : ''}`} value={form.weekNumber} disabled={saving} onChange={event => set('weekNumber', Number(event.target.value))} />
              {errors.weekNumber && <span className="cf-error">{errors.weekNumber}</span>}
            </div>

            <div className="cf-field">
              <label htmlFor="rs-date">Ngày học dự kiến</label>
              <DatePicker id="rs-date" value={form.scheduledDate ?? ''} disabled={saving} onChange={value => set('scheduledDate', value)} />
            </div>

            <div className="cf-field">
              <label htmlFor="rs-material">Tài liệu đính kèm</label>
              <select id="rs-material" className="cf-input" value={form.materialId ?? ''} disabled={saving} onChange={event => set('materialId', event.target.value ? Number(event.target.value) : undefined)}>
                <option value="">Không đính kèm</option>
                {materials.map(material => <option key={material.id} value={material.id}>{material.title}</option>)}
              </select>
            </div>

            <div className="cf-field">
              <label htmlFor="rs-order">Thứ tự hiển thị</label>
              <input id="rs-order" type="number" min={0} max={999} className="cf-input" value={form.sortOrder} disabled={saving} onChange={event => set('sortOrder', Number(event.target.value))} />
            </div>

            <div className="cf-field cf-span-2">
              <span className="cf-label">Chủ đề từ vựng {form.topicIds && form.topicIds.length > 0 && <span className="cf-inline-note">· đã chọn {form.topicIds.length}</span>}</span>
              {topics.length === 0 ? <p className="cm-muted">Chưa có chủ đề từ vựng.</p> : (
                <div className="rs-topic-picker scroll-area scroll-area--vertical">
                  {topics.map(topic => {
                    const selected = form.topicIds?.includes(topic.id) ?? false
                    return (
                      <button key={topic.id} type="button" className={`rs-topic-option${selected ? ' rs-topic-option--selected' : ''}`} aria-pressed={selected} disabled={saving} onClick={() => toggleTopic(topic.id)}>
                        {topic.iconUrl ? <img src={optimizedImageUrl(topic.iconUrl, 'thumb')} alt="" width={22} height={22} loading="lazy" decoding="async" /> : <i aria-hidden="true">{(topic.nameVi || topic.nameEn).charAt(0)}</i>}
                        <span>{topic.nameVi || topic.nameEn}</span>
                        {selected && <Check size={14} className="rs-topic-check" />}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            <div className="cf-field cf-span-2">
              <label htmlFor="rs-description">Mô tả</label>
              <textarea id="rs-description" className="cf-input cf-textarea" value={form.description} disabled={saving} placeholder="Nội dung chính, mục tiêu của buổi học…" onChange={event => set('description', event.target.value)} />
            </div>

            {error && <div className="cc-modal-error cf-span-2" role="alert">{error}</div>}
          </div>

          <footer className="cc-modal-footer">
            <Button variant="secondary" disabled={saving} onClick={onClose}>Hủy</Button>
            <Button type="submit" variant="primary" icon={<Save size={16} />} loading={saving} loadingText="Đang lưu…">{isEdit ? 'Lưu thay đổi' : 'Thêm bài học'}</Button>
          </footer>
        </form>
      </section>
    </div>
  )
}
