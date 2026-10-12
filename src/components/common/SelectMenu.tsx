import { KeyboardEvent, ReactNode, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown, Search } from 'lucide-react'

export interface SelectMenuOption<T extends string | number> {
  value: T
  label: string
  /** Secondary line under the label, e.g. "Hạn nộp 30/09". */
  hint?: string
  /** Small pill on the right, e.g. a CEFR level or a count. */
  badge?: string
}

export interface SelectMenuProps<T extends string | number> {
  options: SelectMenuOption<T>[]
  value: T | ''
  onChange: (value: T | '') => void
  /** Accessible name of the control. */
  label: string
  placeholder?: string
  /** Adds a first "all" option that maps to ''. */
  emptyOption?: string
  icon?: ReactNode
  disabled?: boolean
  /** Stretch to the parent width (forms) instead of the toolbar width. */
  block?: boolean
  noOptionsText?: string
}

/** Show a filter box only when the list is long enough to need it. */
const SEARCH_THRESHOLD = 6
const MENU_GAP = 6
const MENU_MIN_WIDTH = 240

type MenuPosition = { top: number; left: number; width: number; placement: 'bottom' | 'top' }

/** Custom dropdown with the same look as CourseSelect; keyboard: ↑ ↓ Enter Esc. */
export default function SelectMenu<T extends string | number>({
  options, value, onChange, label, placeholder = 'Chọn…', emptyOption, icon, disabled = false, block = false, noOptionsText = 'Không có lựa chọn',
}: SelectMenuProps<T>) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const [position, setPosition] = useState<MenuPosition>({ top: 0, left: 0, width: MENU_MIN_WIDTH, placement: 'bottom' })
  const listRef = useRef<HTMLUListElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const listId = useId()

  const allOptions = useMemo<SelectMenuOption<T | ''>[]>(
    () => (emptyOption ? [{ value: '' as const, label: emptyOption }, ...options] : options),
    [emptyOption, options],
  )
  const selected = allOptions.find(option => option.value === value)
  const showSearch = options.length > SEARCH_THRESHOLD
  const filtered = useMemo(() => {
    const keyword = query.trim().toLowerCase()
    return keyword ? allOptions.filter(option => option.label.toLowerCase().includes(keyword)) : allOptions
  }, [allOptions, query])

  // The menu is portalled to <body> so modal bodies and table scroll areas cannot clip it.
  const place = useCallback(() => {
    const rect = triggerRef.current?.getBoundingClientRect()
    if (!rect) return
    const height = menuRef.current?.offsetHeight ?? 320
    const width = Math.max(rect.width, MENU_MIN_WIDTH)
    const below = window.innerHeight - rect.bottom
    const placement = below < height + MENU_GAP && rect.top > below ? 'top' : 'bottom'
    const top = placement === 'bottom' ? rect.bottom + MENU_GAP : rect.top - height - MENU_GAP
    setPosition({ top: Math.max(8, top), left: Math.min(Math.max(8, rect.left), window.innerWidth - width - 8), width, placement })
  }, [])

  useLayoutEffect(() => { if (open) place() }, [open, place, filtered.length])

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node
      if (!rootRef.current?.contains(target) && !menuRef.current?.contains(target)) setOpen(false)
    }
    const onScroll = (event: Event) => { if (!menuRef.current?.contains(event.target as Node)) place() }
    document.addEventListener('mousedown', onPointerDown)
    window.addEventListener('scroll', onScroll, true)
    window.addEventListener('resize', place)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      window.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('resize', place)
    }
  }, [open, place])

  useEffect(() => {
    if (!open) return
    setQuery('')
    const index = allOptions.findIndex(option => option.value === value)
    setActiveIndex(index >= 0 ? index : 0)
    if (showSearch) window.setTimeout(() => searchRef.current?.focus(), 0)
  }, [allOptions, open, showSearch, value])

  useEffect(() => {
    if (!open) return
    listRef.current?.querySelector<HTMLElement>(`[data-index="${activeIndex}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [activeIndex, open])

  const choose = (option: SelectMenuOption<T | ''>) => {
    onChange(option.value)
    setOpen(false)
  }

  const onKeyDown = (event: KeyboardEvent) => {
    if (disabled) return
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) { event.preventDefault(); setOpen(true) }
      return
    }
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); setOpen(false) }
    else if (event.key === 'ArrowDown') { event.preventDefault(); setActiveIndex(index => Math.min(index + 1, filtered.length - 1)) }
    else if (event.key === 'ArrowUp') { event.preventDefault(); setActiveIndex(index => Math.max(index - 1, 0)) }
    else if (event.key === 'Enter') { event.preventDefault(); const option = filtered[activeIndex]; if (option) choose(option) }
    else if (event.key === 'Tab') setOpen(false)
  }

  return (
    <div className={`course-select${open ? ' course-select--open' : ''}${block ? ' course-select--block' : ''}`} ref={rootRef} onKeyDown={onKeyDown}>
      <button
        ref={triggerRef}
        type="button"
        className="course-select-trigger"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={label}
        onClick={() => setOpen(current => !current)}
      >
        {icon && <span className="course-select-icon" aria-hidden="true">{icon}</span>}
        <span className={`course-select-value${selected ? '' : ' course-select-value--placeholder'}`}>
          {selected ? selected.label : placeholder}
        </span>
        {selected?.badge && <span className="course-select-cefr">{selected.badge}</span>}
        <ChevronDown size={16} className="course-select-chevron" aria-hidden="true" />
      </button>

      {open && createPortal(
        <div
          ref={menuRef}
          className={`course-select-menu select-menu-portal select-menu-portal--${position.placement}`}
          style={{ top: position.top, left: position.left, width: position.width }}
        >
          {showSearch && (
            <label className="course-select-search">
              <Search size={14} aria-hidden="true" />
              <input ref={searchRef} value={query} placeholder="Tìm…" aria-label={`Tìm ${label.toLowerCase()}`} onChange={event => { setQuery(event.target.value); setActiveIndex(0) }} />
            </label>
          )}
          <ul className="course-select-list scroll-area scroll-area--vertical" id={listId} role="listbox" ref={listRef} aria-label={label}>
            {filtered.length === 0 ? (
              <li className="course-select-empty">{options.length === 0 ? noOptionsText : 'Không tìm thấy kết quả'}</li>
            ) : filtered.map((option, index) => {
              const isSelected = option.value === value
              return (
                <li
                  key={String(option.value)}
                  role="option"
                  aria-selected={isSelected}
                  data-index={index}
                  className={`course-select-option${index === activeIndex ? ' course-select-option--active' : ''}${isSelected ? ' course-select-option--selected' : ''}`}
                  onMouseEnter={() => setActiveIndex(index)}
                  onMouseDown={event => event.preventDefault()}
                  onClick={() => choose(option)}
                >
                  <span className="course-select-option-name">
                    <strong>{option.label}</strong>
                    {option.hint && <small>{option.hint}</small>}
                  </span>
                  {option.badge && <span className="course-select-cefr">{option.badge}</span>}
                  <Check size={15} className="course-select-check" aria-hidden="true" />
                </li>
              )
            })}
          </ul>
        </div>,
        document.body,
      )}
    </div>
  )
}
