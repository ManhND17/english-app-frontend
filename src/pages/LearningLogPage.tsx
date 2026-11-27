import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Award, BookOpenText, CheckCircle2, Gamepad2, GraduationCap, Layers, Mic, NotebookTabs, RefreshCw, Send, Trophy, Users, Volume2 } from 'lucide-react'
import Button from '../components/common/Button'
import DatePicker from '../components/common/DatePicker'
import Pagination from '../components/common/Pagination'
import ScrollArea from '../components/common/ScrollArea'
import SelectMenu, { type SelectMenuOption } from '../components/common/SelectMenu'
import MessageComponent from '../components/MessageComponent'
import { describeMilestone } from '../components/students/StudentActivityCard'
import { courseService } from '../services/courseService'
import { learningLogService, type LearningLogEntry, type LearningLogType } from '../services/learningLogService'
import type { Course, PageResponse } from '../types'
import { usePagination } from '../hooks/usePagination'

const TYPES: Record<LearningLogType, { label: string; icon: JSX.Element }> = {
  VOCAB_REVIEWED: { label: 'Ôn flashcard', icon: <Layers size={14} /> },
  VOCAB_ROUND_COMPLETED: { label: 'Chơi mini-game', icon: <Gamepad2 size={14} /> },
  PRONUNCIATION_PRACTICED: { label: 'Luyện phát âm', icon: <Volume2 size={14} /> },
  SPEAKING_SESSION_EVALUATED: { label: 'Luyện nói với AI', icon: <Mic size={14} /> },
  SKILL_EXERCISE_COMPLETED: { label: 'Bài luyện kỹ năng', icon: <BookOpenText size={14} /> },
  PLACEMENT_COMPLETED: { label: 'Kiểm tra đầu vào', icon: <GraduationCap size={14} /> },
  FINAL_TEST_COMPLETED: { label: 'Kiểm tra cuối khóa', icon: <Trophy size={14} /> },
  ASSIGNMENT_SUBMITTED: { label: 'Nộp bài tập', icon: <Send size={14} /> },
  ASSIGNMENT_GRADED: { label: 'Bài tập được chấm', icon: <CheckCircle2 size={14} /> },
  MILESTONE: { label: 'Mốc đạt được', icon: <Award size={14} /> },
}
const TYPE_OPTIONS: SelectMenuOption<LearningLogType>[] = (Object.keys(TYPES) as LearningLogType[]).map(value => ({ value, label: TYPES[value].label }))
const PRESETS = [1, 7, 30]

const isoDate = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
const daysAgo = (days: number) => { const date = new Date(); date.setDate(date.getDate() - days); return isoDate(date) }
const initials = (name: string) => { const parts = name.trim().split(/\s+/); return (parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : name.slice(0, 2)).toUpperCase() }
const when = (iso: string) => new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }).format(new Date(iso))
const duration = (seconds?: number | null) => (!seconds ? '—' : seconds < 60 ? `${seconds} giây` : `${Math.round(seconds / 60)} phút`)

/** What the row is about; a milestone is worded from its kind and values. */
const contentOf = (entry: LearningLogEntry) =>
  entry.type === 'MILESTONE' && entry.subtype
    ? describeMilestone({ type: entry.subtype, payload: (entry.payload ?? {}) as Record<string, unknown> }).label
    : entry.title

