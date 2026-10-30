import { useId } from 'react'
import type { ChartTone } from './ColumnChart'

export interface RadialGaugeProps {
  percent: number
  tone: ChartTone
  size?: number
  stroke?: number
  label?: string
  caption?: string
}

const TONE_STOPS: Record<ChartTone, [string, string]> = {
  brand: ['#fdba74', '#ea580c'],
  blue: ['#93c5fd', '#2563eb'],
  emerald: ['#6ee7b7', '#059669'],
  violet: ['#c4b5fd', '#7c3aed'],
  amber: ['#fcd34d', '#d97706'],
  rose: ['#fda4af', '#e11d48'],
  cyan: ['#67e8f9', '#0891b2'],
  slate: ['#cbd5e1', '#475569'],
}

export default function RadialGauge({ percent, tone, size = 64, stroke = 7, label, caption }: RadialGaugeProps) {
  const gradientId = useId().replace(/:/g, '')
  const safePercent = Math.max(0, Math.min(100, Number.isFinite(percent) ? percent : 0))
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const [fromColor, toColor] = TONE_STOPS[tone]

  return (
    <div className="radial-gauge" role="img" aria-label={`${caption ?? 'Tỷ lệ'}: ${Math.round(safePercent)}%`}>
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size}>
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={fromColor} />
            <stop offset="100%" stopColor={toColor} />
          </linearGradient>
        </defs>
        <circle className="radial-gauge-track" cx={size / 2} cy={size / 2} r={radius} strokeWidth={stroke} />
        <circle
          className="radial-gauge-value"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={stroke}
          stroke={`url(#${gradientId})`}
          strokeDasharray={`${(safePercent / 100) * circumference} ${circumference}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <span className="radial-gauge-label">{label ?? `${Math.round(safePercent)}%`}</span>
    </div>
  )
}

