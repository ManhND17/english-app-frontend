import { FormEvent, useCallback, useEffect, useState } from 'react'
import { Check, CheckCircle2, ClipboardCheck, RefreshCw, X, XCircle } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import Button from '../common/Button'
import Pagination from '../common/Pagination'
import ScrollArea from '../common/ScrollArea'
import { coursePlanLabel, courseStatusLabel } from '../courses/courseDisplay'
import { toast } from '../../lib/toast'
import { enrollmentService } from '../../services/enrollmentService'
import type { Course, EnrollmentRequest, EnrollmentRequestStatus } from '../../types'
import { formatDateTime } from '../../utils/format'
import { usePagination } from '../../hooks/usePagination'

export interface EnrollmentRequestPanelProps {
  courses: Course[]
  /** When inside a specific course (e.g. CourseDetail -> Học viên tab), locks the course filter to this id. */
  fixedCourseId?: number
  /** Optional initial course filter from URL query (?courseId=...). */
  initialCourseId?: number
  /** Fired right after an Admin approves a request so parent views (KPIs, enrolled list) stay fresh. */
  onApproved?: (courseId: number) => void
  /** Fired on any approve or reject so summary badges stay fresh. */
  onMutated?: () => void
  /** Reports the total PENDING elements whenever the PENDING list loads cleanly. */
  onPendingCountChange?: (count: number) => void
}

type StatusFilter = 'ALL' | EnrollmentRequestStatus

const STATUS_LABELS: Record<EnrollmentRequestStatus, string> = {
  PENDING: 'Chờ duyệt',
  WAITLISTED: 'Danh sách chờ',
  APPROVED: 'Đã duyệt',
  REJECTED: 'Từ chối',
  CANCELLED: 'Đã hủy',
}

const NOTE_MAX_LENGTH = 500

