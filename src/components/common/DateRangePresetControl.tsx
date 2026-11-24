import { useState } from 'react'
import { type DateRange, todayKey } from '../../utils/dateRange'
import DateRangePicker from './DateRangePicker'

export interface DateRangePresetOption<T extends string = string> {
  value: T
  label: string
}

export interface DateRangePresetControlProps<T extends string = string> {
  presets: DateRangePresetOption<T>[]
  /** Active preset key, or 'CUSTOM' when a custom date range is selected. */
  preset: T | 'CUSTOM'
  /** Active date range displayed in the calendar trigger; null represents "all time / no date filter". */
  range: DateRange | null
  /** Initial range used when switching to "Tùy chọn ngày…" from an empty (all-time) state. */
  customSeedRange?: DateRange
  customLabel?: string
  placeholder?: string
  min?: string
  max?: string
  disabled?: boolean
  clearable?: boolean
  /** Hides the inline calendar trigger (e.g. when "Tất cả" is selected). */
  hidePicker?: boolean
  selectAriaLabel?: string
  pickerAriaLabel?: string
  className?: string
  onPresetChange: (preset: T) => void
  /** Optional handler when user picks "Tùy chọn ngày…" without pre-filling a range yet. */
  onCustomSelect?: () => void
  onCustomRangeChange: (range: DateRange) => void
  onClear?: () => void
}

/**
 * Shared period preset dropdown + inline date range calendar trigger
 * (e.g. [ Hôm nay ▾ ] [ 📅 24/11/2026 → 24/11/2026 ]).
 */
export default function DateRangePresetControl<T extends string = string>({
  presets,
  preset,
  range,
  customSeedRange,
  customLabel = 'Tùy chọn ngày…',
  placeholder = 'Toàn thời gian',
  min,
  max,
  disabled = false,
  clearable = false,
  hidePicker = false,
  selectAriaLabel = 'Chọn khoảng thời gian',
  pickerAriaLabel = 'Chọn ngày bắt đầu và ngày kết thúc',
  className = '',
  onPresetChange,
  onCustomSelect,
  onCustomRangeChange,
  onClear,
}: DateRangePresetControlProps<T>) {
  const [openKey, setOpenKey] = useState(0)
  const today = todayKey()
  const maxLimit = max ?? today

  const handleSelectChange = (next: string) => {
    if (next === 'CUSTOM') {
      if (onCustomSelect) {
        onCustomSelect()
        setOpenKey(value => value + 1)
        return
      }
      const base = range ?? customSeedRange ?? { from: maxLimit, to: maxLimit }
      const clampedTo = maxLimit && base.to > maxLimit ? maxLimit : base.to
      const clampedFrom = base.from > clampedTo ? clampedTo : base.from
      onCustomRangeChange({ from: clampedFrom, to: clampedTo })
      setOpenKey(value => value + 1)
      return
    }
    setOpenKey(0)
    onPresetChange(next as T)
  }

  return (
    <div className={`drp-control ${className}`.trim()}>
      <select
        className="cm-select drp-select"
        aria-label={selectAriaLabel}
        value={preset}
        disabled={disabled}
        onChange={event => handleSelectChange(event.target.value)}
      >
        {presets.map(option => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
        <option value="CUSTOM">{customLabel}</option>
      </select>

      {!hidePicker && (
        <DateRangePicker
          key={openKey}
          value={range}
          min={min}
          max={max}
          disabled={disabled}
          clearable={clearable}
          placeholder={placeholder}
          autoOpen={openKey > 0}
          className="drp-picker"
          aria-label={pickerAriaLabel}
          onChange={onCustomRangeChange}
          onClear={onClear}
        />
      )}
    </div>
  )
}
