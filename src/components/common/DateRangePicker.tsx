import { type KeyboardEvent, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ArrowRight, CalendarDays, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react'
import type { DateRange } from '../../utils/dateRange'

export interface DateRangePickerProps {
  value: DateRange | null
  onChange: (range: DateRange) => void
  onClear?: () => void
  clearable?: boolean
  placeholder?: string
  min?: string
  max?: string
  disabled?: boolean
  invalid?: boolean
  autoOpen?: boolean
  className?: string
  'aria-label'?: string
}

type YMD = { y: number; m: number; d: number }

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']
const POPOVER_WIDTH = 312
const POPOVER_GAP = 6

const pad = (value: number) => String(value).padStart(2, '0')
const toKey = ({ y, m, d }: YMD) => `${y}-${pad(m + 1)}-${pad(d)}`
const todayYmd = (): YMD => {
  const now = new Date()
  return { y: now.getFullYear(), m: now.getMonth(), d: now.getDate() }
}

function parseDate(value?: string): YMD | null {
  const match = value?.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!match) return null
  const ymd = { y: Number(match[1]), m: Number(match[2]) - 1, d: Number(match[3]) }
  return Number.isNaN(new Date(ymd.y, ymd.m, ymd.d).getTime()) ? null : ymd
}

function formatDisplay(key?: string): string {
  const ymd = parseDate(key)
  return ymd ? `${pad(ymd.d)}/${pad(ymd.m + 1)}/${ymd.y}` : 'dd/mm/yyyy'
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

function monthGrid(year: number, month: number): YMD[] {
  const first = new Date(year, month, 1)
  const offset = (first.getDay() + 6) % 7
  return Array.from({ length: 42 }, (_, index) => addDays({ y: year, m: month, d: 1 }, index - offset))
}

export default function DateRangePicker({
  value,
  onChange,
  onClear,
  clearable = false,
  placeholder = 'Chọn khoảng ngày',
  min,
  max,
  disabled = false,
  invalid = false,
  autoOpen = false,
  className = '',
  'aria-label': ariaLabel = 'Chọn khoảng ngày',
}: DateRangePickerProps) {
  const valueFrom = value?.from ?? ''
  const valueTo = value?.to ?? ''
  const hasValue = Boolean(valueFrom || valueTo)
  const isSingleDay = Boolean(valueFrom && valueTo && valueFrom === valueTo)
  const minKey = parseDate(min) ? toKey(parseDate(min) as YMD) : ''
  const maxKey = parseDate(max) ? toKey(parseDate(max) as YMD) : ''

  const [open, setOpen] = useState(autoOpen)
  const [view, setView] = useState<YMD>(() => parseDate(valueTo) ?? parseDate(valueFrom) ?? todayYmd())
  const [draftFrom, setDraftFrom] = useState<string>(valueFrom)
  const [draftTo, setDraftTo] = useState<string>(valueTo)
  const [picking, setPicking] = useState<'from' | 'to'>('from')
  const [hoverKey, setHoverKey] = useState<string>('')
  const [position, setPosition] = useState<{ top: number; left: number; placement: 'bottom' | 'top' }>({
    top: 0,
    left: 0,
    placement: 'bottom',
  })

  const triggerRef = useRef<HTMLButtonElement>(null)
  const popoverRef = useRef<HTMLDivElement>(null)

  const isDisabledDay = useCallback((ymd: YMD) => {
    const key = toKey(ymd)
    return (minKey !== '' && key < minKey) || (maxKey !== '' && key > maxKey)
  }, [maxKey, minKey])

  const place = useCallback(() => {
    const rect = triggerRef.current?.getBoundingClientRect()
    if (!rect) return
    const height = popoverRef.current?.offsetHeight ?? 380
    const below = window.innerHeight - rect.bottom
    const placement = below < height + POPOVER_GAP && rect.top > below ? 'top' : 'bottom'
    const top = placement === 'bottom' ? rect.bottom + POPOVER_GAP : rect.top - height - POPOVER_GAP
    const left = Math.min(Math.max(8, rect.left), window.innerWidth - POPOVER_WIDTH - 8)
    setPosition({ top: Math.max(8, top), left, placement })
  }, [])

  useLayoutEffect(() => {
    if (open) place()
  }, [open, place, view.m, view.y])

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node
      if (!triggerRef.current?.contains(target) && !popoverRef.current?.contains(target)) {
        setOpen(false)
      }
    }
    window.addEventListener('scroll', place, true)
    window.addEventListener('resize', place)
    document.addEventListener('mousedown', onPointerDown)
    return () => {
      window.removeEventListener('scroll', place, true)
      window.removeEventListener('resize', place)
      document.removeEventListener('mousedown', onPointerDown)
    }
  }, [open, place])

  const openPicker = () => {
    if (disabled) return
    setDraftFrom(valueFrom)
    setDraftTo(valueTo)
    setPicking('from')
    setHoverKey('')
    setView(parseDate(valueTo) ?? parseDate(valueFrom) ?? todayYmd())
    setOpen(true)
  }

  const close = (restoreFocus = true) => {
    setOpen(false)
    setHoverKey('')
    if (restoreFocus) triggerRef.current?.focus()
  }

  const handlePickDay = (ymd: YMD) => {
    if (isDisabledDay(ymd)) return
    const key = toKey(ymd)
    if (picking === 'from') {
      setDraftFrom(key)
      setDraftTo('')
      setPicking('to')
      setHoverKey(key)
      return
    }
    const start = key < draftFrom ? key : draftFrom
    const end = key < draftFrom ? draftFrom : key
    setDraftFrom(start)
    setDraftTo(end)
    setPicking('from')
    setHoverKey('')
    onChange({ from: start, to: end })
    close()
  }

  const pickToday = () => {
    const today = todayYmd()
    if (isDisabledDay(today)) return
    const key = toKey(today)
    setDraftFrom(key)
    setDraftTo(key)
    setPicking('from')
    onChange({ from: key, to: key })
    close()
  }

  const onPopoverKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      close()
    }
  }

  const days = useMemo(() => monthGrid(view.y, view.m), [view.m, view.y])
  const todayKey = toKey(todayYmd())
  const monthLabel = `Tháng ${view.m + 1}, ${view.y}`

  const previewStart = useMemo(() => {
    if (picking === 'to' && draftFrom) {
      const target = hoverKey || draftFrom
      return target < draftFrom ? target : draftFrom
    }
    return draftFrom
  }, [draftFrom, hoverKey, picking])

  const previewEnd = useMemo(() => {
    if (picking === 'to' && draftFrom) {
      const target = hoverKey || draftFrom
      return target < draftFrom ? draftFrom : target
    }
    return draftTo
  }, [draftFrom, draftTo, hoverKey, picking])

  return (
    <div className={`date-range-picker${open ? ' date-range-picker--open' : ''}${invalid ? ' date-range-picker--invalid' : ''} ${className}`.trim()}>
      <button
        ref={triggerRef}
        type="button"
        className="date-range-trigger"
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => (open ? close(false) : openPicker())}
      >
        <CalendarDays size={15} className="date-picker-icon" aria-hidden="true" />
        {hasValue ? (
          isSingleDay ? (
            <span className="date-range-text">{formatDisplay(valueFrom)}</span>
          ) : (
            <>
              <span className="date-range-text">{formatDisplay(valueFrom)}</span>
              <ArrowRight size={13} className="date-range-arrow" aria-hidden="true" />
              <span className="date-range-text">{formatDisplay(valueTo)}</span>
            </>
          )
        ) : (
          <span className="date-range-placeholder">{placeholder}</span>
        )}
      </button>

      {open && createPortal(
        <div
          ref={popoverRef}
          className={`date-picker-popover date-range-popover date-picker-popover--${position.placement}`}
          role="dialog"
          aria-label="Chọn khoảng ngày"
          style={{ top: position.top, left: position.left }}
          onKeyDown={onPopoverKeyDown}
        >
          <div className="date-range-steps">
            <button
              type="button"
              className={`date-range-step${picking === 'from' ? ' is-active' : ''}`}
              onClick={() => {
                setPicking('from')
                setHoverKey('')
                const parsed = parseDate(draftFrom)
                if (parsed) setView(parsed)
              }}
            >
              <span>Từ ngày</span>
              <strong>{formatDisplay(draftFrom)}</strong>
            </button>
            <ArrowRight size={14} className="date-range-step-sep" aria-hidden="true" />
            <button
              type="button"
              className={`date-range-step${picking === 'to' ? ' is-active' : ''}`}
              onClick={() => {
                if (draftFrom) setPicking('to')
                const parsed = parseDate(draftTo)
                if (parsed) setView(parsed)
              }}
            >
              <span>Đến ngày</span>
              <strong>{draftTo ? formatDisplay(draftTo) : 'Chọn ngày'}</strong>
            </button>
          </div>

          <div className="date-picker-head">
            <button type="button" className="date-picker-nav" aria-label="Năm trước" onClick={() => setView(addMonths(view, -12))}>
              <ChevronsLeft size={16} />
            </button>
            <button type="button" className="date-picker-nav" aria-label="Tháng trước" onClick={() => setView(addMonths(view, -1))}>
              <ChevronLeft size={16} />
            </button>
            <div className="date-range-ym">
              <select
                aria-label="Chọn tháng"
                value={view.m}
                onChange={event => setView({ ...view, m: Number(event.target.value), d: 1 })}
              >
                {Array.from({ length: 12 }, (_, monthIndex) => (
                  <option key={monthIndex} value={monthIndex}>Tháng {monthIndex + 1}</option>
                ))}
              </select>
              <select
                aria-label="Chọn năm"
                value={view.y}
                onChange={event => setView({ ...view, y: Number(event.target.value), d: 1 })}
              >
                {Array.from({ length: 11 }, (_, offset) => todayYmd().y - 10 + offset).map(year => (
                  <option key={year} value={year}>{year}</option>
                ))}
              </select>
            </div>
            <button type="button" className="date-picker-nav" aria-label="Tháng sau" onClick={() => setView(addMonths(view, 1))}>
              <ChevronRight size={16} />
            </button>
            <button type="button" className="date-picker-nav" aria-label="Năm sau" onClick={() => setView(addMonths(view, 12))}>
              <ChevronsRight size={16} />
            </button>
          </div>

          <div className="date-picker-weekdays" aria-hidden="true">
            {WEEKDAYS.map(day => <span key={day}>{day}</span>)}
          </div>

          <div
            className="date-picker-grid date-range-grid"
            role="grid"
            aria-label={monthLabel}
            onMouseLeave={() => { if (picking === 'to') setHoverKey('') }}
          >
            {days.map(day => {
              const key = toKey(day)
              const outside = day.m !== view.m
              const dayDisabled = isDisabledDay(day)
              const isStart = Boolean(previewStart && key === previewStart)
              const isEnd = Boolean(previewEnd && key === previewEnd)
              const isSingle = isStart && isEnd
              const isInRange = Boolean(previewStart && previewEnd && key > previewStart && key < previewEnd)

              return (
                <button
                  key={key}
                  type="button"
                  role="gridcell"
                  aria-selected={isStart || isEnd || isInRange}
                  aria-label={`${day.d}/${day.m + 1}/${day.y}`}
                  disabled={dayDisabled}
                  className={[
                    'date-picker-day',
                    outside ? 'date-picker-day--outside' : '',
                    key === todayKey ? 'date-picker-day--today' : '',
                    isInRange ? 'date-picker-day--in-range' : '',
                    isStart && !isSingle ? 'date-picker-day--range-start' : '',
                    isEnd && !isSingle ? 'date-picker-day--range-end' : '',
                    isSingle ? 'date-picker-day--selected' : '',
                  ].filter(Boolean).join(' ')}
                  onMouseEnter={() => { if (picking === 'to' && !dayDisabled) setHoverKey(key) }}
                  onClick={() => handlePickDay(day)}
                >
                  {day.d}
                </button>
              )
            })}
          </div>

          <div className="date-picker-foot">
            <span>
              <button type="button" className="date-picker-link" disabled={isDisabledDay(todayYmd())} onClick={pickToday}>
                Hôm nay
              </button>
              {clearable && hasValue && onClear && (
                <button
                  type="button"
                  className="date-picker-link date-picker-link--muted"
                  onClick={() => {
                    setDraftFrom('')
                    setDraftTo('')
                    onClear()
                    close()
                  }}
                >
                  Xóa
                </button>
              )}
            </span>
            <button type="button" className="date-picker-link date-picker-link--muted" onClick={() => close()}>
              Đóng
            </button>
          </div>
        </div>,
        document.body,
      )}
    </div>
  )
}
