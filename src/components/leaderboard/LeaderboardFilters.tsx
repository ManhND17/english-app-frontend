import type { LeaderboardMetric, LeaderboardPeriod } from '../../types'
import { METRIC_LABELS, PERIOD_LABELS } from './leaderboardLabels'

interface Props {
  metric: LeaderboardMetric
  period: LeaderboardPeriod
  disabled?: boolean
  onMetricChange: (metric: LeaderboardMetric) => void
  onPeriodChange: (period: LeaderboardPeriod) => void
}

export default function LeaderboardFilters({ metric, period, disabled = false, onMetricChange, onPeriodChange }: Props) {
  return (
    <>
      <select
        className="tm-select"
        aria-label="Tiêu chí xếp hạng"
        value={metric}
        disabled={disabled}
        onChange={event => onMetricChange(event.target.value as LeaderboardMetric)}
      >
        {(Object.keys(METRIC_LABELS) as LeaderboardMetric[]).map(key => (
          <option key={key} value={key}>{METRIC_LABELS[key]}</option>
        ))}
      </select>
      <select
        className="tm-select"
        aria-label="Kỳ xếp hạng"
        value={period}
        disabled={disabled}
        onChange={event => onPeriodChange(event.target.value as LeaderboardPeriod)}
      >
        {(Object.keys(PERIOD_LABELS) as LeaderboardPeriod[]).map(key => (
          <option key={key} value={key}>{PERIOD_LABELS[key]}</option>
        ))}
      </select>
    </>
  )
}
