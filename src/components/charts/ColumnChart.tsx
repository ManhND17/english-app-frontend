import { useId, useMemo, useState } from 'react'

export type ChartTone = 'brand' | 'blue' | 'emerald' | 'violet' | 'amber' | 'rose' | 'cyan' | 'slate'

export interface ColumnDatum {
  key: string
  label: string
  value: number
  details?: string[]
  highlight?: boolean
  tone?: ChartTone
}

export interface ColumnChartProps {
  data: ColumnDatum[]
  title: string
  valueLabel: string
  height?: number
  labelEvery?: number
  tone?: ChartTone
}

const VIEW_WIDTH = 680
const PAD = { top: 16, right: 10, bottom: 28, left: 36 }
const MAX_BAR = 38
const RADIUS = 6

const TONE_GRADIENTS: Record<ChartTone, [string, string]> = {
  brand: ['#ff8a3d', '#e03e00'],
  blue: ['#60a5fa', '#2563eb'],
  emerald: ['#34d399', '#059669'],
  violet: ['#a78bfa', '#7c3aed'],
  amber: ['#fbbf24', '#d97706'],
  rose: ['#fb7185', '#e11d48'],
  cyan: ['#22d3ee', '#0891b2'],
  slate: ['#94a3b8', '#475569'],
}

function niceMax(value: number) {
  if (value <= 4) return 4
  const candidates = [8, 12, 16, 20, 24, 32, 40, 60, 80, 100, 120, 160, 200, 300, 400, 600, 800, 1000, 1200, 1600, 2000]
  const found = candidates.find(c => c >= value)
  if (found) return found
  const step = Math.pow(10, Math.floor(Math.log10(value)))
  return Math.ceil(value / (step * 4)) * (step * 4)
}

function columnPath(x: number, y: number, width: number, height: number) {
  if (height <= 0) return ''
  const r = Math.min(RADIUS, width / 2, height)
  const base = y + height
  return `M${x},${base}V${y + r}Q${x},${y} ${x + r},${y}H${x + width - r}Q${x + width},${y} ${x + width},${y + r}V${base}Z`
}

export default function ColumnChart({
  data,
  title,
  valueLabel,
  height = 204,
  labelEvery = 1,
  tone = 'brand',
}: ColumnChartProps) {
  const chartId = useId().replace(/:/g, '')
  const [active, setActive] = useState<number | null>(null)
  const plotWidth = VIEW_WIDTH - PAD.left - PAD.right
  const plotHeight = height - PAD.top - PAD.bottom
  const max = useMemo(() => niceMax(Math.max(0, ...data.map(item => item.value))), [data])
  const ticks = [0, 0.25, 0.5, 0.75, 1].map(ratio => Math.round(max * ratio))
  const band = data.length > 0 ? plotWidth / data.length : plotWidth
  const barWidth = Math.min(MAX_BAR, band * 0.56)
  const y = (value: number) => PAD.top + plotHeight - (value / max) * plotHeight
  const activeItem = active === null ? null : data[active]

  return (
    <figure className="column-chart">
      <div className="column-chart-canvas">
        <svg viewBox={`0 0 ${VIEW_WIDTH} ${height}`} role="img" aria-label={title}>
          <defs>
            {(Object.keys(TONE_GRADIENTS) as ChartTone[]).map(key => {
              const [topColor, bottomColor] = TONE_GRADIENTS[key]
              return (
                <linearGradient key={key} id={`${chartId}-${key}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={topColor} />
                  <stop offset="100%" stopColor={bottomColor} />
                </linearGradient>
              )
            })}
          </defs>
          {ticks.map((tick, idx) => (
            <g key={`${idx}-${tick}`}>
              <line className="column-chart-grid" x1={PAD.left} x2={VIEW_WIDTH - PAD.right} y1={y(tick)} y2={y(tick)} />
              <text className="column-chart-tick" x={PAD.left - 8} y={y(tick)} dy="0.32em" textAnchor="end">{tick}</text>
            </g>
          ))}
          {data.map((item, index) => {
            const x = PAD.left + index * band + (band - barWidth) / 2
            const top = y(item.value)
            const barTone = item.tone ?? tone
            return (
              <g
                key={item.key}
                className={`column-chart-col${active === index ? ' is-active' : ''}${item.highlight ? ' is-highlight' : ''}`}
                tabIndex={0}
                role="button"
                aria-label={`${item.label}: ${item.value} ${valueLabel}`}
                onMouseEnter={() => setActive(index)}
                onMouseLeave={() => setActive(null)}
                onFocus={() => setActive(index)}
                onBlur={() => setActive(null)}
              >
                <rect className="column-chart-hit" x={PAD.left + index * band} y={PAD.top} width={band} height={plotHeight} />
                <path
                  className="column-chart-bar"
                  fill={`url(#${chartId}-${barTone})`}
                  d={columnPath(x, top, barWidth, PAD.top + plotHeight - top)}
                />
                {item.value > 0 && data.length <= 8 && (
                  <text
                    className="column-chart-val"
                    x={PAD.left + index * band + band / 2}
                    y={Math.max(12, top - 6)}
                    textAnchor="middle"
                  >
                    {item.value}
                  </text>
                )}
                {index % labelEvery === 0 && (
                  <text className="column-chart-label" x={PAD.left + index * band + band / 2} y={height - 8} textAnchor="middle">{item.label}</text>
                )}
              </g>
            )
          })}
        </svg>

        {activeItem && active !== null && (
          <div
            className="column-chart-tooltip"
            style={{ left: `${((PAD.left + active * band + band / 2) / VIEW_WIDTH) * 100}%`, top: `${(y(activeItem.value) / height) * 100}%` }}
            role="status"
          >
            <strong>{activeItem.value} {valueLabel}</strong>
            <span>{activeItem.label}</span>
            {activeItem.details?.map(line => <span key={line}>{line}</span>)}
          </div>
        )}
      </div>

      <table className="visually-hidden">
        <caption>{title}</caption>
        <thead><tr><th scope="col">Nhãn</th><th scope="col">{valueLabel}</th></tr></thead>
        <tbody>{data.map(item => <tr key={item.key}><td>{item.label}</td><td>{item.value}</td></tr>)}</tbody>
      </table>
    </figure>
  )
}
