import { useEffect, useMemo, useRef, useState } from 'react'
import { AlertCircle, Info, Search, X } from 'lucide-react'
import Button from '../common/Button'
import EmptyIllustration from '../common/EmptyIllustration'
import PanelSkeleton from '../teacher-overview/PanelSkeleton'
import { getLiveAttendances, updateLiveAttendance } from '../../services/liveSessionService'
import type { LiveAttendanceResponse, LiveAttendanceStatus, UpdateLiveAttendancePayload } from '../../types'
import { formatDate } from '../../utils/format'
import LiveAttendanceRow, { ATTENDANCE_STATUSES } from './LiveAttendanceRow'

interface LiveAttendanceModalProps {
  courseId: number
  activityId: number
  activityTitle: string
  onClose: () => void
}

type Filter = LiveAttendanceStatus | 'ALL'

const SEARCH_FROM_STUDENTS = 8

const timeOf = (iso: string) => new Date(iso).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })

const sessionText = ({ exactStartsAt, exactEndsAt }: LiveAttendanceResponse) =>
  exactStartsAt ? `${formatDate(exactStartsAt)}, ${timeOf(exactStartsAt)}${exactEndsAt ? ` – ${timeOf(exactEndsAt)}` : ''}` : ''

export function LiveAttendanceModal({ courseId, activityId, activityTitle, onClose }: Readonly<LiveAttendanceModalProps>) {
  const [data, setData] = useState<LiveAttendanceResponse | null>(null)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState<Filter>('ALL')
  const [search, setSearch] = useState('')
  const [savingIds, setSavingIds] = useState<number[]>([])
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    let cancelled = false
    setData(null)
    setError('')
    getLiveAttendances(courseId, activityId)
      .then(result => { if (!cancelled) setData(result) })
      .catch(err => { if (!cancelled) setError(err instanceof Error ? err.message : 'Không thể tải danh sách điểm danh.') })
    return () => { cancelled = true }
  }, [courseId, activityId])

  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    closeRef.current?.focus()
    return () => opener?.focus()
  }, [])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const save = async (studentId: number, payload: UpdateLiveAttendancePayload) => {
    setSavingIds(current => [...current, studentId])
    setError('')
    try {
      const updated = await updateLiveAttendance(courseId, activityId, studentId, payload)
      setData(current => current && ({
        ...current,
        students: current.students.map(student => (student.studentId === studentId ? updated : student)),
      }))
      return true
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu điểm danh.')
      return false
    } finally {
      setSavingIds(current => current.filter(id => id !== studentId))
    }
  }

  const students = useMemo(() => data?.students ?? [], [data])
  const visible = useMemo(() => {
    const keyword = search.trim().toLowerCase()
    return students.filter(student => (filter === 'ALL' || student.status === filter)
      && (!keyword || student.studentName.toLowerCase().includes(keyword) || student.email.toLowerCase().includes(keyword)))
  }, [students, filter, search])

  const filters: Array<{ value: Filter; label: string; tone: string; count: number }> = [
    { value: 'ALL', label: 'Tất cả', tone: 'all', count: students.length },
    ...ATTENDANCE_STATUSES.map(status => ({ ...status, count: students.filter(student => student.status === status.value).length })),
  ]
  const notStarted = Boolean(data?.exactStartsAt) && new Date(data?.exactStartsAt ?? 0) > new Date()

  return (
    <div className="cc-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}>
      <section className="cc-modal cf-modal live-att-modal" role="dialog" aria-modal="true" aria-labelledby="live-att-title">
        <header className="cf-modal-header">
          <div className="live-att-heading">
            <h2 id="live-att-title">Điểm danh</h2>
            <p>{[activityTitle, data && sessionText(data)].filter(Boolean).join(' · ')}</p>
          </div>
          <button ref={closeRef} type="button" className="cc-modal-close" onClick={onClose} aria-label="Đóng"><X size={18} /></button>
        </header>

        {error && <div className="cc-modal-error att-alert" role="alert"><AlertCircle size={16} aria-hidden="true" /><span>{error}</span></div>}

        {students.length > 0 && (
          <div className="att-toolbar">
            <div className="att-filters" role="group" aria-label="Lọc theo trạng thái">
              {filters.map(item => (
                <button key={item.value} type="button" className={`att-filter att-filter--${item.tone}`} aria-pressed={filter === item.value}
                  onClick={() => setFilter(item.value)}>
                  {item.label} <b>{item.count}</b>
                </button>
              ))}
            </div>
            {students.length > SEARCH_FROM_STUDENTS && (
              <label className="sm-search-wrap">
                <Search size={15} />
                <input value={search} placeholder="Tìm học viên..." aria-label="Tìm học viên" onChange={event => setSearch(event.target.value)} />
              </label>
            )}
          </div>
        )}

        <div className="att-body scroll-area scroll-area--vertical">
          {!data && !error && <PanelSkeleton rows={5} tall />}
          {data && students.length === 0 && (
            <div className="att-empty"><EmptyIllustration /><p>Khóa học chưa có học viên đang học.</p></div>
          )}
          {notStarted && students.length > 0 && (
            <p className="att-hint"><Info size={15} aria-hidden="true" />Buổi học chưa bắt đầu nên học viên đang tạm tính là vắng.</p>
          )}
          {students.length > 0 && visible.length === 0 && <p className="att-none">Không có học viên phù hợp.</p>}
          <ul className="att-list">
            {visible.map(student => (
              <LiveAttendanceRow
                key={student.studentId}
                student={student}
                endsAt={data?.exactEndsAt}
                saving={savingIds.includes(student.studentId)}
                onStatusChange={status => void save(student.studentId, { status })}
                onNoteSave={note => save(student.studentId, { status: student.status, note })}
              />
            ))}
          </ul>
        </div>

        <footer className="cc-modal-footer att-footer">
          <span>Thay đổi được lưu ngay khi chọn.</span>
          <Button variant="secondary" onClick={onClose}>Đóng</Button>
        </footer>
      </section>
    </div>
  )
}
