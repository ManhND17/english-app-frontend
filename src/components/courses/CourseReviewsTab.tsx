import { useEffect, useState } from 'react'
import { Award, CheckCircle2, Clock, RefreshCw, Sparkles, Star, User, X } from 'lucide-react'
import Button from '../common/Button'
import EmptyIllustration from '../common/EmptyIllustration'
import MessageComponent from '../MessageComponent'
import { courseReviewService } from '../../services/courseReviewService'
import { courseWeekService } from '../../services/courseWeekService'
import type { Course, CourseReview, CourseReviewPeriodType, CourseWeek } from '../../types'
import { formatDate, formatDateTime } from '../../utils/format'

export interface CourseReviewsTabProps {
  course: Course
  role: 'ADMIN' | 'TEACHER'
}

type PeriodChoice = {
  type: CourseReviewPeriodType
  index: number
  label: string
}

const SKILL_LABELS: Record<string, string> = {
  VOCABULARY: 'Từ vựng',
  SPEAKING: 'Luyện nói',
  PRONUNCIATION: 'Phát âm IPA',
  READING: 'Đọc hiểu',
  LISTENING: 'Nghe hiểu',
  GRAMMAR: 'Ngữ pháp',
}

export default function CourseReviewsTab({ course, role }: CourseReviewsTabProps) {
  const courseId = course.id
  const [weeks, setWeeks] = useState<CourseWeek[]>([])
  const [selectedPeriod, setSelectedPeriod] = useState<PeriodChoice>({ type: 'WEEK', index: 1, label: 'Tuần 1' })
  const [reviews, setReviews] = useState<CourseReview[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [editingReview, setEditingReview] = useState<CourseReview | null>(null)
  const [generatingAi, setGeneratingAi] = useState(false)
  const [saving, setSaving] = useState(false)

  // Load weeks to build period selector
  useEffect(() => {
    courseWeekService.list(courseId)
      .then((data: CourseWeek[]) => {
        setWeeks(data)
        if (data.length > 0) {
          setSelectedPeriod({ type: 'WEEK', index: data[0].weekNumber, label: `Tuần ${data[0].weekNumber}` })
        }
      })
      .catch(() => setWeeks([]))
  }, [courseId])

  // Load reviews whenever selected period changes
  const loadReviews = async () => {
    setLoading(true)
    setError('')
    try {
      const data = await courseReviewService.getCourseReviews(courseId, selectedPeriod.type, selectedPeriod.index)
      setReviews(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách nhận xét.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadReviews()
  }, [courseId, selectedPeriod.type, selectedPeriod.index])

  // Build list of period choices
  const periods: PeriodChoice[] = []
  weeks.forEach(w => {
    periods.push({ type: 'WEEK', index: w.weekNumber, label: `Tuần ${w.weekNumber}` })
    if (w.weekNumber % 4 === 0) {
      const blockNum = Math.floor(w.weekNumber / 4)
      periods.push({ type: 'BLOCK', index: blockNum, label: `Khối ${blockNum} (Tuần ${w.weekNumber - 3}–${w.weekNumber})` })
    }
  })
  periods.push({ type: 'FINAL', index: 1, label: 'Cuối khóa (Tổng kết)' })

  // Summary counts
  const pendingCount = reviews.filter(r => r.status === 'PENDING').length
  const draftCount = reviews.filter(r => r.status === 'DRAFT').length
  const publishedCount = reviews.filter(r => r.status === 'PUBLISHED').length
  const overdueCount = reviews.filter(r => r.overdue).length

  // Batch AI draft
  const handleBatchAiDraft = async () => {
    setGeneratingAi(true)
    setError('')
    try {
      const updated = await courseReviewService.generateAiDrafts(courseId, {
        periodType: selectedPeriod.type,
        periodIndex: selectedPeriod.index,
      })
      setReviews(updated)
      setNotice(`AI đã hoàn thành soạn nháp cho ${updated.length} học viên.`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI soạn nháp thất bại.')
    } finally {
      setGeneratingAi(false)
    }
  }

  // Single AI draft
  const handleSingleAiDraft = async (review: CourseReview) => {
    setGeneratingAi(true)
    setError('')
    try {
      const updatedList = await courseReviewService.generateAiDrafts(courseId, {
        periodType: review.periodType,
        periodIndex: review.periodIndex,
        studentIds: [review.studentId],
      })
      if (updatedList.length > 0) {
        setReviews(current => current.map(r => r.id === review.id ? updatedList[0] : r))
        setNotice(`Đã tạo bản nháp AI cho học viên ${review.studentName}.`)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI soạn nháp thất bại.')
    } finally {
      setGeneratingAi(false)
    }
  }

  // Publish review
  const handlePublish = async (review: CourseReview) => {
    if (!review.overallRating) {
      setError('Vui lòng chấm điểm tổng thể trước khi xuất bản.')
      return
    }
    if (!review.commentText || review.commentText.trim() === '') {
      setError('Vui lòng nhập lời nhận xét trước khi xuất bản.')
      return
    }

    setSaving(true)
    setError('')
    try {
      const saved = await courseReviewService.publishReview(courseId, review.id)
      setReviews(current => current.map(r => r.id === review.id ? saved : r))
      setNotice(`Đã xuất bản nhận xét cho học viên ${review.studentName}.`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể xuất bản nhận xét.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="cc-form-card cm-section cr-reviews-tab">
      <MessageComponent type="error" message={error} onClose={() => setError('')} />
      <MessageComponent type="success" message={notice} onClose={() => setNotice('')} />

      <div className="cr-tab-header">
        <div className="cr-title-wrap">
          <h2 className="cm-section-title">
            <Award size={18} /> Nhận xét định kỳ Pro Max
          </h2>
          <span className="cr-header-desc">
            Cam kết hoàn thành nhận xét trong vòng 3 ngày sau khi kết thúc kỳ. Tích hợp AI soạn nháp tự động.
          </span>
        </div>

        <div className="cr-header-actions">
          <Button
            variant="ghost"
            size="sm"
            icon={<RefreshCw size={14} />}
            loading={loading}
            onClick={() => void loadReviews()}
          >
            Làm mới
          </Button>
          {role === 'TEACHER' && reviews.some(r => r.status !== 'PUBLISHED') && (
            <Button
              variant="primary"
              size="sm"
              icon={<Sparkles size={14} />}
              loading={generatingAi}
              onClick={() => void handleBatchAiDraft()}
            >
              AI soạn nháp cả kỳ
            </Button>
          )}
        </div>
      </div>

      {/* Period selection pills */}
      <div className="cr-period-nav">
        {periods.map(p => {
          const active = selectedPeriod.type === p.type && selectedPeriod.index === p.index
          return (
            <button
              key={`${p.type}-${p.index}`}
              type="button"
              className={`cr-period-pill${active ? ' cr-period-pill--active' : ''}`}
              onClick={() => setSelectedPeriod(p)}
            >
              {p.label}
            </button>
          )
        })}
      </div>

      {/* Period Stats summary badges */}
      <div className="cr-stats-bar">
        <div className="cr-stat-item">
          <span className="cr-stat-label">Tổng học viên</span>
          <strong className="cr-stat-val">{reviews.length}</strong>
        </div>
        <div className="cr-stat-item">
          <span className="cr-stat-label">Chờ nhận xét</span>
          <strong className="cr-stat-val cr-stat-val--pending">{pendingCount}</strong>
        </div>
        <div className="cr-stat-item">
          <span className="cr-stat-label">Bản nháp</span>
          <strong className="cr-stat-val cr-stat-val--draft">{draftCount}</strong>
        </div>
        <div className="cr-stat-item">
          <span className="cr-stat-label">Đã xuất bản</span>
          <strong className="cr-stat-val cr-stat-val--published">{publishedCount}</strong>
        </div>
        {overdueCount > 0 && (
          <div className="cr-stat-item cr-stat-item--overdue">
            <span className="cr-stat-label">Quá hạn</span>
            <strong className="cr-stat-val cr-stat-val--overdue">{overdueCount}</strong>
          </div>
        )}
      </div>

      {/* Reviews list */}
      {loading && reviews.length === 0 ? (
        <p className="cm-muted">Đang tải danh sách nhận xét…</p>
      ) : reviews.length === 0 ? (
        <div className="sm-empty">
          <EmptyIllustration />
          <strong>Chưa có học viên nào cần nhận xét trong kỳ này</strong>
          <span>Kỳ học sẽ tự động tạo danh sách nhận xét khi đến ngày kết thúc.</span>
        </div>
      ) : (
        <div className="cr-review-list">
          {reviews.map(review => {
            const isPending = review.status === 'PENDING'
            const isDraft = review.status === 'DRAFT'
            const isPublished = review.status === 'PUBLISHED'

            return (
              <article key={review.id} className={`cr-review-card${review.overdue ? ' cr-review-card--overdue' : ''}`}>
                <div className="cr-card-top">
                  <div className="cr-student-info">
                    {review.studentAvatarUrl ? (
                      <img src={review.studentAvatarUrl} alt="" className="cr-student-avatar" />
                    ) : (
                      <div className="cr-student-avatar cr-student-avatar--placeholder">
                        <User size={16} />
                      </div>
                    )}
                    <div>
                      <h3 className="cr-student-name">{review.studentName}</h3>
                      <small className="cr-student-email">{review.studentEmail || 'Học viên Pro Max'}</small>
                    </div>
                  </div>

                  <div className="cr-card-status">
                    {review.overdue && (
                      <span className="cr-badge cr-badge--overdue">
                        <Clock size={12} /> Quá hạn
                      </span>
                    )}
                    {isPending && (
                      <span className="cr-badge cr-badge--pending">Chờ viết ({review.daysRemaining} ngày)</span>
                    )}
                    {isDraft && (
                      <span className="cr-badge cr-badge--draft">
                        {review.aiDraft && <Sparkles size={12} />} Bản nháp
                      </span>
                    )}
                    {isPublished && (
                      <span className="cr-badge cr-badge--published">
                        <CheckCircle2 size={12} /> Đã gửi
                      </span>
                    )}
                  </div>
                </div>

                {/* Rating display */}
                <div className="cr-rating-line">
                  <div className="cr-stars" title={`${review.overallRating ?? 0}/5 sao`}>
                    {[1, 2, 3, 4, 5].map(star => (
                      <Star
                        key={star}
                        size={15}
                        className={star <= (review.overallRating ?? 0) ? 'cr-star--filled' : 'cr-star--empty'}
                      />
                    ))}
                  </div>
                  {review.overallRating && <span className="cr-rating-val">{review.overallRating}.0</span>}

                  {review.skillRatings && (
                    <div className="cr-skill-tags">
                      {Object.entries(review.skillRatings).map(([k, v]) => (
                        <span key={k} className="cr-skill-tag">
                          {SKILL_LABELS[k] || k}: {v}★
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Comment preview */}
                {review.commentText ? (
                  <p className="cr-comment-preview">{review.commentText}</p>
                ) : (
                  <p className="cr-comment-preview cr-comment-preview--empty">
                    Chưa có nhận xét. Bấm &quot;Soạn nháp AI&quot; hoặc &quot;Chỉnh sửa&quot; để viết lời nhận xét.
                  </p>
                )}

                {/* Card footer actions */}
                <div className="cr-card-footer">
                  <div className="cr-footer-meta">
                    <span className="cr-due-date">
                      Hạn chót: {formatDate(review.dueAt.slice(0, 10))}
                    </span>
                    {review.publishedAt && (
                      <span className="cr-published-date">
                        Đã gửi lúc {formatDateTime(review.publishedAt)}
                      </span>
                    )}
                  </div>

                  {role === 'TEACHER' && (
                    <div className="cr-card-actions">
                      {!isPublished && (
                        <Button
                          variant="ghost"
                          size="sm"
                          icon={<Sparkles size={13} />}
                          loading={generatingAi}
                          onClick={() => void handleSingleAiDraft(review)}
                        >
                          Soạn nháp AI
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setEditingReview(review)}
                      >
                        {isPublished ? 'Xem lại' : 'Chỉnh sửa'}
                      </Button>
                      {!isPublished && (
                        <Button
                          variant="primary"
                          size="sm"
                          icon={<CheckCircle2 size={13} />}
                          loading={saving}
                          disabled={!review.overallRating || !review.commentText}
                          onClick={() => void handlePublish(review)}
                        >
                          Xuất bản
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}

      {/* Edit Review Modal */}
      {editingReview && (
        <EditReviewModal
          review={editingReview}
          readOnly={editingReview.status === 'PUBLISHED'}
          onClose={() => setEditingReview(null)}
          onSaved={updated => {
            setReviews(current => current.map(r => r.id === updated.id ? updated : r))
            setEditingReview(null)
            setNotice('Đã lưu nhận xét thành công.')
          }}
          onPublished={published => {
            setReviews(current => current.map(r => r.id === published.id ? published : r))
            setEditingReview(null)
            setNotice('Đã xuất bản nhận xét cho học viên.')
          }}
        />
      )}
    </section>
  )
}

interface EditReviewModalProps {
  review: CourseReview
  readOnly?: boolean
  onClose: () => void
  onSaved: (review: CourseReview) => void
  onPublished: (review: CourseReview) => void
}

function EditReviewModal({ review, readOnly = false, onClose, onSaved, onPublished }: EditReviewModalProps) {
  const [overallRating, setOverallRating] = useState<number>(review.overallRating ?? 4)
  const [skillRatings, setSkillRatings] = useState<Record<string, number>>(
    review.skillRatings ?? { VOCABULARY: 4, SPEAKING: 4, PRONUNCIATION: 4, READING: 4, LISTENING: 4, GRAMMAR: 4 }
  )
  const [commentText, setCommentText] = useState<string>(review.commentText ?? '')
  const [commentAudioUrl, setCommentAudioUrl] = useState<string>(review.commentAudioUrl ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const stats = review.statsSnapshot

  const handleSaveDraft = async () => {
    setBusy(true)
    setError('')
    try {
      const saved = await courseReviewService.saveReviewDraft(review.courseId, review.id, {
        overallRating,
        skillRatings,
        commentText: commentText.trim(),
        commentAudioUrl: commentAudioUrl.trim() || undefined,
      })
      onSaved(saved)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu bản nháp.')
    } finally {
      setBusy(false)
    }
  }

  const handlePublish = async () => {
    if (!commentText.trim()) {
      setError('Vui lòng nhập nội dung nhận xét trước khi gửi.')
      return
    }
    setBusy(true)
    setError('')
    try {
      // Save latest edits first
      await courseReviewService.saveReviewDraft(review.courseId, review.id, {
        overallRating,
        skillRatings,
        commentText: commentText.trim(),
        commentAudioUrl: commentAudioUrl.trim() || undefined,
      })
      // Then publish
      const published = await courseReviewService.publishReview(review.courseId, review.id)
      onPublished(published)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể xuất bản nhận xét.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      className="cc-modal-backdrop"
      role="presentation"
      onMouseDown={e => {
        if (e.target === e.currentTarget && !busy) onClose()
      }}
    >
      <section className="cc-modal cf-modal" role="dialog" aria-modal="true" aria-labelledby="cr-edit-title">
        <header className="cf-modal-header">
          <div>
            <h2 id="cr-edit-title">Nhận xét học viên: {review.studentName}</h2>
            <small className="cr-modal-subtitle">
              {review.courseName} · {review.periodType === 'WEEK' ? `Tuần ${review.periodIndex}` : review.periodType === 'BLOCK' ? `Khối ${review.periodIndex}` : 'Cuối khóa'}
            </small>
          </div>
          <button type="button" className="cc-modal-close" aria-label="Đóng" disabled={busy} onClick={onClose}>
            <X size={18} />
          </button>
        </header>

        <div className="cf-modal-body scroll-area scroll-area--vertical">
          <div className="cr-modal-content">
            <MessageComponent type="error" message={error} onClose={() => setError('')} />

            {/* Stats snapshot card */}
            {stats && (
              <div className="cr-modal-stats">
                <h4 className="cr-stats-title">Số liệu thực tế trong kỳ:</h4>
                <div className="cr-stats-grid">
                  <div><span>Tổng bài tập</span><strong>{stats.totalAssignments ?? 0}</strong></div>
                  <div><span>Đã hoàn thành</span><strong>{stats.submittedCount ?? 0}</strong></div>
                  <div><span>Nộp muộn</span><strong>{stats.lateCount ?? 0}</strong></div>
                  <div><span>Chưa nộp</span><strong>{stats.missingCount ?? 0}</strong></div>
                  <div><span>Điểm trung bình</span><strong>{stats.averageScore != null ? `${stats.averageScore}/100` : '—'}</strong></div>
                  <div><span>Số ngày học</span><strong>{stats.activeDays ?? 0} ngày</strong></div>
                </div>
              </div>
            )}

            {/* Overall Rating */}
            <div className="cr-field">
              <label className="cr-field-label">Điểm đánh giá tổng thể (1–5 sao):</label>
              <div className="cr-star-input">
                {[1, 2, 3, 4, 5].map(star => (
                  <button
                    key={star}
                    type="button"
                    disabled={readOnly}
                    aria-label={`Đánh giá tổng thể ${star} sao`}
                    className={`cr-star-btn${star <= overallRating ? ' cr-star-btn--active' : ''}`}
                    onClick={() => setOverallRating(star)}
                  >
                    <Star size={24} />
                  </button>
                ))}
                <span className="cr-star-rating-text">{overallRating} / 5 sao</span>
              </div>
            </div>

            {/* Skill Ratings breakdown */}
            <div className="cr-field">
              <label className="cr-field-label">Đánh giá theo từng kỹ năng:</label>
              <div className="cr-skills-matrix">
                {Object.keys(SKILL_LABELS).map(skillKey => {
                  const val = skillRatings[skillKey] ?? overallRating
                  return (
                    <div key={skillKey} className="cr-skill-row">
                      <span className="cr-skill-name">{SKILL_LABELS[skillKey]}</span>
                      <div className="cr-skill-stars">
                        {[1, 2, 3, 4, 5].map(s => (
                          <button
                            key={s}
                            type="button"
                            disabled={readOnly}
                            aria-label={`${SKILL_LABELS[skillKey]} ${s} sao`}
                            className={`cr-skill-star-btn${s <= val ? ' cr-skill-star-btn--active' : ''}`}
                            onClick={() => setSkillRatings(prev => ({ ...prev, [skillKey]: s }))}
                          >
                            <Star size={16} />
                          </button>
                        ))}
                        <small>{val}★</small>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Comment Text */}
            <div className="cr-field">
              <label className="cr-field-label" htmlFor="cr-comment-input">Lời nhận xét và định hướng phát triển:</label>
              <textarea
                id="cr-comment-input"
                rows={6}
                disabled={readOnly}
                className="cm-textarea cr-textarea"
                placeholder="Viết nhận xét chi tiết về thái độ, điểm mạnh và các điểm cần khắc phục..."
                value={commentText}
                onChange={e => setCommentText(e.target.value)}
              />
            </div>

            {/* Audio URL (Optional) */}
            <div className="cr-field">
              <label className="cr-field-label" htmlFor="cr-audio-url">Link file ghi âm nhận xét (tùy chọn):</label>
              <input
                id="cr-audio-url"
                type="url"
                disabled={readOnly}
                className="cm-input"
                placeholder="https://..."
                value={commentAudioUrl}
                onChange={e => setCommentAudioUrl(e.target.value)}
              />
            </div>
          </div>
        </div>

        <footer className="cc-modal-footer">
          <Button variant="secondary" disabled={busy} onClick={onClose}>Đóng</Button>
          {!readOnly && (
            <>
              <Button variant="outline" disabled={busy} loading={busy} onClick={() => void handleSaveDraft()}>
                Lưu nháp
              </Button>
              <Button variant="primary" disabled={busy} loading={busy} onClick={() => void handlePublish()}>
                Xuất bản cho học viên
              </Button>
            </>
          )}
        </footer>
      </section>
    </div>
  )
}
