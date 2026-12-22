import { useEffect, useState } from 'react'
import { BookOpen, Calendar, Check, Info, Sparkles, X } from 'lucide-react'
import Button from '../common/Button'
import MessageComponent from '../MessageComponent'
import { courseWeekService } from '../../services/courseWeekService'
import { topicService } from '../../services/topicService'
import type { Course, CourseWeekDetail, Topic } from '../../types'

export interface SuggestWeekModalProps {
  course: Course
  nextWeekNumber: number
  suggestedStartDate: string
  onSuccess: (week: CourseWeekDetail) => void
  onClose: () => void
}

export function SuggestWeekModal({
  course,
  nextWeekNumber,
  suggestedStartDate,
  onSuccess,
  onClose,
}: SuggestWeekModalProps) {
  const [weekNumber, setWeekNumber] = useState<number>(nextWeekNumber)
  const [startDate, setStartDate] = useState<string>(suggestedStartDate)
  const [title, setTitle] = useState<string>(`Tuần ${nextWeekNumber}`)
  const [goal, setGoal] = useState<string>('')
  const [topicId, setTopicId] = useState<number | undefined>(undefined)
  const [topics, setTopics] = useState<Topic[]>([])
  const [loadingTopics, setLoadingTopics] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    setLoadingTopics(true)
    topicService.list({ size: 100, isActive: true })
      .then(res => {
        if (!cancelled && res?.content) {
          setTopics(res.content)
          // A topic needs at least 4 words to be assigned; a newly created one is usually still empty.
          const first = res.content.find(topic => topic.vocabularyCount >= 4) ?? res.content[0]
          if (first) {
            setTopicId(first.id)
            setTitle(`Tuần ${nextWeekNumber}: ${first.nameVi || first.nameEn}`)
          }
        }
      })
      .catch(() => {
        // topics are optional
      })
      .finally(() => {
        if (!cancelled) setLoadingTopics(false)
      })
    return () => { cancelled = true }
  }, [nextWeekNumber])

  const handleTopicChange = (newTopicId: number) => {
    setTopicId(newTopicId)
    const found = topics.find(t => t.id === newTopicId)
    if (found) {
      setTitle(`Tuần ${weekNumber}: ${found.nameVi || found.nameEn}`)
      setGoal(`Nắm vững từ vựng chủ đề ${found.nameEn} và vận dụng vào giao tiếp thực tế.`)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!startDate) {
      setError('Vui lòng chọn ngày bắt đầu tuần.')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      const result = await courseWeekService.suggest(course.id, {
        weekNumber,
        startDate,
        title: title.trim() || `Tuần ${weekNumber}`,
        goal: goal.trim() || undefined,
        topicId,
      })
      onSuccess(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tạo gợi ý tuần học.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="cc-modal-backdrop" onClick={onClose}>
      <section className="cc-modal cf-modal" role="dialog" aria-modal="true" aria-labelledby="sw-heading" onClick={e => e.stopPropagation()}>
        <header className="cf-modal-header">
          <div className="cw-modal-heading">
            <Sparkles size={20} className="cw-suggest-icon" />
            <h2 id="sw-heading">Gợi ý tuần học theo chuẩn CEFR</h2>
          </div>
          <button type="button" className="cc-modal-close" onClick={onClose} aria-label="Đóng">
            <X size={18} />
          </button>
        </header>

        <form onSubmit={handleSubmit}>
          <div className="cf-modal-body cf-form scroll-area scroll-area--vertical">
            {error && <MessageComponent type="error" message={error} onClose={() => setError('')} />}

            <div className="cw-suggest-banner cf-span-2">
              <Info size={16} />
              <span>
                Hệ thống sẽ tự động khởi tạo 6 hoạt động học tập phân bổ từ Thứ Hai đến Thứ Bảy, phù hợp với mục tiêu CEFR <strong>{course.cefrTarget || 'B1'}</strong> của khóa học.
              </span>
            </div>

            <div className="cf-field">
              <label htmlFor="sw-number">
                Số thứ tự tuần <span className="cf-required">*</span>
              </label>
              <input
                id="sw-number"
                type="number"
                min={1}
                max={99}
                className="cf-input"
                value={weekNumber}
                onChange={e => {
                  const num = Number(e.target.value)
                  setWeekNumber(num)
                  if (!title || title.startsWith('Tuần ')) {
                    const topic = topics.find(t => t.id === topicId)
                    setTitle(topic ? `Tuần ${num}: ${topic.nameVi || topic.nameEn}` : `Tuần ${num}`)
                  }
                }}
                required
              />
            </div>

            <div className="cf-field">
              <label htmlFor="sw-start">
                Ngày bắt đầu (Thứ Hai) <span className="cf-required">*</span>
              </label>
              <input
                id="sw-start"
                type="date"
                className="cf-input"
                value={startDate}
                onChange={e => setStartDate(e.target.value)}
                required
              />
            </div>

            <div className="cf-field cf-span-2">
              <label htmlFor="sw-topic">Chủ đề từ vựng gợi ý</label>
              <select
                id="sw-topic"
                className="cf-input"
                value={topicId ?? ''}
                onChange={e => handleTopicChange(Number(e.target.value))}
                disabled={loadingTopics || topics.length === 0}
              >
                {loadingTopics ? (
                  <option value="">Đang tải danh sách chủ đề...</option>
                ) : topics.length === 0 ? (
                  <option value="">Không có chủ đề nào</option>
                ) : (
                  topics.map(t => (
                    <option key={t.id} value={t.id}>
                      {t.nameVi} ({t.nameEn})
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="cf-field cf-span-2">
              <label htmlFor="sw-title">Tiêu đề tuần</label>
              <input
                id="sw-title"
                type="text"
                className="cf-input"
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="VD: Tuần 2: Môi trường & Đời sống"
              />
            </div>

            <div className="cf-field cf-span-2">
              <label htmlFor="sw-goal">Mục tiêu học tập</label>
              <textarea
                id="sw-goal"
                className="cf-input cf-textarea"
                rows={2}
                value={goal}
                onChange={e => setGoal(e.target.value)}
                placeholder="Mục tiêu kiến thức và kỹ năng cần đạt sau khi hoàn thành tuần..."
              />
            </div>

            {/* Breakdown Preview */}
            <div className="cw-suggest-preview cf-span-2">
              <h4 className="cw-suggest-preview__title">
                <BookOpen size={15} /> Kế hoạch hoạt động sẽ được tự động tạo:
              </h4>
              <div className="cw-suggest-preview__list">
                <div className="cw-suggest-preview__item">
                  <span className="cw-suggest-preview__day">Thứ 2</span>
                  <span className="cw-suggest-preview__type cw-suggest-preview__type--vocab">Từ vựng</span>
                  <span className="cw-suggest-preview__desc">Học từ vựng theo chủ đề đã chọn</span>
                </div>
                <div className="cw-suggest-preview__item">
                  <span className="cw-suggest-preview__day">Thứ 3</span>
                  <span className="cw-suggest-preview__type cw-suggest-preview__type--grammar">Ngữ pháp</span>
                  <span className="cw-suggest-preview__desc">Điểm ngữ pháp cốt lõi theo chuẩn CEFR</span>
                </div>
                <div className="cw-suggest-preview__item">
                  <span className="cw-suggest-preview__day">Thứ 4</span>
                  <span className="cw-suggest-preview__type cw-suggest-preview__type--pronun">Phát âm</span>
                  <span className="cw-suggest-preview__desc">Luyện phát âm IPA & ngữ điệu câu</span>
                </div>
                <div className="cw-suggest-preview__item">
                  <span className="cw-suggest-preview__day">Thứ 5</span>
                  <span className="cw-suggest-preview__type cw-suggest-preview__type--reading">Đọc hiểu</span>
                  <span className="cw-suggest-preview__desc">Bài đọc hiểu theo chủ đề & câu hỏi</span>
                </div>
                <div className="cw-suggest-preview__item">
                  <span className="cw-suggest-preview__day">Thứ 6</span>
                  <span className="cw-suggest-preview__type cw-suggest-preview__type--speaking">Luyện nói</span>
                  <span className="cw-suggest-preview__desc">Thực hành giao tiếp phản xạ</span>
                </div>
                <div className="cw-suggest-preview__item">
                  <span className="cw-suggest-preview__day">Thứ 7</span>
                  <span className="cw-suggest-preview__type cw-suggest-preview__type--material">Tài liệu</span>
                  <span className="cw-suggest-preview__desc">Tài liệu tự học & bài tập ôn tập</span>
                </div>
              </div>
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
              Tạo tuần học
            </Button>
          </footer>
        </form>
      </section>
    </div>
  )
}
