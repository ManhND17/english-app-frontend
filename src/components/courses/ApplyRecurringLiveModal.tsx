import { useState } from 'react'
import { Calendar, Clock, Video, X, CheckCircle, AlertTriangle } from 'lucide-react'
import TimeSelect from '../common/TimeSelect'
import { Button } from '../common/Button'
import { applyRecurringLiveSchedule } from '../../services/liveSessionService'
import type { ApplyLiveScheduleResponse, CourseWeek } from '../../types'

interface ApplyRecurringLiveModalProps {
  courseId: number
  weeks: CourseWeek[]
  onSuccess: (res: ApplyLiveScheduleResponse) => void
  onClose: () => void
}

const DAY_OPTIONS = [
  { value: 1, label: 'Thứ Hai' },
  { value: 2, label: 'Thứ Ba' },
  { value: 3, label: 'Thứ Tư' },
  { value: 4, label: 'Thứ Năm' },
  { value: 5, label: 'Thứ Sáu' },
  { value: 6, label: 'Thứ Bảy' },
  { value: 7, label: 'Chủ Nhật' },
]

export function ApplyRecurringLiveModal({ courseId, weeks, onSuccess, onClose }: ApplyRecurringLiveModalProps) {
  const [dayOfWeek, setDayOfWeek] = useState(2) // Default Tuesday
  const [liveStartsAt, setLiveStartsAt] = useState('19:30')
  const [liveDuration, setLiveDuration] = useState(90)
  const [liveMeetingUrl, setLiveMeetingUrl] = useState('')
  const [title, setTitle] = useState('Học trực tuyến với giáo viên')
  const [note, setNote] = useState('')
  const [selectedWeekIds, setSelectedWeekIds] = useState<number[]>([]) // empty = all
  const [applyAll, setApplyAll] = useState(true)

  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<ApplyLiveScheduleResponse | null>(null)

  function toggleWeek(weekId: number) {
    setSelectedWeekIds(prev =>
      prev.includes(weekId) ? prev.filter(id => id !== weekId) : [...prev, weekId],
    )
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!liveMeetingUrl.trim().startsWith('http://') && !liveMeetingUrl.trim().startsWith('https://')) {
      setError('Link phòng học phải bắt đầu bằng https:// hoặc http://')
      return
    }
    if (!title.trim()) {
      setError('Tiêu đề buổi học không được để trống')
      return
    }

    setSaving(true)
    setError(null)
    try {
      const res = await applyRecurringLiveSchedule(courseId, {
        dayOfWeek,
        liveStartsAt: `${liveStartsAt}:00`,
        liveDurationMinutes: liveDuration,
        liveMeetingUrl: liveMeetingUrl.trim(),
        title: title.trim(),
        note: note.trim() || undefined,
        weekIds: applyAll ? undefined : selectedWeekIds,
      })
      setResult(res)
      onSuccess(res)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi khi xếp lịch trực tuyến')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="cc-modal-backdrop" role="presentation">
      <section className="cc-modal cf-modal" role="dialog" aria-modal="true" aria-labelledby="rec-heading">
        <header className="cf-modal-header">
          <div className="live-att-heading">
            <h2 id="rec-heading">Xếp lịch học trực tuyến định kỳ</h2>
            <p>Tự động tạo các buổi học cố định cho các tuần trong khóa học</p>
          </div>
          <button type="button" className="cc-modal-close" onClick={onClose} aria-label="Đóng">
            <X size={18} />
          </button>
        </header>

        {result ? (
          <>
            <div className="cf-modal-body recurring-live-result scroll-area scroll-area--vertical">
              <div className="recurring-live-result-header">
                <CheckCircle size={32} className="recurring-live-icon-success" />
                <h4>Hoàn tất xếp lịch!</h4>
                <p>
                  Đã tạo thành công <strong>{result.appliedCount}</strong> buổi học trực tuyến.
                  {result.skippedCount > 0 && (
                    <span className="recurring-live-skipped-text">
                      {' '}
                      (Bỏ qua {result.skippedCount} buổi do trùng lịch)
                    </span>
                  )}
                </p>
              </div>

              {result.messages.length > 0 && (
                <div className="recurring-live-messages">
                  <h5>Chi tiết các tuần bị bỏ qua:</h5>
                  <ul>
                    {result.messages.map((msg, idx) => (
                      <li key={idx}>
                        <AlertTriangle size={14} className="recurring-live-warn-icon" />
                        <span>{msg}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <footer className="cc-modal-footer">
              <Button variant="primary" onClick={onClose}>
                Đóng
              </Button>
            </footer>
          </>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="cf-modal-body cf-form scroll-area scroll-area--vertical">
              <div className="cf-field">
                <label htmlFor="rec-day">Thứ trong tuần</label>
                <select
                  id="rec-day"
                  className="cf-input"
                  value={dayOfWeek}
                  disabled={saving}
                  onChange={e => setDayOfWeek(Number(e.target.value))}
                >
                  {DAY_OPTIONS.map(opt => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="cf-field">
                <label htmlFor="rec-time">Giờ bắt đầu</label>
                <TimeSelect id="rec-time" value={liveStartsAt} disabled={saving} onChange={setLiveStartsAt} />
              </div>

              <div className="cf-field">
                <label htmlFor="rec-duration">Thời lượng (phút)</label>
                <input
                  id="rec-duration"
                  type="number"
                  min={15}
                  max={300}
                  step={5}
                  className="cf-input"
                  value={liveDuration}
                  disabled={saving}
                  required
                  onChange={e => setLiveDuration(Number(e.target.value))}
                />
              </div>

              <div className="cf-field">
                <label htmlFor="rec-title">Tiêu đề buổi học</label>
                <input
                  id="rec-title"
                  type="text"
                  className="cf-input"
                  value={title}
                  disabled={saving}
                  required
                  placeholder="Ví dụ: Học trực tuyến với giáo viên"
                  onChange={e => setTitle(e.target.value)}
                />
              </div>

              <div className="cf-field cf-span-2">
                <label htmlFor="rec-url">Link phòng học (Google Meet, Zoom, MS Teams)</label>
                <input
                  id="rec-url"
                  type="url"
                  className="cf-input"
                  value={liveMeetingUrl}
                  disabled={saving}
                  required
                  placeholder="https://meet.google.com/..."
                  onChange={e => setLiveMeetingUrl(e.target.value)}
                />
              </div>

              <div className="cf-field cf-span-2">
                <label htmlFor="rec-note">Lời dặn trước buổi học</label>
                <textarea
                  id="rec-note"
                  className="cf-input cf-textarea"
                  rows={2}
                  value={note}
                  disabled={saving}
                  placeholder="Nhắc học viên chuẩn bị mic, tài liệu..."
                  onChange={e => setNote(e.target.value)}
                />
              </div>

              <div className="cf-field cf-span-2">
                <span className="cf-label">Phạm vi áp dụng</span>
                <div className="recurring-live-scope-options">
                  <label className="recurring-live-radio">
                    <input
                      type="radio"
                      name="apply-scope"
                      checked={applyAll}
                      onChange={() => setApplyAll(true)}
                    />
                    <span>Tất cả các tuần trong khóa ({weeks.length} tuần)</span>
                  </label>
                  <label className="recurring-live-radio">
                    <input
                      type="radio"
                      name="apply-scope"
                      checked={!applyAll}
                      onChange={() => setApplyAll(false)}
                    />
                    <span>Chọn các tuần cụ thể</span>
                  </label>
                </div>

                {!applyAll && (
                  <div className="recurring-live-weeks-grid">
                    {weeks.map(w => (
                      <label key={w.id} className="recurring-live-week-checkbox">
                        <input
                          type="checkbox"
                          checked={selectedWeekIds.includes(w.id)}
                          onChange={() => toggleWeek(w.id)}
                        />
                        <span>Tuần {w.weekNumber}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              {error && (
                <div className="cc-modal-error cf-span-2" role="alert">
                  {error}
                </div>
              )}
            </div>

            <footer className="cc-modal-footer">
              <Button variant="secondary" disabled={saving} onClick={onClose}>
                Hủy
              </Button>
              <Button
                type="submit"
                variant="primary"
                icon={<Calendar size={16} />}
                loading={saving}
                loadingText="Đang áp dụng lịch…"
              >
                Áp dụng lịch
              </Button>
            </footer>
          </form>
        )}
      </section>
    </div>
  )
}
