import { FormEvent, useEffect, useState } from 'react'
import { BookOpenCheck, FileText, Save, Video, X } from 'lucide-react'
import Button from '../common/Button'
import AssignmentTargetPicker from '../assignments/AssignmentTargetPicker'
import { courseWeekService } from '../../services/courseWeekService'
import type {
  CourseActivityType, CourseWeek, CourseWeekActivity, CourseWeekActivityPayload, ModuleType, SpeakingScenario, TeachingMaterial,
  Topic,
} from '../../types'
import { DAY_LABELS, stripWeekPrefix } from './weeklyPlanDisplay'

type Kind = 'LESSON' | 'MATERIAL' | 'LIVE_SESSION'

export interface ActivityFormModalProps {
  courseId: number
  weekId: number
  /** Full sorted week list so editing an activity can move it across weeks directly. */
  weeks?: CourseWeek[]
  /** 1 = Monday … 7 = Sunday, for a new activity */
  dayOfWeek: number
  /** null = add a new activity */
  activity: CourseWeekActivity | null
  /** Live lessons exist only in Pro Max courses. */
  allowLive: boolean
  /** The activity already has submissions: only its title and note can change. */
  contentLocked: boolean
  topics: Topic[]
  scenarios: SpeakingScenario[]
  materials: TeachingMaterial[]
  onClose: () => void
  onSaved: (activity: CourseWeekActivity, created: boolean) => void
}

const TITLE_MAX = 200

const kindOf = (type?: CourseActivityType): Kind =>
  type === 'MATERIAL' || type === 'LIVE_SESSION' ? type : 'LESSON'

