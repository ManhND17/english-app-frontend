import { KeyboardEvent, useEffect, useId, useMemo, useRef, useState } from 'react'
import { Check, ChevronDown, GraduationCap, Search } from 'lucide-react'
import type { Course } from '../../types'

export interface CourseSelectProps {
  courses: Course[]
  value: number | ''
  disabled?: boolean
  placeholder?: string
  onChange: (courseId: number | '') => void
}

/** Show a filter box only when the list is long enough to need it. */
const SEARCH_THRESHOLD = 6

export default function CourseSelect({ courses, value, disabled = false, placeholder = 'Chọn khóa học', onChange }: CourseSelectProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const rootRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const listId = useId()

  const selected = courses.find(course => course.id === value)
  const filtered = useMemo(() => {
    const keyword = query.trim().toLowerCase()
    return keyword ? courses.filter(course => course.name.toLowerCase().includes(keyword)) : courses
  }, [courses, query])
  const showSearch = courses.length > SEARCH_THRESHOLD

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    return () => document.removeEventListener('mousedown', onPointerDown)
  }, [open])

  useEffect(() => {
    if (!open) return
    setQuery('')
    const index = courses.findIndex(course => course.id === value)
    setActiveIndex(index >= 0 ? index : 0)
    if (showSearch) window.setTimeout(() => searchRef.current?.focus(), 0)
  }, [courses, open, showSearch, value])

  useEffect(() => {
    if (!open) return
    listRef.current?.querySelector<HTMLElement>(`[data-index="${activeIndex}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [activeIndex, open])

  const choose = (course: Course) => {
    onChange(course.id)
    setOpen(false)
  }

  const onKeyDown = (event: KeyboardEvent) => {
    if (disabled) return
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) { event.preventDefault(); setOpen(true) }
      return
    }
    if (event.key === 'Escape') { event.preventDefault(); setOpen(false) }
    else if (event.key === 'ArrowDown') { event.preventDefault(); setActiveIndex(index => Math.min(index + 1, filtered.length - 1)) }
    else if (event.key === 'ArrowUp') { event.preventDefault(); setActiveIndex(index => Math.max(index - 1, 0)) }
    else if (event.key === 'Enter') { event.preventDefault(); const course = filtered[activeIndex]; if (course) choose(course) }
    else if (event.key === 'Tab') setOpen(false)
  }

  return (
    <div className={`course-select${open ? ' course-select--open' : ''}`} ref={rootRef} onKeyDown={onKeyDown}>
      <button
        type="button"
        className="course-select-trigger"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label="Chọn khóa học"
        onClick={() => setOpen(current => !current)}
      >
        <GraduationCap size={16} className="course-select-icon" aria-hidden="true" />
        <span className={`course-select-value${selected ? '' : ' course-select-value--placeholder'}`}>
          {selected ? selected.name : placeholder}
        </span>
        {selected?.cefrTarget && <span className="course-select-cefr">{selected.cefrTarget}</span>}
        <ChevronDown size={16} className="course-select-chevron" aria-hidden="true" />
      </button>

      {open && (
        <div className="course-select-menu">
          {showSearch && (
            <label className="course-select-search">
              <Search size={14} aria-hidden="true" />
              <input
                ref={searchRef}
                value={query}
                placeholder="Tìm khóa học…"
                aria-label="Tìm khóa học"
                onChange={event => { setQuery(event.target.value); setActiveIndex(0) }}
              />
            </label>
          )}
          <ul className="course-select-list scroll-area scroll-area--vertical" id={listId} role="listbox" ref={listRef} aria-label="Danh sách khóa học">
            {filtered.length === 0 ? (
              <li className="course-select-empty">{courses.length === 0 ? 'Chưa có khóa học nào' : 'Không tìm thấy khóa học'}</li>
            ) : filtered.map((course, index) => {
              const isSelected = course.id === value
              return (
                <li
                  key={course.id}
                  role="option"
                  aria-selected={isSelected}
                  data-index={index}
                  className={`course-select-option${index === activeIndex ? ' course-select-option--active' : ''}${isSelected ? ' course-select-option--selected' : ''}`}
                  onMouseEnter={() => setActiveIndex(index)}
                  onMouseDown={event => event.preventDefault()}
                  onClick={() => choose(course)}
                >
                  <span className="course-select-option-name">
                    <strong>{course.name}</strong>
                    {!course.isActive && <small>Tạm ngưng</small>}
                  </span>
                  {course.cefrTarget && <span className="course-select-cefr">{course.cefrTarget}</span>}
                  <Check size={15} className="course-select-check" aria-hidden="true" />
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </div>
  )
}
