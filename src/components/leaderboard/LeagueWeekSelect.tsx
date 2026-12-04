import type { LeagueWeek } from '../../types'
import { leagueWeekLabel } from './leaderboardLabels'

export interface LeagueWeekSelectProps {
  weeks: LeagueWeek[]
  value: string
  disabled?: boolean
  onChange: (weekStart: string) => void
}

export default function LeagueWeekSelect({ weeks, value, disabled = false, onChange }: LeagueWeekSelectProps) {
  return (
    <select
      className="cm-select lb-week-select"
      aria-label="Chọn tuần giải đấu"
      value={value}
      disabled={disabled || weeks.length === 0}
      onChange={event => onChange(event.target.value)}
    >
      {weeks.map(week => (
        <option key={week.weekStart} value={week.weekStart}>{leagueWeekLabel(week)}</option>
      ))}
    </select>
  )
}
