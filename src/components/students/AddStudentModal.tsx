import { FormEvent, useEffect, useState } from 'react'
import { Check, Search, UserPlus, X } from 'lucide-react'
import Button from '../common/Button'
import CourseSelect from '../common/CourseSelect'
import { courseService } from '../../services/courseService'
import type { Course, UserSummary } from '../../types'

export interface AddStudentModalProps {
  courses: Course[]
  defaultCourseId: number | ''
  onClose: () => void
  onAdded: (courseId: number, student: UserSummary) => void
}

export default function AddStudentModal({ courses, defaultCourseId, onClose, onAdded }: AddStudentModalProps) {
  const [courseId, setCourseId] = useState<number | ''>(defaultCourseId || courses[0]?.id || '')
  const [query, setQuery] = useState('')
  const [keyword, setKeyword] = useState('')
  const [candidates, setCandidates] = useState<UserSummary[]>([])
  const [selected, setSelected] = useState<UserSummary | null>(null)
  const [searching, setSearching] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const timer = window.setTimeout(() => setKeyword(query.trim()), 300)
    return () => window.clearTimeout(timer)
  }, [query])

  useEffect(() => {
    if (!courseId || !keyword) { setCandidates([]); setSearching(false); return }
    let cancelled = false
    setSearching(true)
    courseService.searchStudentCandidates(Number(courseId), { keyword, size: 8 })
      .then(result => { if (!cancelled) setCandidates(result.content || []) })
      .catch(err => { if (!cancelled) setError(err instanceof Error ? err.message : 'Không thể tìm học viên.') })
      .finally(() => { if (!cancelled) setSearching(false) })
    return () => { cancelled = true }
  }, [courseId, keyword])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape' && !saving) onClose() }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose, saving])

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!courseId || !selected) { setError('Hãy chọn khóa học và một học viên trong danh sách.'); return }
    setSaving(true)
    setError('')
    try {
      await courseService.addStudent(Number(courseId), selected.id)
      onAdded(Number(courseId), selected)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể thêm học viên vào khóa học.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="cc-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget && !saving) onClose() }}>
      <section className="cc-modal sm-modal" role="dialog" aria-modal="true" aria-labelledby="sm-add-title">
        <header className="cc-modal-header">
          <div>
            <p>GHI DANH</p>
            <h2 id="sm-add-title">Thêm học viên vào khóa</h2>
          </div>
          <button type="button" className="cc-modal-close" aria-label="Đóng" disabled={saving} onClick={onClose}><X size={18} /></button>
        </header>

        <form className="cc-modal-form" onSubmit={submit}>
          <div className="cc-modal-content">
            <div className="as-field">
              <span>Khóa học</span>
              <CourseSelect courses={courses} value={courseId} disabled={saving} onChange={value => { setCourseId(value); setSelected(null); setCandidates([]) }} />
            </div>

            <label className="as-field">Tìm học viên
              <span className="sm-search-field">
                <Search size={15} aria-hidden="true" />
                <input type="search" value={query} autoFocus disabled={saving} placeholder="Nhập tên, email hoặc mã học viên…" onChange={event => { setQuery(event.target.value); setSelected(null) }} />
              </span>
            </label>

            <div className="sm-candidates" role="listbox" aria-label="Kết quả tìm học viên">
              {!keyword ? (
                <p className="sm-candidates-hint">Nhập từ khóa để tìm học viên chưa có trong khóa.</p>
              ) : searching ? (
                <p className="sm-candidates-hint">Đang tìm…</p>
              ) : candidates.length === 0 ? (
                <p className="sm-candidates-hint">Không tìm thấy học viên phù hợp.</p>
              ) : candidates.map(candidate => (
                <button
                  key={candidate.id}
                  type="button"
                  role="option"
                  aria-selected={selected?.id === candidate.id}
                  className={`sm-candidate${selected?.id === candidate.id ? ' sm-candidate--selected' : ''}`}
                  onClick={() => setSelected(candidate)}
                >
                  <span className="sm-avatar" aria-hidden="true">{candidate.fullName.charAt(0).toUpperCase()}</span>
                  <span className="sm-student-meta">
                    <strong>{candidate.fullName}</strong>
                    <span>#{candidate.id} · {candidate.email}</span>
                  </span>
                  {selected?.id === candidate.id && <Check size={16} className="sm-candidate-check" />}
                </button>
              ))}
            </div>

            {error && <div className="cc-modal-error as-grade-error" role="alert">{error}</div>}
          </div>

          <footer className="cc-modal-footer">
            <Button variant="secondary" disabled={saving} onClick={onClose}>Hủy</Button>
            <Button type="submit" variant="primary" icon={<UserPlus size={16} />} loading={saving} loadingText="Đang thêm…" disabled={!selected}>Thêm vào khóa</Button>
          </footer>
        </form>
      </section>
    </div>
  )
}
