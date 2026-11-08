import { useState } from 'react'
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

/**
 * Trạng thái chọn khoảng thời gian: lựa chọn nhanh, khoảng tùy chọn và cách chia biểu đồ. Cách chia đã chọn không
 * còn hợp lệ với khoảng mới (ví dụ chia theo ngày cho cả năm) thì tự quay về chia tự động.
 */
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
    if (next === 'custom' && candidate) setCustom(candidate) // mở tùy chọn từ đúng khoảng đang xem
    setPresetState(next)
  }

  const selection: PeriodSelection = { preset, range, days, granularity, error }
  return { selection, custom, setCustom, setPreset, granularityChoice, setGranularityChoice, today }
}

type PeriodState = ReturnType<typeof usePeriod>

/** Hàng chọn nhanh, ô ngày tùy chọn và lựa chọn chia biểu đồ. */
export default function PeriodPicker({ period, allowAll = false, showGranularity = true }: {
  period: PeriodState; allowAll?: boolean; showGranularity?: boolean
}) {
  const { selection, custom, setCustom, setPreset, granularityChoice, setGranularityChoice, today } = period
  const presets = allowAll ? [{ key: 'all' as PeriodPreset, label: 'Tất cả thời gian' }, ...PRESETS] : PRESETS
  return (
    <div className="ps-picker">
      <div className="ps-presets" role="tablist" aria-label="Khoảng thời gian">
        {presets.map(item => (
          <button key={item.key} type="button" role="tab" aria-selected={selection.preset === item.key}
            className={`ps-preset${selection.preset === item.key ? ' is-active' : ''}`} onClick={() => setPreset(item.key)}>
            {item.label}
          </button>
        ))}
        {showGranularity && selection.range && (
          <label className="ps-granularity">
            <span>Chia theo</span>
            <select value={granularityChoice} onChange={event => setGranularityChoice(event.target.value as Granularity | 'AUTO')}>
              <option value="AUTO">Tự động ({GRANULARITY_LABEL[autoGranularity(selection.days)].toLowerCase()})</option>
              {(['DAY', 'WEEK', 'MONTH'] as Granularity[]).map(g => (
                <option key={g} value={g} disabled={!granularityAllowed(g, selection.days)}>
                  {GRANULARITY_LABEL[g]}{granularityAllowed(g, selection.days) ? '' : ' (khoảng quá dài)'}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      {selection.preset === 'custom' && (
        <div className="ps-custom">
          <label>Từ ngày <input type="date" value={custom.from} max={today} onChange={e => setCustom(c => ({ ...c, from: e.target.value }))} /></label>
          <label>Đến ngày <input type="date" value={custom.to} max={today} onChange={e => setCustom(c => ({ ...c, to: e.target.value }))} /></label>
          {selection.error && <span className="ps-error" role="alert">{selection.error}</span>}
        </div>
      )}
    </div>
  )
}
