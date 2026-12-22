import { useState } from 'react'
import { Calendar, Check, Copy, Info, X } from 'lucide-react'
import Button from '../common/Button'
import MessageComponent from '../MessageComponent'
import { courseWeekService } from '../../services/courseWeekService'
import type { CourseWeek, CourseWeekDetail } from '../../types'
import { formatDate } from '../../utils/format'

export interface CopyWeekModalProps {
  courseId: number
  sourceWeek: CourseWeek
  nextWeekNumber: number
  suggestedStartDate: string
  onSuccess: (week: CourseWeekDetail) => void
  onClose: () => void
}

function stripWeekPrefix(title: string): string {
  if (!title) return ''
  return title.replace(/^\s*tuần\s+\d+\s*[:\-–·]?\s*/i, '').trim()
}

export function CopyWeekModal({
  courseId,
  sourceWeek,
  nextWeekNumber,
  suggestedStartDate,
  onSuccess,
  onClose,
}: CopyWeekModalProps) {
  const strippedTitle = stripWeekPrefix(sourceWeek.title)
  const [targetWeekNumber, setTargetWeekNumber] = useState<number>(nextWeekNumber)
  const [startDate, setStartDate] = useState<string>(suggestedStartDate)
  const [title, setTitle] = useState<string>(`Tuần ${nextWeekNumber}${strippedTitle ? `: ${strippedTitle}` : ''}`)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!startDate) {
      setError('Vui lòng chọn ngày bắt đầu cho tuần mới.')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      const result = await courseWeekService.copy(courseId, sourceWeek.id, {
        targetWeekNumber,
        startDate,
        title: title.trim() || undefined,
      })
      onSuccess(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể sao chép tuần học.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="cc-modal-backdrop" onClick={onClose}>
      <section className="cc-modal cf-modal" role="dialog" aria-modal="true" aria-labelledby="cpw-heading" onClick={e => e.stopPropagation()}>
        <header className="cf-modal-header">
          <div className="cw-modal-heading">
            <Copy size={18} className="cw-copy-icon" />
            <h2 id="cpw-heading">Sao chép tuần học</h2>
          </div>
          <button type="button" className="cc-modal-close" onClick={onClose} aria-label="Đóng">
            <X size={18} />
          </button>
        </header>

        <form onSubmit={handleSubmit}>
          <div className="cf-modal-body cf-form scroll-area scroll-area--vertical">
            {error && <MessageComponent type="error" message={error} onClose={() => setError('')} />}

            <div className="cw-copy-source-box cf-span-2">
              <span className="cw-copy-source-label">Tuần nguồn:</span>
              <div className="cw-copy-source-title">
                Tuần {sourceWeek.weekNumber}{strippedTitle ? `: ${strippedTitle}` : ''}
              </div>
              <div className="cw-copy-source-meta">
                Bắt đầu: {formatDate(sourceWeek.startDate)} • {sourceWeek.activityCount || 0} hoạt động
              </div>
            </div>

            <div className="cw-suggest-banner cf-span-2">
              <Info size={16} />
              <span>
                Toàn bộ hoạt động, bài tập và cấu hình ngày của tuần nguồn sẽ được nhân bản sang tuần mới ở trạng thái <strong>Bản nháp (DRAFT)</strong>.
              </span>
            </div>

            <div className="cf-field">
              <label htmlFor="cpw-number">
                Số thứ tự tuần mới <span className="cf-required">*</span>
              </label>
              <input
                id="cpw-number"
                type="number"
                min={1}
                max={99}
                className="cf-input"
                value={targetWeekNumber}
                onChange={e => {
                  const num = Number(e.target.value)
                  setTargetWeekNumber(num)
                  setTitle(`Tuần ${num}${strippedTitle ? `: ${strippedTitle}` : ''}`)
                }}
                required
              />
            </div>

            <div className="cf-field">
              <label htmlFor="cpw-start">
                Ngày bắt đầu tuần mới <span className="cf-required">*</span>
              </label>
              <input
                id="cpw-start"
                type="date"
                className="cf-input"
                value={startDate}
                onChange={e => setStartDate(e.target.value)}
                required
              />
            </div>

            <div className="cf-field cf-span-2">
              <label htmlFor="cpw-title">Tiêu đề tuần mới</label>
              <input
                id="cpw-title"
                type="text"
                className="cf-input"
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="VD: Tuần 3: Giới thiệu bản thân mở rộng"
              />
            </div>
          </div>

          <footer className="cc-modal-footer">
            <Button variant="secondary" size="md" onClick={onClose} disabled={submitting}>
              Hủy
            </Button>
            <Button
              variant="primary"
              size="md"
              type="submit"
              loading={submitting}
              icon={<Check size={16} />}
            >
              Sao chép tuần
            </Button>
          </footer>
        </form>
      </section>
    </div>
  )
}