export default function EnrollmentRequestPanel({
  courses,
  fixedCourseId,
  initialCourseId,
  onApproved,
  onMutated,
  onPendingCountChange,
}: EnrollmentRequestPanelProps) {
  const navigate = useNavigate()
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('PENDING')
  const [selectedCourseId, setSelectedCourseId] = useState<number | ''>(fixedCourseId ?? initialCourseId ?? '')
  const { page, size, setPage, setSize } = usePagination({ defaultSize: 20 })
  const [items, setItems] = useState<EnrollmentRequest[]>([])
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState(0)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [approvingId, setApprovingId] = useState<number | null>(null)
  const [rejecting, setRejecting] = useState<EnrollmentRequest | null>(null)

  useEffect(() => {
    if (fixedCourseId != null) {
      setSelectedCourseId(fixedCourseId)
      setPage(0)
    }
  }, [fixedCourseId])

  useEffect(() => {
    if (fixedCourseId == null && initialCourseId != null) {
      setSelectedCourseId(initialCourseId)
      setPage(0)
    }
  }, [fixedCourseId, initialCourseId])

  const effectiveCourseId = fixedCourseId ?? (selectedCourseId !== '' ? selectedCourseId : undefined)

  const load = useCallback(async () => {
    setLoading(true)
    setLoadError('')
    try {
      const res = await enrollmentService.listForAdmin({
        status: statusFilter === 'ALL' ? undefined : statusFilter,
        courseId: effectiveCourseId,
        page,
        size,
      })
      setItems(res.content || [])
      setTotalPages(res.totalPages || 0)
      setTotalElements(res.totalElements || 0)
      if (statusFilter === 'PENDING') {
        onPendingCountChange?.(res.totalElements || 0)
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Không thể tải danh sách yêu cầu vào khóa học.')
    } finally {
      setLoading(false)
    }
  }, [effectiveCourseId, onPendingCountChange, page, size, statusFilter])

  useEffect(() => {
    void load()
  }, [load])

  const handleApprove = async (item: EnrollmentRequest) => {
    setApprovingId(item.id)
    try {
      await enrollmentService.approve(item.id)
      toast.success(`Đã duyệt ${item.studentName} vào khóa học "${item.courseName}".`)
      onApproved?.(item.courseId)
      onMutated?.()
      if (items.length === 1 && page > 0) {
        setPage(page - 1)
      } else {
        await load()
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể phê duyệt yêu cầu.')
      await load()
    } finally {
      setApprovingId(null)
    }
  }

  const colCount = fixedCourseId != null ? 5 : 6

  return (
    <div className="er-panel">
      <div className="sm-list-toolbar">
        <div className="sm-toolbar-filters">
          <select
            className="cm-select"
            aria-label="Lọc theo trạng thái yêu cầu"
            value={statusFilter}
            onChange={event => {
              setStatusFilter(event.target.value as StatusFilter)
              setPage(0)
            }}
          >
            <option value="PENDING">Chờ duyệt</option>
            <option value="WAITLISTED">Danh sách chờ (Waitlist)</option>
            <option value="APPROVED">Đã duyệt</option>
            <option value="REJECTED">Đã từ chối</option>
            <option value="CANCELLED">Đã hủy</option>
            <option value="ALL">Tất cả trạng thái</option>
          </select>

          {fixedCourseId == null && (
            <select
              className="cm-select er-course-filter"
              aria-label="Lọc theo khóa học"
              value={selectedCourseId}
              onChange={event => {
                const raw = event.target.value
                setSelectedCourseId(raw ? Number(raw) : '')
                setPage(0)
              }}
            >
              <option value="">Mọi khóa học</option>
              {courses.map(course => (
                <option key={course.id} value={course.id}>
                  {course.name}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="sm-list-actions">
          <Button
            variant="outline"
            size="icon"
            title="Làm mới"
            aria-label="Làm mới danh sách yêu cầu"
            disabled={loading}
            onClick={() => void load()}
          >
            <RefreshCw size={15} className={loading ? 'cm-spin' : ''} />
          </Button>
        </div>
      </div>

      {loadError && (
        <div className="er-inline-error" role="alert">
          {loadError}
        </div>
      )}

      <ScrollArea direction="horizontal" className="sm-table-wrap">
        <table className="sm-table sm-student-table er-table">
          <thead>
            <tr>
              <th>Học viên</th>
              {fixedCourseId == null && <th>Khóa học yêu cầu</th>}
              <th>Lời nhắn</th>
              <th>Thời gian</th>
              <th>Trạng thái</th>
              <th className="er-col-actions">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {loading && items.length === 0 ? (
              Array.from({ length: 4 }, (_, idx) => (
                <tr key={idx} className="cm-skeleton-row">
                  <td><span className="cm-sk cm-sk-teacher" /></td>
                  {fixedCourseId == null && <td><span className="cm-sk cm-sk-text" /></td>}
                  <td><span className="cm-sk cm-sk-text" /></td>
                  <td><span className="cm-sk cm-sk-date" /></td>
                  <td><span className="cm-sk cm-sk-badge" /></td>
                  <td><span className="cm-sk cm-sk-actions" /></td>
                </tr>
              ))
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={colCount}>
                  <div className="sm-empty">
                    <ClipboardCheck size={32} />
                    <strong>
                      {statusFilter === 'PENDING'
                        ? 'Không có yêu cầu nào đang chờ duyệt'
                        : 'Chưa có yêu cầu phù hợp'}
                    </strong>
                    <span>
                      {statusFilter === 'PENDING'
                        ? 'Yêu cầu xin vào khóa học mới của học viên sẽ xuất hiện tại đây.'
                        : 'Thử đổi bộ lọc trạng thái hoặc khóa học để xem thêm.'}
                    </span>
                  </div>
                </td>
              </tr>
            ) : (
              items.map(item => {
                const isFull = item.courseSeatsLeft === 0
                const isActionable = item.status === 'PENDING' || item.status === 'WAITLISTED'
                const busyThis = approvingId === item.id
                return (
                  <tr key={item.id} className="sm-row">
                    <td>
                      <div className="er-student-cell">
                        <span className="sm-avatar" aria-hidden="true">
                          {item.studentName.trim().charAt(0).toUpperCase() || 'H'}
                        </span>
                        <div className="sm-student-meta">
                          <strong>{item.studentName}</strong>
                          <span>{item.studentEmail}</span>
                          <div className="er-tags">
                            <span className="er-tag er-tag--plan">
                              {coursePlanLabel(item.studentCurrentPlan)}
                            </span>
                            {item.studentCefrLevel && (
                              <span className="er-tag er-tag--cefr">CEFR {item.studentCefrLevel}</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>

                    {fixedCourseId == null && (
                      <td>
                        <div className="er-course-cell">
                          <button
                            type="button"
                            className="er-course-link"
                            onClick={() => navigate(`/courses/${item.courseId}/students`)}
                          >
                            {item.courseName}
                          </button>
                          <div className="er-tags">
                            <span className="er-tag">Khóa học {coursePlanLabel(item.courseRequiredPlan)}</span>
                            {item.courseCefrTarget && (
                              <span className="er-tag er-tag--cefr">{item.courseCefrTarget}</span>
                            )}
                            {item.courseStatus && (
                              <span className="er-tag">{courseStatusLabel(item.courseStatus)}</span>
                            )}
                            <span className={`er-tag ${isFull ? 'er-tag--danger' : 'er-tag--seats'}`}>
                              {isFull
                                ? 'Hết chỗ'
                                : `Còn ${item.courseSeatsLeft ?? 0}/${item.courseMaxStudents ?? 0} chỗ`}
                            </span>
                          </div>
                        </div>
                      </td>
                    )}

                    <td className="er-message-cell">
                      {item.message ? (
                        <p className="er-message-text">{item.message}</p>
                      ) : (
                        <span className="er-muted">—</span>
                      )}
                    </td>

                    <td className="sm-student-date">
                      <div>Gửi: {formatDateTime(item.createdAt)}</div>
                      {item.decidedAt && (
                        <div className="er-decided-meta">
                          Xử lý: {formatDateTime(item.decidedAt)}
                          {item.decidedByName ? ` · ${item.decidedByName}` : ''}
                        </div>
                      )}
                    </td>

                    <td>
                      <div className="er-status-cell">
                        <span className={`er-status er-status--${item.status.toLowerCase()}`}>
                          <i aria-hidden="true" />
                          {STATUS_LABELS[item.status]}
                        </span>
                        {item.decisionNote && (
                          <p className="er-decision-note">{item.decisionNote}</p>
                        )}
                      </div>
                    </td>

                    <td className="er-col-actions">
                      {isActionable ? (
                        <div className="er-row-actions">
                          <Button
                            variant="primary"
                            size="sm"
                            icon={<Check size={14} />}
                            loading={busyThis}
                            loadingText="Đang duyệt…"
                            disabled={approvingId !== null}
                            onClick={() => void handleApprove(item)}
                          >
                            Duyệt
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            icon={<XCircle size={14} />}
                            disabled={approvingId !== null}
                            onClick={() => setRejecting(item)}
                          >
                            Từ chối
                          </Button>
                        </div>
                      ) : (
                        <span className="er-muted">Đã xử lý</span>
                      )}
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </ScrollArea>

      {totalElements > 0 && (
        <Pagination
          page={page}
          totalPages={totalPages}
          totalElements={totalElements}
          itemName="yêu cầu"
          loading={loading}
          size={size}
          onPageChange={setPage}
          onSizeChange={next => {
            setSize(next)
            setPage(0)
          }}
        />
      )}

      {rejecting && (
        <RejectModal
          request={rejecting}
          onClose={() => setRejecting(null)}
          onRejected={() => {
            setRejecting(null)
            toast.success(`Đã từ chối yêu cầu của ${rejecting.studentName}.`)
            onMutated?.()
            if (items.length === 1 && page > 0) {
              setPage(page - 1)
            } else {
              void load()
            }
          }}
        />
      )}
    </div>
  )
}

interface RejectModalProps {
  request: EnrollmentRequest
  onClose: () => void
  onRejected: () => void
}

function RejectModal({ request, onClose, onRejected }: RejectModalProps) {
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !saving) onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose, saving])

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const trimmed = note.trim()
    if (!trimmed) {
      setError('Vui lòng nhập lý do từ chối.')
      return
    }
    setSaving(true)
    setError('')
    try {
      await enrollmentService.reject(request.id, trimmed)
      onRejected()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể từ chối yêu cầu.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      className="cc-modal-backdrop"
      role="presentation"
      onMouseDown={event => {
        if (event.target === event.currentTarget && !saving) onClose()
      }}
    >
      <section className="cc-modal cf-modal sb-modal sb-modal--small" role="dialog" aria-modal="true" aria-labelledby="er-reject-title">
        <header className="cf-modal-header">
          <h2 id="er-reject-title">Từ chối yêu cầu vào khóa học</h2>
          <button type="button" className="cc-modal-close" aria-label="Đóng" disabled={saving} onClick={onClose}>
            <X size={18} />
          </button>
        </header>
        <form onSubmit={submit}>
          <div className="cf-modal-body cf-form scroll-area scroll-area--vertical">
            <div className="er-reject-summary cf-span-2">
              <strong>{request.studentName}</strong>
              <span>Khóa học: {request.courseName}</span>
            </div>
            <div className="cf-field cf-span-2">
              <label htmlFor="er-reject-note">Lý do từ chối <span className="cf-required">*</span></label>
              <textarea
                id="er-reject-note"
                className="cf-input cf-textarea"
                value={note}
                autoFocus
                disabled={saving}
                maxLength={NOTE_MAX_LENGTH}
                placeholder="Ví dụ: Khóa học sắp khai giảng với trình độ B2, bạn có thể chọn khóa học B1 phù hợp hơn."
                onChange={event => {
                  setNote(event.target.value)
                  if (error) setError('')
                }}
              />
              <span className="cf-counter">{note.trim().length}/{NOTE_MAX_LENGTH}</span>
            </div>
            {error && <div className="cc-modal-error cf-span-2" role="alert">{error}</div>}
          </div>
          <footer className="cc-modal-footer">
            <Button type="button" variant="secondary" disabled={saving} onClick={onClose}>Hủy</Button>
            <Button type="submit" variant="danger" icon={<CheckCircle2 size={15} />} loading={saving} loadingText="Đang xử lý…">
              Xác nhận từ chối
            </Button>
          </footer>
        </form>
      </section>
    </div>
  )
}

