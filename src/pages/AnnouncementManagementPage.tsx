import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react'
import { BellRing, CheckCircle2, Megaphone, RefreshCw, Send, Users, X } from 'lucide-react'
import Button from '../components/common/Button'
import CourseSelect from '../components/common/CourseSelect'
import KpiCard from '../components/common/KpiCard'
import MessageComponent from '../components/MessageComponent'
import Pagination from '../components/common/Pagination'
import ScrollArea from '../components/common/ScrollArea'
import SelectMenu, { type SelectMenuOption } from '../components/common/SelectMenu'
import UserRecipientPicker, { MAX_RECIPIENTS } from '../components/announcements/UserRecipientPicker'
import { toast } from '../lib/toast'
import { announcementService, reminderResultText } from '../services/notificationService'
import { courseService } from '../services/courseService'
import type {
  Announcement,
  AnnouncementAudience,
  AnnouncementKind,
  AssignmentReminderResult,
  Course,
  PendingStudent,
  ReminderAssignment,
  UserProfile,
} from '../types'
import { moduleTypeLabels } from '../utils/assignment'
import { formatDateTime } from '../utils/format'
import { usePagination } from '../hooks/usePagination'

const KIND_LABELS: Record<AnnouncementKind, string> = {
  ANNOUNCEMENT: 'Thông báo',
  ASSIGNMENT_REMINDER: 'Nhắc nộp bài',
}
const AUDIENCE_LABELS: Record<AnnouncementAudience, string> = {
  ALL_STUDENTS: 'Tất cả học viên',
  ALL_TEACHERS: 'Tất cả giáo viên',
  ALL_USERS: 'Mọi người dùng',
  COURSE: 'Cả khóa học',
  SELECTED_STUDENTS: 'Một số học viên',
  SELECTED_USERS: 'Người được chọn',
}

/** Who received it, in words: the audience, plus the course (and the assignment for a reminder). */
function audienceText(item: Announcement) {
  const parts = [AUDIENCE_LABELS[item.audience]]
  if (item.courseName) parts.push(item.courseName)
  return parts.join(' · ')
}

/**
 * Announcements and assignment reminders: send a new one, and see what was sent. Admins see everything and can
 * reach every student or teacher; a teacher sees and reaches their own courses.
 */
