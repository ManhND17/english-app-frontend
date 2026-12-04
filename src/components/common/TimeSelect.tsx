import { Clock } from 'lucide-react'

export interface TimeSelectProps {
  /** 'HH:mm' (24h); '' = 00:00 shown until changed */
  value: string
  onChange: (value: string) => void
  id?: string
  disabled?: boolean
  invalid?: boolean
  minuteStep?: number
}

const pad = (value: number) => String(value).padStart(2, '0')
const HOURS = Array.from({ length: 24 }, (_, hour) => hour)

/** Native time inputs follow the OS locale and show 12h (SA/CH) on Vietnamese systems, so hour and minute are picked separately. */
export default function TimeSelect({ value, onChange, id, disabled = false, invalid = false, minuteStep = 5 }: Readonly<TimeSelectProps>) {
  const match = value.match(/^(\d{1,2}):(\d{2})/)
  const hour = match ? Number(match[1]) : 0
  const minute = match ? Number(match[2]) : 0
  const steps = Array.from({ length: Math.ceil(60 / minuteStep) }, (_, index) => index * minuteStep)
  const minutes = steps.includes(minute) ? steps : [...steps, minute].sort((a, b) => a - b)

  return (
    <div className={`time-select cf-input${invalid ? ' cf-input--error' : ''}${disabled ? ' time-select--disabled' : ''}`}>
      <Clock size={15} aria-hidden="true" />
      <select id={id} aria-label="Giờ" value={hour} disabled={disabled} onChange={event => onChange(`${pad(Number(event.target.value))}:${pad(minute)}`)}>
        {HOURS.map(item => <option key={item} value={item}>{pad(item)}</option>)}
      </select>
      <b aria-hidden="true">:</b>
      <select aria-label="Phút" value={minute} disabled={disabled} onChange={event => onChange(`${pad(hour)}:${pad(Number(event.target.value))}`)}>
        {minutes.map(item => <option key={item} value={item}>{pad(item)}</option>)}
      </select>
    </div>
  )
}
