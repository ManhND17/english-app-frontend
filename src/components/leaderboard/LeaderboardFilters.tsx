import { useState } from 'react'
import DateRangePresetControl, { type DateRangePresetOption } from '../common/DateRangePresetControl'
import type { LeaderboardMetric, LeaderboardPeriod } from '../../types'
import { type DateRange, todayKey } from '../../utils/dateRange'
import { localPeriodBounds, METRIC_LABELS, PERIOD_LABELS } from './leaderboardLabels'

export interface LeaderboardFiltersProps {
  metric: LeaderboardMetric
  period: LeaderboardPeriod
  customRange: DateRange | null
  disabled?: boolean
  onMetricChange: (metric: LeaderboardMetric) => void
  onPeriodChange: (period: LeaderboardPeriod) => void
  onCustomRangeChange: (range: DateRange | null) => void
}

const PERIOD_OPTIONS: DateRangePresetOption<LeaderboardPeriod>[] = (
  Object.keys(PERIOD_LABELS) as LeaderboardPeriod[]
).map(key => ({ value: key, label: PERIOD_LABELS[key] }))

export default function LeaderboardFilters({
  metric,
  period,
  customRange,
  disabled = false,
  onMetricChange,
  onPeriodChange,
  onCustomRangeChange,
}: LeaderboardFiltersProps) {
  const [customMode, setCustomMode] = useState(Boolean(customRange))
  const today = todayKey()
  const isCustom = customMode || Boolean(customRange)
  const isAllTime = !isCustom && period === 'ALL_TIME'

  const activeRange: DateRange | null = isCustom
    ? customRange
    : isAllTime
      ? null
      : (() => {
          const bounds = localPeriodBounds(period)
          return { from: bounds.start, to: bounds.end }
        })()

  return (
    <div className="lb-filters">
      <div className="lb-segmented" role="group" aria-label="Tiêu chí xếp hạng">
        {(Object.keys(METRIC_LABELS) as LeaderboardMetric[]).map(key => (
          <button
            key={key}
            type="button"
            disabled={disabled}
            aria-pressed={metric === key}
            className={`lb-segmented-btn${metric === key ? ' active' : ''}`}
            onClick={() => onMetricChange(key)}
          >
            {METRIC_LABELS[key]}
          </button>
        ))}
      </div>

      <DateRangePresetControl<LeaderboardPeriod>
        presets={PERIOD_OPTIONS}
        preset={isCustom ? 'CUSTOM' : period}
        range={activeRange}
        hidePicker={isAllTime}
        placeholder="Chọn khoảng ngày"
        max={today}
        disabled={disabled}
        selectAriaLabel="Kỳ xếp hạng"
        pickerAriaLabel="Chọn ngày bắt đầu và ngày kết thúc"
        onPresetChange={next => {
          setCustomMode(false)
          onCustomRangeChange(null)
          onPeriodChange(next)
        }}
        onCustomSelect={() => {
          setCustomMode(true)
          onCustomRangeChange(null)
        }}
        onCustomRangeChange={range => {
          setCustomMode(true)
          onCustomRangeChange(range)
        }}
      />
    </div>
  )
}
