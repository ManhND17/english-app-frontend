import { useState } from 'react'
import DateRangePresetControl, { type DateRangePresetOption } from '../../common/DateRangePresetControl'
import { addDays, formatRange, fromKey, toKey, todayKey, type DateRange } from '../../../utils/dateRange'

export type PeriodMode = 'all' | 'today' | '7d' | '30d' | 'month' | 'CUSTOM'

/** The chosen period as inclusive 'YYYY-MM-DD' days; both empty = all history. */
export interface Period {
  from?: string
  to?: string
  /** Why the period cannot be used yet (an unfinished custom range); null when it can. */
  error: string | null
}

const PRESET_OPTIONS: DateRangePresetOption<Exclude<PeriodMode, 'CUSTOM'>>[] = [
  { value: 'all', label: 'Toàn bộ lịch sử' },
  { value: 'today', label: 'Hôm nay' },
  { value: '7d', label: '7 ngày gần đây' },
  { value: '30d', label: '30 ngày gần đây' },
  { value: 'month', label: 'Tháng này' },
]

function presetRange(mode: Exclude<PeriodMode, 'CUSTOM'>, today: string): DateRange | null {
  if (mode === 'all') return null
  if (mode === 'today') return { from: today, to: today }
  if (mode === '7d') return { from: addDays(today, -6), to: today }
  if (mode === '30d') return { from: addDays(today, -29), to: today }
  const current = fromKey(today)
  return { from: toKey(new Date(current.getFullYear(), current.getMonth(), 1)), to: today }
}

/** Period state: all history, a quick preset, or a custom date range. */
export function usePeriodFilter() {
  const today = todayKey()
  const [mode, setMode] = useState<PeriodMode>('all')
  const [customRange, setCustomRange] = useState<DateRange>({ from: addDays(today, -29), to: today })

  const activeRange = mode === 'CUSTOM' ? customRange : presetRange(mode, today)
  const period: Period = activeRange
    ? { from: activeRange.from, to: activeRange.to, error: null }
    : { error: null }

  return { mode, setMode, customRange, setCustomRange, activeRange, period, today }
}

type State = ReturnType<typeof usePeriodFilter>

export default function PeriodFilter({ state }: { state: State }) {
  const { mode, setMode, customRange, setCustomRange, activeRange, today } = state

  return (
    <div className="me-period">
      <DateRangePresetControl<Exclude<PeriodMode, 'CUSTOM'>>
        presets={PRESET_OPTIONS}
        preset={mode}
        range={activeRange}
        customSeedRange={customRange}
        max={today}
        clearable
        placeholder="Toàn bộ lịch sử"
        selectAriaLabel="Kỳ thống kê"
        pickerAriaLabel="Chọn ngày bắt đầu và ngày kết thúc"
        onPresetChange={next => setMode(next)}
        onCustomRangeChange={range => {
          setCustomRange(range)
          setMode('CUSTOM')
        }}
        onClear={() => setMode('all')}
      />
      <p className="me-period-summary">
        Đang xem: <b>{activeRange ? formatRange(activeRange) : 'toàn bộ lịch sử'}</b>
      </p>
    </div>
  )
}
