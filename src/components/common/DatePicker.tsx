import { KeyboardEvent, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CalendarDays, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, X } from 'lucide-react'

export interface DatePickerProps {
  /** 'YYYY-MM-DD', or 'YYYY-MM-DDTHH:mm' when withTime; '' = empty */
  value: string
  onChange: (value: string) => void
  id?: string
  min?: string
  max?: string
  disabled?: boolean
  invalid?: boolean
  placeholder?: string
  /** Also pick hour and minute (value becomes 'YYYY-MM-DDTHH:mm'). */
  withTime?: boolean
  /** Time used when a day is picked for an empty value (withTime only). */
  defaultTime?: string
  className?: string
  /** Show the clear (X / Xóa) controls; false for a value that must always be set. */
  clearable?: boolean
  'aria-label'?: string
}

type YMD = { y: number; m: number; d: number }

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']
const MINUTES = Array.from({ length: 12 }, (_, index) => index * 5)
const POPOVER_WIDTH = 304
const POPOVER_GAP = 6

const pad = (value: number) => String(value).padStart(2, '0')
const toKey = ({ y, m, d }: YMD) => `${y}-${pad(m + 1)}-${pad(d)}`
const todayYmd = (): YMD => { const now = new Date(); return { y: now.getFullYear(), m: now.getMonth(), d: now.getDate() } }

/** Parses the date part without going through Date(), so there is no timezone shift. */
function parseDate(value?: string): YMD | null {
  const match = value?.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!match) return null
  const ymd = { y: Number(match[1]), m: Number(match[2]) - 1, d: Number(match[3]) }
  return Number.isNaN(new Date(ymd.y, ymd.m, ymd.d).getTime()) ? null : ymd
}

function parseTime(value?: string) {
  const match = value?.match(/T(\d{2}):(\d{2})/)
  return match ? { h: Number(match[1]), min: Number(match[2]) } : null
}

function addDays(ymd: YMD, days: number): YMD {
  const date = new Date(ymd.y, ymd.m, ymd.d + days)
  return { y: date.getFullYear(), m: date.getMonth(), d: date.getDate() }
}

function addMonths(ymd: YMD, months: number): YMD {
  const target = new Date(ymd.y, ymd.m + months, 1)
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate()
  return { y: target.getFullYear(), m: target.getMonth(), d: Math.min(ymd.d, lastDay) }
}

/** 42 cells (6 weeks), Monday first. */
function monthGrid(year: number, month: number): YMD[] {
  const first = new Date(year, month, 1)
  const offset = (first.getDay() + 6) % 7
  return Array.from({ length: 42 }, (_, index) => addDays({ y: year, m: month, d: 1 }, index - offset))
}