/** "Nhật ký học tập": what the students of the teacher's courses studied, filtered by course, student, kind and days. */
/** `fixedCourseId`: inside a course page, the log is that course's only and the course filter is hidden. */
export default function LearningLogPage({ fixedCourseId }: { fixedCourseId?: number } = {}) {
  const navigate = useNavigate()
  const today = isoDate(new Date())
  const [courses, setCourses] = useState<Course[]>([])
  const [courseId, setCourseId] = useState<number | ''>(fixedCourseId ?? '')
  const [students, setStudents] = useState<SelectMenuOption<number>[]>([])
  const [studentId, setStudentId] = useState<number | ''>('')
  const [type, setType] = useState<LearningLogType | ''>('')
  const [from, setFrom] = useState(() => daysAgo(6))
  const [to, setTo] = useState(today)
  const { page, size, setPage, setSize } = usePagination({ defaultSize: 20 })
  const [result, setResult] = useState<PageResponse<LearningLogEntry> | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    courseService.listForTeacher({ size: 100 })
      .then(list => setCourses(list.content || []))
      .catch(() => setCourses([]))
  }, [])

  // The student filter lists the chosen course only; across all courses it stays off.
  useEffect(() => {
    setStudentId('')
    if (!courseId) { setStudents([]); return }
    let cancelled = false
    courseService.getStudents(courseId, { size: 200, status: 'ACTIVE' })
      .then(list => {
        if (cancelled) return
        setStudents((list.content || []).filter(row => row.studentInfo).map(row => ({
          value: row.studentInfo!.id, label: row.studentInfo!.fullName, hint: row.studentInfo!.email,
        })))
      })
      .catch(() => { if (!cancelled) setStudents([]) })
    return () => { cancelled = true }
  }, [courseId])

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setResult(await learningLogService.list({ courseId, studentId, type, from, to, page, size }))
    } catch (err) {
      setResult(null)
      setError(err instanceof Error ? err.message : 'Không tải được nhật ký học tập.')
    } finally {
      setLoading(false)
    }
  }, [courseId, studentId, type, from, to, page, size])

  useEffect(() => { void load() }, [load])

  const filter = <T,>(set: (value: T) => void) => (value: T) => { setPage(0); set(value) }
  const courseOptions = useMemo<SelectMenuOption<number>[]>(() => courses.map(course => ({ value: course.id, label: course.name, badge: course.cefrTarget ?? undefined })), [courses])
  const activePreset = to === today ? PRESETS.find(days => from === daysAgo(days - 1)) : undefined
  const entries = result?.content ?? []

  return (
    <div className="sm-page">
      <MessageComponent type="error" message={error} onClose={() => setError('')} />

      <section className="sm-card ll-filters">
        <div className="ll-filter-row">
          {!fixedCourseId && <div className="ll-select"><SelectMenu block label="Khóa học" icon={<GraduationCap size={16} />} emptyOption="Tất cả khóa học" options={courseOptions} value={courseId} onChange={filter(setCourseId)} /></div>}
          <div className="ll-select"><SelectMenu block label="Học viên" icon={<Users size={16} />} emptyOption={courseId ? 'Tất cả học viên' : 'Chọn khóa học trước'} options={students}
            value={studentId} disabled={!courseId} onChange={filter(setStudentId)} /></div>
          <div className="ll-select"><SelectMenu block label="Loại hoạt động" icon={<NotebookTabs size={16} />} emptyOption="Mọi hoạt động" options={TYPE_OPTIONS} value={type} onChange={filter(setType)} /></div>
          <div className="ll-presets" role="group" aria-label="Khoảng thời gian">
            {PRESETS.map(days => (
              <button key={days} type="button" className={activePreset === days ? 'is-active' : undefined}
                onClick={() => { setPage(0); setFrom(daysAgo(days - 1)); setTo(today) }}>{days === 1 ? 'Hôm nay' : `${days} ngày`}</button>
            ))}
          </div>
          <DatePicker className="ll-date" value={from} max={to} clearable={false} aria-label="Từ ngày" onChange={value => { if (value) { setPage(0); setFrom(value) } }} />
          <span className="ll-arrow" aria-hidden="true">→</span>
          <DatePicker className="ll-date" value={to} min={from} max={today} clearable={false} aria-label="Đến ngày" onChange={value => { if (value) { setPage(0); setTo(value) } }} />
          <Button variant="outline" size="icon" title="Làm mới" aria-label="Làm mới" disabled={loading} onClick={() => void load()}>
            <RefreshCw size={15} className={loading ? 'cm-spin' : ''} />
          </Button>
        </div>
      </section>

      <section className="sm-card sm-list-card">
        <ScrollArea direction="horizontal" className="sm-table-wrap">
          <table className="sm-table sm-student-table ll-table">
            <thead>
              <tr>
                <th>Học viên</th>
                <th>Hoạt động</th>
                <th>Nội dung</th>
                <th>Điểm</th>
                <th>Thời lượng</th>
                <th>Thời gian</th>
              </tr>
            </thead>
            <tbody>
              {loading && !result ? Array.from({ length: 6 }, (_, index) => (
                <tr key={index} className="cm-skeleton-row">{Array.from({ length: 6 }, (_, cell) => <td key={cell}><span className="cm-sk cm-sk-text" /></td>)}</tr>
              )) : entries.length === 0 ? (
                <tr><td colSpan={6}><div className="sm-empty"><NotebookTabs size={32} /><strong>Không có hoạt động nào</strong>
                  <span>Thử đổi khóa học, học viên, loại hoạt động hoặc khoảng ngày.</span></div></td></tr>
              ) : entries.map((entry, index) => {
                const kind = TYPES[entry.type] ?? { label: entry.type, icon: <NotebookTabs size={14} /> }
                return (
                  <tr key={`${entry.studentId}-${entry.occurredAt}-${index}`} className="sm-row ll-row"
                    onClick={() => navigate(`/students/${entry.courseId}/${entry.studentId}`)} title="Mở hồ sơ học viên">
                    <td>
                      <div className="sm-student-cell">
                        <span className="sm-avatar" aria-hidden="true">{initials(entry.studentName)}</span>
                        <span className="sm-student-meta"><strong>{entry.studentName}</strong><span>{entry.courseName}</span></span>
                      </div>
                    </td>
                    <td><span className={`ll-kind ll-kind--${entry.type.toLowerCase()}`}>{kind.icon}{kind.label}</span></td>
                    <td className="ll-title" title={contentOf(entry) ?? undefined}>{contentOf(entry) || '—'}</td>
                    <td className="ll-score">{entry.score != null ? entry.score : '—'}</td>
                    <td className="sm-student-date">{duration(entry.durationSeconds)}</td>
                    <td className="sm-student-date">{when(entry.occurredAt)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </ScrollArea>
        {result && result.totalElements > 0 && (
          <Pagination page={page} totalPages={result.totalPages} totalElements={result.totalElements} itemName="hoạt động"
            loading={loading} size={size} onPageChange={setPage} onSizeChange={setSize} />
        )}
      </section>
    </div>
  )
}
