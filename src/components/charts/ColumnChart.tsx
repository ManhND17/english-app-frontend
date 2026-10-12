import { useMemo, useState } from 'react'

export interface ColumnDatum {
  key: string
  /** Axis label under the column. */
  label: string
  value: number
  /** Extra tooltip lines, e.g. "Đã chấm: 12". */
  details?: string[]
  /** Highlight (e.g. today) with the stronger accent. */
  highlight?: boolean
}

export interface ColumnChartProps {
  data: ColumnDatum[]
  /** Accessible name / table caption. */
  title: string
  valueLabel: string
  height?: number
  /** Show every n-th x label (1 = all). */
  labelEvery?: number
}

const VIEW_WIDTH = 640
const PAD = { top: 16, right: 8, bottom: 28, left: 32 }
const MAX_BAR = 24
const RADIUS = 4

/** Rounds the axis maximum up to a clean step so ticks read 0 / 5 / 10 … */
function niceMax(value: number) {
  if (value <= 0) return 4
  const step = Math.pow(10, Math.floor(Math.log10(value)))
  const units = [1, 2, 2.5, 5, 10].map(unit => unit * step)
  const tick = units.find(unit => value / unit <= 4) ?? step * 10
  return Math.ceil(value / tick) * tick
}

/** Column with a 4px rounded data end and a square baseline. */
function columnPath(x: number, y: number, width: number, height: number) {
  if (height <= 0) return ''
  const r = Math.min(RADIUS, width / 2, height)
  const base = y + height
  return `M${x},${base}V${y + r}Q${x},${y} ${x + r},${y}H${x + width - r}Q${x + width},${y} ${x + width},${y + r}V${base}Z`
}

/** Single-series column chart (SVG) with hover/focus tooltip and a hidden data table. */
export default function ColumnChart({ data, title, valueLabel, height = 220, labelEvery = 1 }: ColumnChartProps) {
  const [active, setActive] = useState<number | null>(null)
  const plotWidth = VIEW_WIDTH - PAD.left - PAD.right
  const plotHeight = height - PAD.top - PAD.bottom
  const max = useMemo(() => niceMax(Math.max(0, ...data.map(item => item.value))), [data])
  const ticks = [0, 0.25, 0.5, 0.75, 1].map(ratio => Math.round(max * ratio))
  const band = data.length > 0 ? plotWidth / data.length : plotWidth
  const barWidth = Math.min(MAX_BAR, band * 0.62)
  const y = (value: number) => PAD.top + plotHeight - (value / max) * plotHeight
  const activeItem = active === null ? null : data[active]

  return (
    <figure className="column-chart">
      <div className="column-chart-canvas">
        <svg viewBox={`0 0 ${VIEW_WIDTH} ${height}`} role="img" aria-label={title}>
          {ticks.map(tick => (
            <g key={tick}>
              <line className="column-chart-grid" x1={PAD.left} x2={VIEW_WIDTH - PAD.right} y1={y(tick)} y2={y(tick)} />
              <text className="column-chart-tick" x={PAD.left - 8} y={y(tick)} dy="0.32em" textAnchor="end">{tick}</text>
            </g>
          ))}
          {data.map((item, index) => {
            const x = PAD.left + index * band + (band - barWidth) / 2
            const top = y(item.value)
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
                {/* Hit target spans the whole band, larger than the bar itself. */}
                <rect className="column-chart-hit" x={PAD.left + index * band} y={PAD.top} width={band} height={plotHeight} />
                <path className="column-chart-bar" d={columnPath(x, top, barWidth, PAD.top + plotHeight - top)} />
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
        <thead><tr><th scope="col">Ngày</th><th scope="col">{valueLabel}</th></tr></thead>
        <tbody>{data.map(item => <tr key={item.key}><td>{item.label}</td><td>{item.value}</td></tr>)}</tbody>
      </table>
    </figure>
  )
}