export default function AnnouncementManagementPage({ isAdmin }: { isAdmin: boolean }) {
  const [items, setItems] = useState<Announcement[]>([])
  const [kind, setKind] = useState<AnnouncementKind | ''>('')
  const { page, size, setPage, setSize } = usePagination({ defaultSize: 20 })
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [stats, setStats] = useState<{ announcements: number; reminders: number } | null>(null)
  const [courses, setCourses] = useState<Course[]>([])
  const [composing, setComposing] = useState(false)
  const [reminding, setReminding] = useState(false)

  useEffect(() => {
    const load = isAdmin ? courseService.listForAdmin({ size: 100 }) : courseService.listForTeacher({ size: 100 })
    load.then(result => setCourses(result.content || [])).catch(() => setCourses([]))
  }, [isAdmin])

  const loadStats = useCallback(async () => {
    try {
      const [announcements, reminders] = await Promise.all([
        announcementService.list({ kind: 'ANNOUNCEMENT', size: 1 }),
        announcementService.list({ kind: 'ASSIGNMENT_REMINDER', size: 1 }),
      ])
      setStats({ announcements: announcements.totalElements, reminders: reminders.totalElements })
    } catch {
      setStats(null)
    }
  }, [])

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const result = await announcementService.list({ kind, page, size })
      setItems(result.content || [])
      setTotalPages(result.totalPages)
      setTotalElements(result.totalElements)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không tải được lịch sử thông báo.')
    } finally {
      setLoading(false)
    }
  }, [kind, page, size])

  useEffect(() => { void load() }, [load])
  useEffect(() => { void loadStats() }, [loadStats])

  const refresh = () => { void load(); void loadStats() }

  return (
    <div className="sm-page an-page">
      <MessageComponent type="error" message={error} onClose={() => setError('')} />

      <div className="sm-kpi-grid">
        <KpiCard icon={<Send size={18} />} label="Đã gửi" value={stats ? String(stats.announcements + stats.reminders) : '—'}
          sub={isAdmin ? 'Toàn hệ thống' : 'Bạn đã gửi'} />
        <KpiCard icon={<Megaphone size={18} />} label="Thông báo" value={stats ? String(stats.announcements) : '—'}
          sub="Sự kiện, lịch học, tin chung" />
        <KpiCard icon={<BellRing size={18} />} label="Nhắc nộp bài" value={stats ? String(stats.reminders) : '—'}
          sub="Gửi tới học viên chưa nộp" />
      </div>

      <section className="sm-card sm-list-card">
        <div className="sm-list-toolbar">
          <div className="sm-toolbar-filters">
            <select className="cm-select" value={kind} aria-label="Lọc theo loại"
              onChange={event => { setKind(event.target.value as AnnouncementKind | ''); setPage(0) }}>
              <option value="">Mọi loại</option>
              <option value="ANNOUNCEMENT">Thông báo</option>
              <option value="ASSIGNMENT_REMINDER">Nhắc nộp bài</option>
            </select>
          </div>
          <div className="sm-list-actions">
            <Button variant="outline" size="icon" title="Làm mới" aria-label="Làm mới" disabled={loading} onClick={refresh}>
              <RefreshCw size={15} className={loading ? 'cm-spin' : ''} />
            </Button>
            <Button variant="secondary" icon={<BellRing size={16} />} onClick={() => setReminding(true)}>Nhắc nộp bài</Button>
            <Button variant="primary" icon={<Megaphone size={16} />} onClick={() => setComposing(true)}>Gửi thông báo</Button>
          </div>
        </div>

        <ScrollArea direction="horizontal" className="sm-table-wrap">
          <table className="sm-table sm-student-table an-table">
            <thead>
              <tr>
                <th>Thời gian</th>
                <th>Loại</th>
                <th>Nội dung</th>
                <th>Gửi tới</th>
                <th>Người nhận</th>
                {isAdmin && <th>Người gửi</th>}
              </tr>
            </thead>
            <tbody>
              {loading && items.length === 0 ? (
                <tr><td colSpan={isAdmin ? 6 : 5}><span className="cm-muted">Đang tải…</span></td></tr>
              ) : items.length === 0 ? (
                <tr><td colSpan={isAdmin ? 6 : 5}>
                  <div className="sm-empty"><Megaphone size={32} /><strong>Chưa gửi thông báo nào</strong>
                    <span>Gửi thông báo về sự kiện, lịch học, hoặc nhắc học viên nộp bài.</span></div>
                </td></tr>
              ) : items.map(item => (
                <tr key={item.id} className="sm-row">
                  <td className="sm-student-date">{formatDateTime(item.createdAt)}</td>
                  <td><span className={`an-kind an-kind--${item.kind === 'ANNOUNCEMENT' ? 'announcement' : 'reminder'}`}>
                    {item.kind === 'ANNOUNCEMENT' ? <Megaphone size={13} /> : <BellRing size={13} />}{KIND_LABELS[item.kind]}</span></td>
                  <td className="an-content">
                    <strong title={item.title}>{item.title}</strong>
                    <span title={item.body}>{item.body}</span>
                  </td>
                  <td className="an-audience-cell">
                    <span>{audienceText(item)}</span>
                    {item.assignmentTitle && <small>Bài: {item.assignmentTitle}</small>}
                  </td>
                  <td><span className="an-recipient-count"><Users size={13} />{item.recipientCount}</span></td>
                  {isAdmin && <td>{item.senderName ?? '—'}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollArea>

        {totalElements > 0 && (
          <Pagination page={page} totalPages={totalPages} totalElements={totalElements} itemName="thông báo" loading={loading}
            size={size} onPageChange={setPage} onSizeChange={setSize} />
        )}
      </section>

      {composing && (
        <AnnouncementComposeModal isAdmin={isAdmin} courses={courses} onClose={() => setComposing(false)}
          onSent={sent => {
            setComposing(false)
            toast.success(`Đã gửi thông báo tới ${sent.recipientCount} người.`)
            refresh()
          }} />
      )}
      {reminding && (
        <AssignmentReminderModal courses={courses} onClose={() => setReminding(false)}
          onSent={result => {
            setReminding(false)
            if (result.remindedCount > 0) toast.success(reminderResultText(result))
            else toast.warning(reminderResultText(result))
            refresh()
          }} />
      )}
    </div>
  )
}

const MAX_TITLE = 150
const MAX_BODY = 2000
const MAX_MESSAGE = 500

/** Admin-only audiences first; teachers only ever announce to one of their courses. */
const ADMIN_AUDIENCES: { value: AnnouncementAudience; label: string }[] = [
  { value: 'ALL_STUDENTS', label: 'Tất cả học viên' },
  { value: 'ALL_TEACHERS', label: 'Tất cả giáo viên' },
  { value: 'ALL_USERS', label: 'Mọi người dùng' },
  { value: 'COURSE', label: 'Học viên của một khóa học' },
  { value: 'SELECTED_USERS', label: 'Chọn người cụ thể' },
]

interface ComposeProps {
  isAdmin: boolean
  courses: Course[]
  onClose: () => void
  onSent: (announcement: Announcement) => void
}

/** Writes an announcement about an event, a schedule change… and sends it as a notification (bell + push). */
function AnnouncementComposeModal({ isAdmin, courses, onClose, onSent }: ComposeProps) {
  const [audience, setAudience] = useState<AnnouncementAudience>(isAdmin ? 'ALL_STUDENTS' : 'COURSE')
  const [courseId, setCourseId] = useState<number | ''>(courses[0]?.id ?? '')
  const [recipients, setRecipients] = useState<UserProfile[]>([])
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (audience === 'COURSE' && !courseId) { setError('Hãy chọn khóa học.'); return }
    if (audience === 'SELECTED_USERS' && recipients.length === 0) { setError('Hãy chọn ít nhất một người nhận.'); return }
    if (!title.trim() || !body.trim()) { setError('Hãy nhập tiêu đề và nội dung.'); return }
    setSending(true)
    setError('')
    try {
      onSent(await announcementService.send({
        audience,
        courseId: audience === 'COURSE' ? Number(courseId) : undefined,
        userIds: audience === 'SELECTED_USERS' ? recipients.map(user => user.id) : undefined,
        title: title.trim(),
        body: body.trim(),
      }))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không gửi được thông báo.')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="cc-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget && !sending) onClose() }}>
      <section className="cc-modal cf-modal an-modal" role="dialog" aria-modal="true" aria-labelledby="an-compose-title">
        <header className="cf-modal-header">
          <h2 id="an-compose-title">Gửi thông báo</h2>
          <button type="button" className="cc-modal-close" aria-label="Đóng" disabled={sending} onClick={onClose}><X size={18} /></button>
        </header>
        <form onSubmit={submit} noValidate>
          <div className="cf-modal-body cf-form scroll-area scroll-area--vertical">
            {isAdmin && (
              <div className="cf-field cf-span-2">
                <span className="cf-label">Gửi tới</span>
                <div className="an-audiences" role="radiogroup" aria-label="Gửi tới">
                  {ADMIN_AUDIENCES.map(item => (
                    <label key={item.value} className={`an-audience${audience === item.value ? ' an-audience--active' : ''}`}>
                      <input type="radio" name="audience" value={item.value} checked={audience === item.value} disabled={sending}
                        onChange={() => setAudience(item.value)} />
                      {item.label}
                    </label>
                  ))}
                </div>
              </div>
            )}
            {audience === 'COURSE' && (
              <div className="cf-field cf-span-2">
                <span className="cf-label">Khóa học <span className="cf-required">*</span></span>
                <CourseSelect courses={courses} value={courseId} disabled={sending} onChange={setCourseId}
                  placeholder={courses.length ? 'Chọn khóa học' : 'Chưa có khóa học'} />
                <span className="cf-hint">Gửi tới các học viên đang học của khóa.</span>
              </div>
            )}
            {audience === 'SELECTED_USERS' && (
              <div className="cf-field cf-span-2">
                <span className="cf-label">
                  Người nhận <span className="cf-required">*</span>
                  {recipients.length > 0 && <span className="an-picker-count"> · đã chọn {recipients.length}</span>}
                </span>
                <UserRecipientPicker selected={recipients} onChange={setRecipients} disabled={sending} />
                <span className="cf-hint">
                  Chọn một người hoặc một nhóm (tối đa {MAX_RECIPIENTS}); tài khoản đã khóa sẽ không nhận được.
                </span>
              </div>
            )}
            <div className="cf-field cf-span-2">
              <label htmlFor="an-title">Tiêu đề <span className="cf-required">*</span></label>
              <input id="an-title" className="cf-input" value={title} maxLength={MAX_TITLE} disabled={sending} autoFocus
                placeholder="Ví dụ: Lịch thi thử cuối tháng" onChange={event => setTitle(event.target.value)} />
            </div>
            <div className="cf-field cf-span-2">
              <label htmlFor="an-body">Nội dung <span className="cf-required">*</span></label>
              <textarea id="an-body" className="cf-input cf-textarea" value={body} maxLength={MAX_BODY} disabled={sending}
                placeholder="Thời gian, địa điểm, những gì học viên cần chuẩn bị…" onChange={event => setBody(event.target.value)} />
              <span className="cf-counter">{body.length}/{MAX_BODY}</span>
            </div>
            {error && <div className="cc-modal-error cf-span-2" role="alert">{error}</div>}
          </div>
          <footer className="cc-modal-footer">
            <Button variant="secondary" disabled={sending} onClick={onClose}>Hủy</Button>
            <Button type="submit" variant="primary" icon={<Send size={16} />} loading={sending} loadingText="Đang gửi…">Gửi thông báo</Button>
          </footer>
        </form>
      </section>
    </div>
  )
}

interface ReminderProps {
  courses: Course[]
  /** Opens on this course and assignment (from the grading page); the user can still change them. */
  initialCourseId?: number
  initialAssignmentId?: number
  onClose: () => void
  onSent: (result: AssignmentReminderResult) => void
}

/** Pick a course and an assignment, tick who to remind among those who have not submitted, add a note, send. */
export function AssignmentReminderModal({ courses, initialCourseId, initialAssignmentId, onClose, onSent }: ReminderProps) {
  const [courseId, setCourseId] = useState<number | ''>(initialCourseId ?? courses[0]?.id ?? '')
  const [assignments, setAssignments] = useState<ReminderAssignment[]>([])
  const [assignmentId, setAssignmentId] = useState<number | ''>(initialAssignmentId ?? '')
  const [students, setStudents] = useState<PendingStudent[]>([])
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [message, setMessage] = useState('')
  const [loadingStudents, setLoadingStudents] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!courseId) { setAssignments([]); return }
    let cancelled = false
    announcementService.courseAssignments(courseId)
      .then(list => {
        if (cancelled) return
        setAssignments(list)
        setAssignmentId(current => current && list.some(item => item.id === current)
          ? current
          : list.find(item => item.pendingCount > 0)?.id ?? list[0]?.id ?? '')
      })
      .catch(err => { if (!cancelled) setError(err instanceof Error ? err.message : 'Không tải được bài tập.') })
    return () => { cancelled = true }
  }, [courseId])

  useEffect(() => {
    if (!assignmentId) { setStudents([]); setSelected(new Set()); return }
    let cancelled = false
    setLoadingStudents(true)
    announcementService.pendingStudents(assignmentId)
      .then(list => {
        if (cancelled) return
        setStudents(list)
        setSelected(new Set(list.map(student => student.studentId)))
      })
      .catch(err => { if (!cancelled) setError(err instanceof Error ? err.message : 'Không tải được học viên chưa nộp.') })
      .finally(() => { if (!cancelled) setLoadingStudents(false) })
    return () => { cancelled = true }
  }, [assignmentId])

  const assignmentOptions = useMemo<SelectMenuOption<number>[]>(() => assignments.map(item => ({
    value: item.id,
    label: item.title,
    hint: `${moduleTypeLabels[item.moduleType]} · ${item.deadlineAt ? `Hạn ${formatDateTime(item.deadlineAt)}` : 'Không giới hạn'}`,
    badge: item.pendingCount > 0 ? `${item.pendingCount} chưa nộp` : undefined,
  })), [assignments])

  const allSelected = students.length > 0 && selected.size === students.length
  const toggle = (id: number) => setSelected(current => {
    const next = new Set(current)
    if (next.has(id)) next.delete(id); else next.add(id)
    return next
  })

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!assignmentId || selected.size === 0) { setError('Hãy chọn ít nhất một học viên.'); return }
    setSending(true)
    setError('')
    try {
      onSent(await announcementService.remind({
        assignmentId,
        studentIds: allSelected ? [] : [...selected],
        message: message.trim() || undefined,
      }))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không gửi được lời nhắc.')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="cc-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget && !sending) onClose() }}>
      <section className="cc-modal cf-modal an-modal" role="dialog" aria-modal="true" aria-labelledby="an-remind-title">
        <header className="cf-modal-header">
          <h2 id="an-remind-title">Nhắc nộp bài</h2>
          <button type="button" className="cc-modal-close" aria-label="Đóng" disabled={sending} onClick={onClose}><X size={18} /></button>
        </header>
        <form onSubmit={submit} noValidate>
          <div className="cf-modal-body cf-form scroll-area scroll-area--vertical">
            <div className="cf-field">
              <span className="cf-label">Khóa học</span>
              <CourseSelect courses={courses} value={courseId} disabled={sending}
                onChange={value => { setCourseId(value); setAssignmentId('') }} />
            </div>
            <div className="cf-field">
              <span className="cf-label">Bài tập</span>
              <SelectMenu label="Bài tập" options={assignmentOptions} value={assignmentId} disabled={sending || !courseId}
                placeholder={assignments.length ? 'Chọn bài tập' : 'Khóa học chưa có bài tập'} block
                onChange={value => setAssignmentId(value)} />
            </div>

            <div className="cf-field cf-span-2">
              <div className="an-recipients-head">
                <span className="cf-label">Học viên chưa nộp {students.length > 0 && <span className="an-count">{selected.size}/{students.length}</span>}</span>
                {students.length > 0 && (
                  <button type="button" className="cm-link-button" disabled={sending}
                    onClick={() => setSelected(allSelected ? new Set() : new Set(students.map(student => student.studentId)))}>
                    {allSelected ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
                  </button>
                )}
              </div>
              {loadingStudents ? <p className="sm-muted">Đang tải…</p>
                : !assignmentId ? <p className="sm-muted">Chọn một bài tập để xem học viên chưa nộp.</p>
                : students.length === 0 ? (
                  <p className="an-all-done"><CheckCircle2 size={16} /> Tất cả học viên đã nộp bài này.</p>
                ) : (
                  <ul className="an-recipients">
                    {students.map(student => (
                      <li key={student.studentId}>
                        <label>
                          <input type="checkbox" checked={selected.has(student.studentId)} disabled={sending}
                            onChange={() => toggle(student.studentId)} />
                          <strong>{student.fullName}</strong>
                          <span>{student.email}</span>
                        </label>
                      </li>
                    ))}
                  </ul>
                )}
            </div>

            <div className="cf-field cf-span-2">
              <label htmlFor="an-remind-message">Lời nhắn (không bắt buộc)</label>
              <textarea id="an-remind-message" className="cf-input cf-textarea" value={message} maxLength={MAX_MESSAGE} disabled={sending}
                placeholder="Ví dụ: Cô sẽ chữa bài vào buổi học tới, các em nộp sớm nhé." onChange={event => setMessage(event.target.value)} />
              <span className="cf-counter">{message.length}/{MAX_MESSAGE}</span>
            </div>
            {error && <div className="cc-modal-error cf-span-2" role="alert">{error}</div>}
          </div>
          <footer className="cc-modal-footer">
            <Button variant="secondary" disabled={sending} onClick={onClose}>Hủy</Button>
            <Button type="submit" variant="primary" icon={<BellRing size={16} />} loading={sending} loadingText="Đang gửi…"
              disabled={selected.size === 0}>
              Nhắc {selected.size > 0 ? `${selected.size} học viên` : ''}
            </Button>
          </footer>
        </form>
      </section>
    </div>
  )
}
