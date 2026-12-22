import { useState, type KeyboardEvent } from 'react'
import { MessageSquarePlus, Pencil } from 'lucide-react'
import type { LiveAttendanceStatus, StudentLiveAttendance } from '../../types'

export const ATTENDANCE_STATUSES: Array<{ value: LiveAttendanceStatus; label: string; tone: string }> = [
  { value: 'ON_TIME', label: 'Đúng giờ', tone: 'ok' },
  { value: 'LATE', label: 'Muộn', tone: 'late' },
  { value: 'ABSENT', label: 'Vắng', tone: 'absent' },
  { value: 'EXCUSED', label: 'Có phép', tone: 'excused' },
]

interface Props {
  student: StudentLiveAttendance
  endsAt?: string | null
  saving: boolean
  onStatusChange: (status: LiveAttendanceStatus) => void
  /** Resolves to whether the note was saved, so a failed save keeps what was typed. */
  onNoteSave: (note: string) => Promise<boolean>
}

/** Marking by hand stores the moment of marking as the join time, so a time after the session is not a real one. */
function joinText({ status, joinedAt, studyMinutes }: StudentLiveAttendance, endsAt?: string | null) {
  const present = status === 'ON_TIME' || status === 'LATE'
  if (!present || !joinedAt || (endsAt && new Date(joinedAt) > new Date(endsAt))) return null
  const time = new Date(joinedAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
  return `Vào lúc ${time}${studyMinutes > 0 ? ` · ${studyMinutes} phút` : ''}`
}

export default function LiveAttendanceRow({ student, endsAt, saving, onStatusChange, onNoteSave }: Readonly<Props>) {
  const [draft, setDraft] = useState<string | null>(null)

  const saveNote = async () => {
    if (draft === null) return
    if (draft.trim() === (student.note ?? '') || await onNoteSave(draft.trim())) setDraft(null)
  }

  const onNoteKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') void saveNote()
    if (event.key === 'Escape') {
      event.stopPropagation()
      setDraft(null)
    }
  }

  return (
    <li className="att-row" aria-busy={saving}>
      {student.avatarUrl
        ? <img src={student.avatarUrl} alt="" className="att-avatar" />
        : <span className="att-avatar" aria-hidden="true">{student.studentName.charAt(0).toUpperCase()}</span>}

      <div className="att-student">
        <b>{student.studentName}</b>
        <small>{joinText(student, endsAt) ?? student.email}</small>
      </div>

      <div className="att-options" role="group" aria-label={`Điểm danh ${student.studentName}`}>
        {ATTENDANCE_STATUSES.map(option => (
          <button key={option.value} type="button" className={`att-option att-option--${option.tone}`} disabled={saving}
            aria-pressed={student.status === option.value}
            onClick={() => { if (student.status !== option.value) onStatusChange(option.value) }}>
            {option.label}
          </button>
        ))}
      </div>

      <div className="att-note">
        {draft === null ? (
          <button type="button" className="att-note-btn" disabled={saving} onClick={() => setDraft(student.note ?? '')}>
            {student.note ? <Pencil size={13} aria-hidden="true" /> : <MessageSquarePlus size={13} aria-hidden="true" />}
            <span>{student.note || 'Thêm ghi chú'}</span>
          </button>
        ) : (
          <input autoFocus className="cf-input" value={draft} maxLength={255} disabled={saving} placeholder="Nhập ghi chú rồi nhấn Enter"
            aria-label={`Ghi chú cho ${student.studentName}`} onChange={event => setDraft(event.target.value)}
            onKeyDown={onNoteKeyDown} onBlur={() => void saveNote()} />
        )}
      </div>
    </li>
  )
}
