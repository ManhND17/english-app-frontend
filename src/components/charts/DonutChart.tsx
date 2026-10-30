import { useId, useState } from 'react'
import { formatNumber } from '../../utils/format'
import type { ChartTone } from './ColumnChart'

export interface DonutSegment {
  key: string
  label: string
  value: number
  tone: ChartTone
  hint?: string
}

export interface DonutChartProps {
  segments: DonutSegment[]
  centerLabel: string
  centerValue?: string
  title: string
  unit?: string
  surface?: 'light' | 'dark'
}

const SIZE = 192
const STROKE = 24
const HOVER_STROKE = 29
const RADIUS = (SIZE - HOVER_STROKE) / 2
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

const TONE_STOPS: Record<ChartTone, [string, string]> = {
  brand: ['#ffb067', '#ea580c'],
  blue: ['#93c5fd', '#2563eb'],
  emerald: ['#6ee7b7', '#059669'],
  violet: ['#ddd6fe', '#8b5cf6'],
  amber: ['#fde68a', '#f59e0b'],
  rose: ['#fda4af', '#e11d48'],
  cyan: ['#67e8f9', '#0891b2'],
  slate: ['#cbd5e1', '#64748b'],
}

export default function DonutChart({
  segments,
  centerLabel,
  centerValue,
  title,
  unit = '',
  surface = 'light',
}: DonutChartProps) {
  const chartId = useId().replace(/:/g, '')
  const [hoveredKey, setHoveredKey] = useState<string | null>(null)
  const total = segments.reduce((sum, seg) => sum + Math.max(0, seg.value), 0)
  const activeSegment = segments.find(seg => seg.key === hoveredKey) ?? null
  const positiveCount = segments.filter(seg => seg.value > 0).length

  let cumulativeFraction = 0
  const arcs = segments.map(seg => {
    const safeValue = Math.max(0, seg.value)
    const fraction = total > 0 ? safeValue / total : 0
    const gap = positiveCount > 1 && fraction > 0.02 ? 4 : 0
    const dashLength = Math.max(0, fraction * CIRCUMFERENCE - gap)
    const dashOffset = -cumulativeFraction * CIRCUMFERENCE
    cumulativeFraction += fraction
    return {
      ...seg,
      fraction,
      percent: total > 0 ? Math.round(fraction * 100) : 0,
      dashArray: `${dashLength} ${CIRCUMFERENCE}`,
      dashOffset,
    }
  })

  const displayCenterValue = activeSegment
    ? `${formatNumber(activeSegment.value)}${unit ? ` ${unit}` : ''}`
    : (centerValue ?? `${formatNumber(total)}${unit ? ` ${unit}` : ''}`)
  const displayCenterLabel = activeSegment
    ? `${activeSegment.label} · ${arcs.find(a => a.key === activeSegment.key)?.percent ?? 0}%`
    : centerLabel

  return (
    <div className={`donut-chart${surface === 'dark' ? ' donut-chart--dark' : ''}`}>
      <div className="donut-chart-ring-wrap">
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="donut-chart-svg" role="img" aria-label={title}>
          <defs>
            {(Object.keys(TONE_STOPS) as ChartTone[]).map(tone => (
              <linearGradient key={tone} id={`${chartId}-${tone}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor={TONE_STOPS[tone][0]} />
                <stop offset="100%" stopColor={TONE_STOPS[tone][1]} />
              </linearGradient>
            ))}
          </defs>
          <circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="none"
            className="donut-chart-track"
            strokeWidth={STROKE}
          />
          {total > 0 && arcs.map(arc => {
            if (arc.value <= 0) return null
            const isHovered = hoveredKey === arc.key
            const isDimmed = hoveredKey !== null && !isHovered
            return (
              <circle
                key={arc.key}
                cx={SIZE / 2}
                cy={SIZE / 2}
                r={RADIUS}
                fill="none"
                stroke={`url(#${chartId}-${arc.tone})`}
                strokeWidth={isHovered ? HOVER_STROKE : STROKE}
                strokeDasharray={arc.dashArray}
                strokeDashoffset={arc.dashOffset}
                strokeLinecap="round"
                transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
                className={`donut-chart-arc donut-chart-arc--${arc.tone}${isDimmed ? ' is-dimmed' : ''}`}
                tabIndex={0}
                role="button"
                aria-label={`${arc.label}: ${formatNumber(arc.value)} (${arc.percent}%)`}
                onMouseEnter={() => setHoveredKey(arc.key)}
                onMouseLeave={() => setHoveredKey(null)}
                onFocus={() => setHoveredKey(arc.key)}
                onBlur={() => setHoveredKey(null)}
              />
            )
          })}
        </svg>
        <div className="donut-chart-center" aria-live="polite">
          <strong>{displayCenterValue}</strong>
          <span>{displayCenterLabel}</span>
        </div>
      </div>

      <ul className="donut-chart-legend">
        {arcs.map(arc => (
          <li
            key={arc.key}
            className={`donut-legend-item${hoveredKey === arc.key ? ' is-active' : ''}`}
            onMouseEnter={() => setHoveredKey(arc.key)}
            onMouseLeave={() => setHoveredKey(null)}
          >
            <span className={`donut-legend-dot donut-legend-dot--${arc.tone}`} aria-hidden="true" />
            <span className="donut-legend-text">
              <strong>{arc.label}</strong>
              {arc.hint && <small>{arc.hint}</small>}
            </span>
            <span className="donut-legend-nums">
              <b>{formatNumber(arc.value)}</b>
              <small>{arc.percent}%</small>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
