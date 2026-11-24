import { useState } from 'react'
import DateRangePicker from '../common/DateRangePicker'
import {
  GRANULARITY_LABEL, PRESETS, autoGranularity, daysBetween, granularityAllowed, resolveRange, todayKey, validateRange,
  type DateRange, type Granularity, type StatsPreset,
} from '../../utils/dateRange'

export type PeriodPreset = StatsPreset | 'all'

export interface PeriodSelection {
  preset: PeriodPreset
  /** null khi chọn "Tất cả thời gian" hoặc khoảng tùy chọn chưa hợp lệ. */
  range: DateRange | null
  days: number
  granularity: Granularity
  error: string | null
}

export function usePeriod(initial: PeriodPreset = '30d') {
  const today = todayKey()
  const [preset, setPresetState] = useState<PeriodPreset>(initial)
  const [custom, setCustom] = useState<DateRange>(() => resolveRange('30d', { from: today, to: today }, today))
  const [granularityChoice, setGranularityChoice] = useState<Granularity | 'AUTO'>('AUTO')

  const candidate = preset === 'all' ? null : resolveRange(preset, custom, today)
  const error = preset === 'custom' && candidate ? validateRange(candidate, today) : null
  const range = error ? null : candidate
  const days = range ? daysBetween(range.from, range.to) : 0
  const granularity: Granularity = granularityChoice !== 'AUTO' && range && granularityAllowed(granularityChoice, days)
    ? granularityChoice
    : autoGranularity(days)

  const setPreset = (next: PeriodPreset) => {
    if (next === 'custom' && candidate) setCustom(candidate)
    setPresetState(next)
  }

  const selection: PeriodSelection = { preset, range, days, granularity, error }
  return { selection, custom, setCustom, setPreset, granularityChoice, setGranularityChoice, today }
}

type PeriodState = ReturnType<typeof usePeriod>

interface PeriodPickerProps {
  period: PeriodState
  allowAll?: boolean
  showGranularity?: boolean
}

export default function PeriodPicker({ period, allowAll = false, showGranularity = true }: PeriodPickerProps) {
  const { selection, custom, setCustom, setPreset, granularityChoice, setGranularityChoice, today } = period
  const presets = allowAll ? [{ key: 'all' as PeriodPreset, label: 'Tất cả thời gian' }, ...PRESETS] : PRESETS

  return (
    <div className="ps-picker">
      <div className="ps-presets" role="tablist" aria-label="Khoảng thời gian">
        {presets.map(item => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={selection.preset === item.key}
            className={`ps-preset${selection.preset === item.key ? ' is-active' : ''}`}
            onClick={() => setPreset(item.key)}
          >
            {item.label}
          </button>
        ))}

        {selection.preset === 'custom' && (
          <DateRangePicker
            value={custom}
            max={today}
            invalid={Boolean(selection.error)}
            autoOpen
            onChange={setCustom}
          />
        )}

        {showGranularity && selection.range && (
          <label className="ps-granularity">
            <span>Xem theo</span>
            <select value={selection.granularity} onChange={event => setGranularityChoice(event.target.value as Granularity)}>
              {(['DAY', 'WEEK', 'MONTH'] as Granularity[]).map(g => (
                <option key={g} value={g} disabled={!granularityAllowed(g, selection.days)}>
                  Theo {GRANULARITY_LABEL[g].toLowerCase()}{granularityAllowed(g, selection.days) ? '' : ' (quá dài)'}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      {selection.preset === 'custom' && selection.error && (
        <span className="ps-error" role="alert">{selection.error}</span>
      )}
    </div>
  )
}
