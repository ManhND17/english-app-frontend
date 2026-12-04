import { useEffect, useState } from 'react'
import { CheckCircle2, Clock, X, AlertCircle, Edit2, Save } from 'lucide-react'
import { Button } from '../common/Button'
import { getLiveAttendances, updateLiveAttendance } from '../../services/liveSessionService'
import type { LiveAttendanceResponse, LiveAttendanceStatus, StudentLiveAttendance } from '../../types'

interface LiveAttendanceModalProps {
  courseId: number
  activityId: number
  activityTitle: string
  onClose: () => void
}

const STATUS_LABELS: Record<LiveAttendanceStatus, { label: string; className: string }> = {
  ON_TIME: { label: 'Đúng giờ', className: 'att-badge att-badge--on-time' },
  LATE: { label: 'Đi muộn', className: 'att-badge att-badge--late' },
  ABSENT: { label: 'Vắng mặt', className: 'att-badge att-badge--absent' },
  EXCUSED: { label: 'Có phép', className: 'att-badge att-badge--excused' },
}

export function LiveAttendanceModal({ courseId, activityId, activityTitle, onClose }: LiveAttendanceModalProps) {
  const [data, setData] = useState<LiveAttendanceResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [editingStudentId, setEditingStudentId] = useState<number | null>(null)
  const [editStatus, setEditStatus] = useState<LiveAttendanceStatus>('ON_TIME')
  const [editNote, setEditNote] = useState('')
  const [savingStudentId, setSavingStudentId] = useState<number | null>(null)

  useEffect(() => {
    let active = true
    async function load() {
      setLoading(true)
      setError(null)
      try {
        const res = await getLiveAttendances(courseId, activityId)
        if (active) setData(res)
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Không thể tải danh sách điểm danh')
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [courseId, activityId])

  function startEdit(student: StudentLiveAttendance) {
    setEditingStudentId(student.studentId)
    setEditStatus(student.status)
    setEditNote(student.note || '')
  }

  async function handleSaveAttendance(studentId: number) {
    setSavingStudentId(studentId)
    try {
      const updated = await updateLiveAttendance(courseId, activityId, studentId, {
        status: editStatus,
        note: editNote.trim() || undefined,
      })
      setData(prev => {
        if (!prev) return null
        const updatedList = prev.students.map(s => (s.studentId === studentId ? updated : s))
        const attended = updatedList.filter(s => s.status === 'ON_TIME' || s.status === 'LATE').length
        const late = updatedList.filter(s => s.status === 'LATE').length
        const absent = updatedList.filter(s => s.status === 'ABSENT').length
        return {
          ...prev,
          attendedCount: attended,
          lateCount: late,
          absentCount: absent,
          students: updatedList,
        }
      })
      setEditingStudentId(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu thay đổi')
    } finally {
      setSavingStudentId(null)
    }
  }

  function formatTime(isoStr?: string | null) {
    if (!isoStr) return '—'
    const d = new Date(isoStr)
    return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
  }

  return (
    <div className="cc-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}>
      <section className="cc-modal cf-modal live-att-modal" role="dialog" aria-modal="true" aria-labelledby="live-att-title">
        <header className="cf-modal-header">
          <div className="live-att-heading">
            <h2 id="live-att-title">Điểm danh học trực tuyến</h2>
            {activityTitle && <p>{activityTitle}</p>}
          </div>
          <button type="button" className="cc-modal-close" onClick={onClose} aria-label="Đóng">
            <X size={18} />
          </button>
        </header>

        <div className="cf-modal-body scroll-area scroll-area--vertical">

        {loading ? (
          <div className="live-att-loading">
            <Clock className="live-att-spin" size={24} />
            <p>Đang tải dữ liệu điểm danh…</p>
          </div>
        ) : error ? (
          <div className="cc-modal-error" role="alert">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        ) : data ? (
          <div className="live-att-container">
            <div className="live-att-stats-bar">
              <div className="live-att-stat-item">
                <span className="live-att-stat-label">Sĩ số khóa học</span>
                <span className="live-att-stat-value">{data.totalStudents}</span>
              </div>
              <div className="live-att-stat-item live-att-stat-item--green">
                <span className="live-att-stat-label">Có mặt</span>
                <span className="live-att-stat-value">{data.attendedCount}</span>
              </div>
              <div className="live-att-stat-item live-att-stat-item--orange">
                <span className="live-att-stat-label">Vào muộn</span>
                <span className="live-att-stat-value">{data.lateCount}</span>
              </div>
              <div className="live-att-stat-item live-att-stat-item--red">
                <span className="live-att-stat-label">Vắng mặt</span>
                <span className="live-att-stat-value">{data.absentCount}</span>
              </div>
            </div>

            <div className="live-att-table-wrapper">
              <table className="live-att-table">
                <thead>
                  <tr>
                    <th>Học viên</th>
                    <th>Trạng thái</th>
                    <th>Giờ vào</th>
                    <th>Thời lượng</th>
                    <th>Ghi chú</th>
                    <th className="live-att-th--action">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {data.students.map(student => {
                    const isEditing = editingStudentId === student.studentId
                    const badgeInfo = STATUS_LABELS[student.status] || STATUS_LABELS.ABSENT
                    return (
                      <tr key={student.studentId} className={isEditing ? 'live-att-row--editing' : ''}>
                        <td>
                          <div className="live-att-student-cell">
                            {student.avatarUrl ? (
                              <img src={student.avatarUrl} alt="" className="live-att-avatar" />
                            ) : (
                              <div className="live-att-avatar-placeholder">
                                {student.studentName.charAt(0).toUpperCase()}
                              </div>
                            )}
                            <div>
                              <div className="live-att-student-name">{student.studentName}</div>
                              <div className="live-att-student-email">{student.email}</div>
                            </div>
                          </div>
                        </td>
                        <td>
                          {isEditing ? (
                            <select
                              className="cf-input live-att-input"
                              value={editStatus}
                              disabled={savingStudentId === student.studentId}
                              onChange={e => setEditStatus(e.target.value as LiveAttendanceStatus)}
                            >
                              <option value="ON_TIME">Đúng giờ</option>
                              <option value="LATE">Đi muộn</option>
                              <option value="ABSENT">Vắng mặt</option>
                              <option value="EXCUSED">Có phép</option>
                            </select>
                          ) : (
                            <span className={badgeInfo.className}>{badgeInfo.label}</span>
                          )}
                        </td>
                        <td>{formatTime(student.joinedAt)}</td>
                        <td>{student.studyMinutes > 0 ? `${student.studyMinutes} phút` : '—'}</td>
                        <td>
                          {isEditing ? (
                            <input
                              type="text"
                              className="cf-input live-att-input"
                              value={editNote}
                              placeholder="Lý do hoặc ghi chú…"
                              disabled={savingStudentId === student.studentId}
                              onChange={e => setEditNote(e.target.value)}
                            />
                          ) : (
                            <span className="live-att-note-text">{student.note || '—'}</span>
                          )}
                        </td>
                        <td className="live-att-td--action">
                          {isEditing ? (
                            <div className="live-att-action-buttons">
                              <Button
                                variant="primary"
                                size="sm"
                                icon={<Save size={14} />}
                                loading={savingStudentId === student.studentId}
                                onClick={() => handleSaveAttendance(student.studentId)}
                              >
                                Lưu
                              </Button>
                              <Button
                                variant="secondary"
                                size="sm"
                                disabled={savingStudentId === student.studentId}
                                onClick={() => setEditingStudentId(null)}
                              >
                                Hủy
                              </Button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              className="live-att-edit-btn"
                              title="Chỉnh sửa điểm danh"
                              aria-label={`Chỉnh sửa điểm danh của ${student.studentName}`}
                              onClick={() => startEdit(student)}
                            >
                              <Edit2 size={14} />
                            </button>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}
        </div>

        <footer className="cc-modal-footer">
          <Button variant="secondary" onClick={onClose}>
            Đóng
          </Button>
        </footer>
      </section>
    </div>
  )
}