export default function DatePicker({
  value, onChange, id, min, max, disabled = false, invalid = false, placeholder = 'dd/mm/yyyy',
  withTime = false, defaultTime = '23:59', className = '', clearable = true, 'aria-label': ariaLabel,
}: DatePickerProps) {
  const selected = parseDate(value)
  const time = parseTime(value) ?? parseTime(`T${defaultTime}`) ?? { h: 23, min: 59 }
  const minKey = parseDate(min) ? toKey(parseDate(min) as YMD) : ''
  const maxKey = parseDate(max) ? toKey(parseDate(max) as YMD) : ''

  const [open, setOpen] = useState(false)
  const [focused, setFocused] = useState<YMD>(selected ?? todayYmd())
  const [position, setPosition] = useState<{ top: number; left: number; placement: 'bottom' | 'top' }>({ top: 0, left: 0, placement: 'bottom' })
  const triggerRef = useRef<HTMLButtonElement>(null)
  const popoverRef = useRef<HTMLDivElement>(null)
  const gridRef = useRef<HTMLDivElement>(null)

  const isDisabledDay = useCallback((ymd: YMD) => {
    const key = toKey(ymd)
    return (minKey !== '' && key < minKey) || (maxKey !== '' && key > maxKey)
  }, [maxKey, minKey])

  const place = useCallback(() => {
    const rect = triggerRef.current?.getBoundingClientRect()
    if (!rect) return
    const height = popoverRef.current?.offsetHeight ?? 360
    const below = window.innerHeight - rect.bottom
    const placement = below < height + POPOVER_GAP && rect.top > below ? 'top' : 'bottom'
    const top = placement === 'bottom' ? rect.bottom + POPOVER_GAP : rect.top - height - POPOVER_GAP
    const left = Math.min(Math.max(8, rect.left), window.innerWidth - POPOVER_WIDTH - 8)
    setPosition({ top: Math.max(8, top), left, placement })
  }, [])

  useLayoutEffect(() => { if (open) place() }, [open, place, focused.m, focused.y])

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node
      if (!triggerRef.current?.contains(target) && !popoverRef.current?.contains(target)) setOpen(false)
    }
    // Capture scrolls from any ancestor (modal bodies, tables) so the popover follows its field.
    window.addEventListener('scroll', place, true)
    window.addEventListener('resize', place)
    document.addEventListener('mousedown', onPointerDown)
    return () => {
      window.removeEventListener('scroll', place, true)
      window.removeEventListener('resize', place)
      document.removeEventListener('mousedown', onPointerDown)
    }
  }, [open, place])

  useEffect(() => {
    if (open) gridRef.current?.querySelector<HTMLButtonElement>('[data-focused="true"]')?.focus({ preventScroll: true })
  }, [open, focused])

  const openPicker = () => {
    if (disabled) return
    setFocused(selected ?? todayYmd())
    setOpen(true)
  }

  const close = (restoreFocus = true) => {
    setOpen(false)
    if (restoreFocus) triggerRef.current?.focus()
  }

  const emit = (ymd: YMD, h = time.h, minute = time.min) => onChange(withTime ? `${toKey(ymd)}T${pad(h)}:${pad(minute)}` : toKey(ymd))

  const pick = (ymd: YMD) => {
    if (isDisabledDay(ymd)) return
    emit(ymd)
    setFocused(ymd)
    if (!withTime) close()
  }

  const onGridKeyDown = (event: KeyboardEvent) => {
    const moves: Record<string, () => YMD> = {
      ArrowLeft: () => addDays(focused, -1),
      ArrowRight: () => addDays(focused, 1),
      ArrowUp: () => addDays(focused, -7),
      ArrowDown: () => addDays(focused, 7),
      PageUp: () => addMonths(focused, event.shiftKey ? -12 : -1),
      PageDown: () => addMonths(focused, event.shiftKey ? 12 : 1),
      Home: () => addDays(focused, -((new Date(focused.y, focused.m, focused.d).getDay() + 6) % 7)),
      End: () => addDays(focused, 6 - ((new Date(focused.y, focused.m, focused.d).getDay() + 6) % 7)),
    }
    if (moves[event.key]) { event.preventDefault(); setFocused(moves[event.key]()) }
    else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); pick(focused) }
  }

  const onPopoverKeyDown = (event: KeyboardEvent) => {
    // Stop here so an enclosing modal's Escape handler does not close the whole popup.
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close() }
  }

  const days = useMemo(() => monthGrid(focused.y, focused.m), [focused.m, focused.y])
  const todayKey = toKey(todayYmd())
  const selectedKey = selected ? toKey(selected) : ''
  const display = selected ? `${pad(selected.d)}/${pad(selected.m + 1)}/${selected.y}${withTime ? ` ${pad(time.h)}:${pad(time.min)}` : ''}` : ''
  const monthLabel = `Tháng ${focused.m + 1}, ${focused.y}`

  return (
    <div className={`date-picker${open ? ' date-picker--open' : ''}${invalid ? ' date-picker--invalid' : ''} ${className}`.trim()}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        className="date-picker-trigger"
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => (open ? close(false) : openPicker())}
        onKeyDown={event => { if (event.key === 'ArrowDown' && !open) { event.preventDefault(); openPicker() } }}
      >
        <CalendarDays size={16} className="date-picker-icon" aria-hidden="true" />
        <span className={display ? 'date-picker-value' : 'date-picker-placeholder'}>{display || placeholder}</span>
      </button>
      {clearable && value && !disabled && (
        <button type="button" className="date-picker-clear" aria-label="Xóa ngày" onClick={() => onChange('')}><X size={14} /></button>
      )}

      {open && createPortal(
        <div
          ref={popoverRef}
          className={`date-picker-popover date-picker-popover--${position.placement}`}
          role="dialog"
          aria-label="Chọn ngày"
          style={{ top: position.top, left: position.left }}
          onKeyDown={onPopoverKeyDown}
        >
          <div className="date-picker-head">
            <button type="button" className="date-picker-nav" aria-label="Năm trước" onClick={() => setFocused(addMonths(focused, -12))}><ChevronsLeft size={16} /></button>
            <button type="button" className="date-picker-nav" aria-label="Tháng trước" onClick={() => setFocused(addMonths(focused, -1))}><ChevronLeft size={16} /></button>
            <strong aria-live="polite">{monthLabel}</strong>
            <button type="button" className="date-picker-nav" aria-label="Tháng sau" onClick={() => setFocused(addMonths(focused, 1))}><ChevronRight size={16} /></button>
            <button type="button" className="date-picker-nav" aria-label="Năm sau" onClick={() => setFocused(addMonths(focused, 12))}><ChevronsRight size={16} /></button>
          </div>

          <div className="date-picker-weekdays" aria-hidden="true">{WEEKDAYS.map(day => <span key={day}>{day}</span>)}</div>

          <div className="date-picker-grid" role="grid" aria-label={monthLabel} ref={gridRef} onKeyDown={onGridKeyDown}>
            {days.map(day => {
              const key = toKey(day)
              const outside = day.m !== focused.m
              const isFocused = key === toKey(focused)
              const dayDisabled = isDisabledDay(day)
              return (
                <button
                  key={key}
                  type="button"
                  role="gridcell"
                  tabIndex={isFocused ? 0 : -1}
                  data-focused={isFocused}
                  aria-selected={key === selectedKey}
                  aria-label={`${day.d}/${day.m + 1}/${day.y}`}
                  disabled={dayDisabled}
                  className={[
                    'date-picker-day',
                    outside ? 'date-picker-day--outside' : '',
                    key === todayKey ? 'date-picker-day--today' : '',
                    key === selectedKey ? 'date-picker-day--selected' : '',
                  ].filter(Boolean).join(' ')}
                  onClick={() => pick(day)}
                >
                  {day.d}
                </button>
              )
            })}
          </div>

          {withTime && (
            <div className="date-picker-time">
              <span>Giờ</span>
              <select aria-label="Giờ" value={time.h} disabled={!selected} onChange={event => selected && emit(selected, Number(event.target.value), time.min)}>
                {Array.from({ length: 24 }, (_, hour) => <option key={hour} value={hour}>{pad(hour)}</option>)}
              </select>
              <b>:</b>
              <select aria-label="Phút" value={time.min} disabled={!selected} onChange={event => selected && emit(selected, time.h, Number(event.target.value))}>
                {(MINUTES.includes(time.min) ? MINUTES : [...MINUTES, time.min].sort((a, b) => a - b)).map(minute => <option key={minute} value={minute}>{pad(minute)}</option>)}
              </select>
            </div>
          )}

          <div className="date-picker-foot">
            <button type="button" className="date-picker-link" disabled={isDisabledDay(todayYmd())} onClick={() => pick(todayYmd())}>Hôm nay</button>
            <span>
              {clearable && value && <button type="button" className="date-picker-link date-picker-link--muted" onClick={() => { onChange(''); close() }}>Xóa</button>}
              {withTime && <button type="button" className="date-picker-done" onClick={() => close()}>Xong</button>}
            </span>
          </div>
        </div>,
        document.body,
      )}
    </div>
  )
}