/** Add or edit one activity of a day: a library item (becomes an assignment on publish), a material, or a live lesson. */
export default function ActivityFormModal({
  courseId, weekId, weeks, dayOfWeek, activity, allowLive, contentLocked, topics, scenarios, materials, onClose, onSaved,
}: ActivityFormModalProps) {
  const isEdit = activity !== null
  const [targetWeekId, setTargetWeekId] = useState(weekId)
  const [day, setDay] = useState(activity?.dayOfWeek ?? dayOfWeek)
  const [kind, setKind] = useState<Kind>(kindOf(activity?.activityType))
  const [moduleType, setModuleType] = useState<ModuleType>(
    activity && kindOf(activity.activityType) === 'LESSON' ? (activity.activityType as ModuleType) : 'VOCABULARY')
  const [refId, setRefId] = useState<number | ''>(activity?.refId ?? '')
  const [materialIds, setMaterialIds] = useState<number[]>(activity?.materialIds ?? [])
  const [title, setTitle] = useState(activity?.title ?? '')
  const [note, setNote] = useState(activity?.note ?? '')
  const [customDeadlineAt, setCustomDeadlineAt] = useState(activity?.customDeadlineAt ? activity.customDeadlineAt.slice(0, 16) : '')
  const [liveStartsAt, setLiveStartsAt] = useState((activity?.liveStartsAt ?? '19:00').slice(0, 5))
  const [liveDuration, setLiveDuration] = useState<number | ''>(activity?.liveDurationMinutes ?? 60)
  const [liveMeetingUrl, setLiveMeetingUrl] = useState(activity?.liveMeetingUrl ?? '')
  const [liveRecordingUrl, setLiveRecordingUrl] = useState(activity?.liveRecordingUrl ?? '')
  const [rescheduleReason, setRescheduleReason] = useState(activity?.rescheduleReason ?? '')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape' && !saving) onClose() }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose, saving])

  const activityType: CourseActivityType = kind === 'LESSON' ? moduleType : kind

  const validate = () => {
    const next: Record<string, string> = {}
    if (!title.trim()) next.title = 'Vui lòng nhập tên hoạt động.'
    if (kind === 'LESSON' && refId === '') next.refId = 'Chọn nội dung cho hoạt động.'
    if (kind === 'MATERIAL' && refId === '') next.refId = 'Chọn tài liệu.'
    if (kind === 'LIVE_SESSION') {
      if (!liveStartsAt) next.liveStartsAt = 'Chọn giờ học.'
      if (!liveDuration || liveDuration <= 0) next.liveDuration = 'Thời lượng phải lớn hơn 0.'
      if (!/^https?:\/\//.test(liveMeetingUrl.trim())) next.liveMeetingUrl = 'Link học phải bắt đầu bằng http:// hoặc https://.'
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!validate()) return
    setSaving(true)
    setError('')
    const payload: CourseWeekActivityPayload = {
      dayOfWeek: day,
      activityType,
      refId: kind === 'LIVE_SESSION' ? null : Number(refId),
      vocabularyIds: activity?.activityType === activityType && activity.refId === Number(refId) ? activity.vocabularyIds : null,
      grammarPointId: activity?.grammarPointId ?? null,
      materialIds: materialIds.length ? materialIds : null,
      title: title.trim(),
      note: note.trim() || undefined,
      customDeadlineAt: kind === 'LESSON' && customDeadlineAt ? (customDeadlineAt.length === 16 ? `${customDeadlineAt}:00` : customDeadlineAt) : null,
      liveStartsAt: kind === 'LIVE_SESSION' ? `${liveStartsAt}:00` : null,
      liveDurationMinutes: kind === 'LIVE_SESSION' ? Number(liveDuration) : null,
      liveMeetingUrl: kind === 'LIVE_SESSION' ? liveMeetingUrl.trim() : null,
      liveRecordingUrl: kind === 'LIVE_SESSION' && liveRecordingUrl.trim() ? liveRecordingUrl.trim() : null,
      rescheduleReason: kind === 'LIVE_SESSION' && isEdit && rescheduleReason.trim() ? rescheduleReason.trim() : null,
      sortOrder: activity?.sortOrder ?? 0,
    }
    try {
      let saved: CourseWeekActivity
      if (isEdit) {
        const movedLocation = targetWeekId !== weekId || day !== activity.dayOfWeek
        if (movedLocation) {
          const moved = await courseWeekService.moveActivity(courseId, weekId, activity.id, {
            targetWeekId,
            dayOfWeek: day,
          })
          payload.sortOrder = moved.sortOrder
        }
        saved = await courseWeekService.updateActivity(courseId, targetWeekId, activity.id, payload)
      } else {
        saved = await courseWeekService.addActivity(courseId, weekId, payload)
      }
      onSaved(saved, !isEdit)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu hoạt động.')
    } finally {
      setSaving(false)
    }
  }

  const kinds: Array<{ value: Kind; label: string; hint: string; icon: JSX.Element; disabled?: boolean }> = [
    { value: 'LESSON', label: 'Bài học', hint: 'Tự tạo bài tập khi xuất bản tuần', icon: <BookOpenCheck size={16} /> },
    { value: 'MATERIAL', label: 'Tài liệu', hint: 'Học viên xem, không có bài nộp', icon: <FileText size={16} /> },
    { value: 'LIVE_SESSION', label: 'Học trực tuyến', hint: allowLive ? 'Giờ học và link họp' : 'Chỉ khóa học Pro Max', icon: <Video size={16} />, disabled: !allowLive },
  ]

  return (
    <div className="cc-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget && !saving) onClose() }}>
      <section className="cc-modal cf-modal" role="dialog" aria-modal="true" aria-labelledby="cw-activity-title">
        <header className="cf-modal-header">
          <h2 id="cw-activity-title">{isEdit ? 'Sửa hoạt động' : 'Thêm hoạt động'}</h2>
          <button type="button" className="cc-modal-close" aria-label="Đóng" disabled={saving} onClick={onClose}><X size={18} /></button>
        </header>

        <form onSubmit={submit} noValidate>
          <div className="cf-modal-body cf-form scroll-area scroll-area--vertical">
            {isEdit && weeks && weeks.length > 1 && (
              <div className="cf-field">
                <label htmlFor="cw-week">Tuần học</label>
                <select id="cw-week" className="cf-input" value={targetWeekId} disabled={saving}
                  onChange={event => setTargetWeekId(Number(event.target.value))}>
                  {weeks.map(item => {
                    const suffix = stripWeekPrefix(item.title)
                    return (
                      <option key={item.id} value={item.id}>
                        {`Tuần ${item.weekNumber}${suffix ? `: ${suffix}` : ''}`}
                      </option>
                    )
                  })}
                </select>
              </div>
            )}

            <div className={isEdit && weeks && weeks.length > 1 ? 'cf-field' : 'cf-field cf-span-2'}>
              <label htmlFor="cw-day">Ngày</label>
              <select id="cw-day" className="cf-input" value={day} disabled={saving} onChange={event => setDay(Number(event.target.value))}>
                {DAY_LABELS.map((label, index) => <option key={label} value={index + 1}>{label}</option>)}
              </select>
            </div>

            <div className="cf-field cf-span-2">
              <span className="cf-label">Loại hoạt động</span>
              <div className="cf-plans cw-kinds" role="radiogroup">
                {kinds.map(item => (
                  <label key={item.value} className={`cf-plan${kind === item.value ? ' cf-plan--selected' : ''}${item.disabled ? ' cw-kind--disabled' : ''}`}>
                    <input type="radio" name="kind" checked={kind === item.value} disabled={saving || item.disabled || (contentLocked && kind !== item.value)}
                      onChange={() => { setKind(item.value); setRefId('') }} />
                    <span className="cf-plan-icon" aria-hidden="true">{item.icon}</span>
                    <span className="cf-plan-text"><strong>{item.label}</strong><small>{item.hint}</small></span>
                  </label>
                ))}
              </div>
            </div>

            {kind === 'LESSON' && (
              <>
                <AssignmentTargetPicker moduleType={moduleType} refId={refId} topics={topics} scenarios={scenarios}
                  disabled={saving} locked={contentLocked} invalid={Boolean(errors.refId)}
                  onModuleTypeChange={value => { setModuleType(value); setRefId('') }}
                  onRefIdChange={value => { setRefId(value); setErrors(current => ({ ...current, refId: '' })) }} />
                <div className="cf-field cf-span-2">
                  <label htmlFor="cw-custom-deadline">Hạn nộp riêng (tùy chọn)</label>
                  <input
                    id="cw-custom-deadline"
                    type="datetime-local"
                    className="cf-input"
                    value={customDeadlineAt}
                    disabled={saving || contentLocked}
                    onChange={event => setCustomDeadlineAt(event.target.value)}
                  />
                  <span className="cf-field-hint">Để trống sẽ dùng hạn mặc định: Chủ nhật 23:59 (hoặc Chủ nhật tuần sau nếu hoạt động rơi vào Thứ 6 - Chủ nhật).</span>
                </div>
              </>
            )}

            {kind === 'MATERIAL' && (
              <div className="cf-field cf-span-2">
                <label htmlFor="cw-material">Tài liệu của khóa học</label>
                <select id="cw-material" className={`cf-input${errors.refId ? ' cf-input--error' : ''}`} value={refId} disabled={saving || contentLocked}
                  onChange={event => setRefId(event.target.value ? Number(event.target.value) : '')}>
                  <option value="">{materials.length ? 'Chọn tài liệu' : 'Khóa học chưa có tài liệu (tải lên ở tab Tài liệu)'}</option>
                  {materials.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
                </select>
              </div>
            )}

            {kind === 'LIVE_SESSION' && (
              <>
                <div className="cf-field">
                  <label htmlFor="cw-live-time">Giờ bắt đầu</label>
                  <input id="cw-live-time" type="time" className={`cf-input${errors.liveStartsAt ? ' cf-input--error' : ''}`} value={liveStartsAt} disabled={saving} onChange={event => setLiveStartsAt(event.target.value)} />
                </div>
                <div className="cf-field">
                  <label htmlFor="cw-live-duration">Thời lượng (phút)</label>
                  <input id="cw-live-duration" type="number" min={1} max={300} className={`cf-input${errors.liveDuration ? ' cf-input--error' : ''}`} value={liveDuration} disabled={saving}
                    onChange={event => setLiveDuration(event.target.value ? Number(event.target.value) : '')} />
                </div>
                <div className="cf-field cf-span-2">
                  <label htmlFor="cw-live-url">Link học (Google Meet, Zoom, Teams)</label>
                  <input id="cw-live-url" className={`cf-input${errors.liveMeetingUrl ? ' cf-input--error' : ''}`} value={liveMeetingUrl} disabled={saving} placeholder="https://meet.google.com/…" onChange={event => setLiveMeetingUrl(event.target.value)} />
                  {errors.liveMeetingUrl && <span className="cf-error">{errors.liveMeetingUrl}</span>}
                </div>
                <div className="cf-field cf-span-2">
                  <label htmlFor="cw-live-recording">Link ghi hình (sau buổi học, tùy chọn)</label>
                  <input id="cw-live-recording" className="cf-input" value={liveRecordingUrl} disabled={saving} onChange={event => setLiveRecordingUrl(event.target.value)} />
                </div>
                {isEdit && (
                  <div className="cf-field cf-span-2">
                    <label htmlFor="cw-reschedule-reason">Lý do dời lịch (sẽ gửi thông báo cho học viên nếu đổi ngày/giờ)</label>
                    <input
                      id="cw-reschedule-reason"
                      className="cf-input"
                      value={rescheduleReason}
                      disabled={saving}
                      placeholder="Ví dụ: Giáo viên có việc bận đột xuất, dời sang 20:00..."
                      onChange={event => setRescheduleReason(event.target.value)}
                    />
                  </div>
                )}
              </>
            )}

            {kind !== 'MATERIAL' && materials.length > 0 && (
              <div className="cf-field cf-span-2">
                <span className="cf-label">Tài liệu đính kèm (tùy chọn)</span>
                <div className="cw-attachments">
                  {materials.map(item => (
                    <label key={item.id} className="cw-attachment">
                      <input type="checkbox" checked={materialIds.includes(item.id)} disabled={saving}
                        onChange={event => setMaterialIds(current => event.target.checked ? [...current, item.id] : current.filter(id => id !== item.id))} />
                      {item.title}
                    </label>
                  ))}
                </div>
              </div>
            )}

            <div className="cf-field cf-span-2">
              <label htmlFor="cw-title">Tên hoạt động <span className="cf-required">*</span></label>
              <input id="cw-title" className={`cf-input${errors.title ? ' cf-input--error' : ''}`} value={title} maxLength={TITLE_MAX} disabled={saving}
                placeholder="Ví dụ: Từ vựng chủ đề Du lịch" onChange={event => setTitle(event.target.value)} />
              {errors.title && <span className="cf-error">{errors.title}</span>}
            </div>

            <div className="cf-field cf-span-2">
              <label htmlFor="cw-note">Lời dặn cho học viên</label>
              <textarea id="cw-note" className="cf-input cf-textarea" value={note} disabled={saving} onChange={event => setNote(event.target.value)} />
            </div>

            {contentLocked && <p className="cf-inline-note cf-span-2">Đã có học viên nộp bài: chỉ sửa được tên và lời dặn. Muốn đổi nội dung, hãy thêm hoạt động mới.</p>}
            {error && <div className="cc-modal-error cf-span-2" role="alert">{error}</div>}
          </div>

          <footer className="cc-modal-footer">
            <Button variant="secondary" disabled={saving} onClick={onClose}>Hủy</Button>
            <Button type="submit" variant="primary" icon={<Save size={16} />} loading={saving} loadingText="Đang lưu…">{isEdit ? 'Lưu thay đổi' : 'Thêm hoạt động'}</Button>
          </footer>
        </form>
      </section>
    </div>
  )
}
