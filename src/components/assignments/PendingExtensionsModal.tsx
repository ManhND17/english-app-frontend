import { useEffect, useState } from 'react'
import { Check, Clock, UserX, X } from 'lucide-react'
import Button from '../common/Button'
import { assignmentService } from '../../services/assignmentService'
import type { AssignmentExtension } from '../../types'
import { formatDateTime } from '../../utils/format'
import { toast } from '../../lib/toast'

export interface PendingExtensionsModalProps {
  courseId: number
  assignmentId?: number
  onClose: () => void
  onResolved: () => void
}

export default function PendingExtensionsModal({
  courseId,
  assignmentId,
  onClose,
  onResolved,
}: PendingExtensionsModalProps) {
  const [extensions, setExtensions] = useState<AssignmentExtension[]>([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<number | null>(null)
  const [rejectingId, setRejectingId] = useState<number | null>(null)
  const [rejectNote, setRejectNote] = useState('')
  const [error, setError] = useState('')

  const loadRequests = async () => {
    setLoading(true)
    setError('')
    try {
      const response = await assignmentService.listExtensions(courseId, {
        assignmentId: assignmentId || undefined,
        status: 'REQUESTED',
        size: 50,
      })
      setExtensions(response.content || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách yêu cầu gia hạn.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadRequests()
  }, [courseId, assignmentId])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !busyId) onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose, busyId])

  const approve = async (ext: AssignmentExtension) => {
    setBusyId(ext.id)
    try {
      await assignmentService.approveExtension(courseId, ext.id)
      toast.success(`Đã duyệt gia hạn cho ${ext.studentName || 'học viên'}.`)
      setExtensions(current => current.filter(item => item.id !== ext.id))
      onResolved()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể duyệt yêu cầu gia hạn.')
    } finally {
      setBusyId(null)
    }
  }

  const reject = async (ext: AssignmentExtension) => {
    setBusyId(ext.id)
    try {
      await assignmentService.rejectExtension(courseId, ext.id, { note: rejectNote.trim() || undefined })
      toast.success(`Đã từ chối yêu cầu gia hạn của ${ext.studentName || 'học viên'}.`)
      setExtensions(current => current.filter(item => item.id !== ext.id))
      setRejectingId(null)
      setRejectNote('')
      onResolved()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể từ chối yêu cầu gia hạn.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="cc-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget && !busyId) onClose() }}>
      <section className="cc-modal cf-modal as-grade-modal" role="dialog" aria-modal="true" aria-labelledby="extensions-modal-title">
        <header className="cf-modal-header">
          <div className="as-grade-heading">
            <h2 id="extensions-modal-title">Yêu cầu xin gia hạn nộp bài</h2>
            <span>Duyệt hoặc từ chối các yêu cầu xin lùi hạn từ học viên</span>
          </div>
          <button type="button" className="cc-modal-close" aria-label="Đóng" disabled={Boolean(busyId)} onClick={onClose}>
            <X size={18} />
          </button>
        </header>

        <div className="cf-modal-body scroll-area scroll-area--vertical">
          {error && <div className="cc-modal-error" role="alert">{error}</div>}

          {loading ? (
            <div className="cc-loading">Đang tải danh sách yêu cầu…</div>
          ) : extensions.length === 0 ? (
            <div className="sm-empty">
              <Clock size={32} />
              <strong>Không có yêu cầu xin gia hạn nào đang chờ</strong>
              <span>Khi học viên gửi đơn xin gia hạn trước hạn nộp, yêu cầu sẽ xuất hiện tại đây.</span>
            </div>
          ) : (
            <div className="as-extensions-list">
              {extensions.map(ext => (
                <div key={ext.id} className="as-extension-card">
                  <div className="as-extension-head">
                    <div>
                      <strong>{ext.studentName || `Học viên #${ext.studentId}`}</strong>
                      <span className="cf-subtext"> · {ext.assignmentTitle || 'Bài tập'}</span>
                    </div>
                    <span className="as-badge as-badge--late">Chờ duyệt</span>
                  </div>

                  <div className="as-extension-details">
                    <div>Hạn xin lùi tới: <strong>{formatDateTime(ext.requestedDeadline)}</strong></div>
                    <div>Gửi lúc: {formatDateTime(ext.createdAt)}</div>
                    {ext.reason && <div className="as-extension-reason">Lý do: &ldquo;{ext.reason}&rdquo;</div>}
                  </div>

                  {rejectingId === ext.id ? (
                    <div className="as-reject-form">
                      <input
                        type="text"
                        className="cf-input"
                        placeholder="Nhập lý do từ chối (tùy chọn)…"
                        value={rejectNote}
                        disabled={busyId === ext.id}
                        autoFocus
                        onChange={e => setRejectNote(e.target.value)}
                      />
                      <div className="as-action-btns">
                        <Button
                          variant="danger"
                          size="sm"
                          loading={busyId === ext.id}
                          onClick={() => void reject(ext)}
                        >
                          Xác nhận từ chối
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={busyId === ext.id}
                          onClick={() => { setRejectingId(null); setRejectNote('') }}
                        >
                          Hủy
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="as-extension-actions">
                      <Button
                        variant="primary"
                        size="sm"
                        icon={<Check size={14} />}
                        loading={busyId === ext.id}
                        disabled={Boolean(busyId)}
                        onClick={() => void approve(ext)}
                      >
                        Phê duyệt
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        icon={<X size={14} />}
                        disabled={Boolean(busyId)}
                        onClick={() => { setRejectingId(ext.id); setRejectNote('') }}
                      >
                        Từ chối
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <footer className="cc-modal-footer">
          <Button variant="secondary" disabled={Boolean(busyId)} onClick={onClose}>
            Đóng
          </Button>
        </footer>
      </section>
    </div>
  )
}

