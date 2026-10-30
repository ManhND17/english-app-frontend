import { useId, useMemo, useState } from 'react'
import { formatNumber } from '../../utils/format'
import type { ChartTone } from './ColumnChart'

export interface AreaTrendDatum {
  key: string
  label: string
  value: number
  details?: string[]
}

export interface AreaTrendChartProps {
  data: AreaTrendDatum[]
  title: string
  valueLabel: string
  tone?: ChartTone
  height?: number
  labelEvery?: number
}

const VIEW_WIDTH = 680
const PAD = { top: 18, right: 14, bottom: 28, left: 36 }

const TONE_STROKES: Record<ChartTone, { stroke: string; fillTop: string; fillBottom: string }> = {
  brand: { stroke: '#ea580c', fillTop: 'rgba(234, 88, 12, 0.32)', fillBottom: 'rgba(234, 88, 12, 0.01)' },
  blue: { stroke: '#2563eb', fillTop: 'rgba(37, 99, 235, 0.32)', fillBottom: 'rgba(37, 99, 235, 0.01)' },
  emerald: { stroke: '#059669', fillTop: 'rgba(5, 150, 105, 0.32)', fillBottom: 'rgba(5, 150, 105, 0.01)' },
  violet: { stroke: '#7c3aed', fillTop: 'rgba(124, 58, 237, 0.32)', fillBottom: 'rgba(124, 58, 237, 0.01)' },
  amber: { stroke: '#d97706', fillTop: 'rgba(217, 119, 6, 0.32)', fillBottom: 'rgba(217, 119, 6, 0.01)' },
  rose: { stroke: '#e11d48', fillTop: 'rgba(225, 29, 72, 0.32)', fillBottom: 'rgba(225, 29, 72, 0.01)' },
  cyan: { stroke: '#0891b2', fillTop: 'rgba(8, 145, 178, 0.32)', fillBottom: 'rgba(8, 145, 178, 0.01)' },
  slate: { stroke: '#475569', fillTop: 'rgba(71, 85, 105, 0.28)', fillBottom: 'rgba(71, 85, 105, 0.01)' },
}

function niceMax(value: number) {
  if (value <= 4) return 4
  const candidates = [8, 12, 16, 20, 24, 32, 40, 60, 80, 100, 160, 200, 400, 800, 1200]
  const found = candidates.find(c => c >= value)
  if (found) return found
  const step = Math.pow(10, Math.floor(Math.log10(value)))
  return Math.ceil(value / (step * 4)) * (step * 4)
}

function smoothPath(points: Array<{ x: number; y: number }>, baselineY: number) {
  if (points.length === 0) return { line: '', area: '' }
  if (points.length === 1) {
    const p = points[0]
    return {
      line: `M${p.x},${p.y}L${p.x + 1},${p.y}`,
      area: `M${p.x},${baselineY}L${p.x},${p.y}L${p.x},${baselineY}Z`,
    }
  }
  let line = `M${points[0].x},${points[0].y}`
  for (let i = 0; i < points.length - 1; i++) {
    const current = points[i]
    const next = points[i + 1]
    const midX = (current.x + next.x) / 2
    line += ` C${midX},${current.y} ${midX},${next.y} ${next.x},${next.y}`
  }
  const first = points[0]
  const last = points[points.length - 1]
  const area = `${line} L${last.x},${baselineY} L${first.x},${baselineY} Z`
  return { line, area }
}

export default function AreaTrendChart({
  data,
  title,
  valueLabel,
  tone = 'emerald',
  height = 204,
  labelEvery = 2,
}: AreaTrendChartProps) {
  const gradId = useId().replace(/:/g, '')
  const [active, setActive] = useState<number | null>(null)
  const plotWidth = VIEW_WIDTH - PAD.left - PAD.right
  const plotHeight = height - PAD.top - PAD.bottom
  const baselineY = PAD.top + plotHeight
  const max = useMemo(() => niceMax(Math.max(0, ...data.map(d => d.value))), [data])
  const ticks = [0, 0.25, 0.5, 0.75, 1].map(ratio => Math.round(max * ratio))
  const palette = TONE_STROKES[tone]

  const points = useMemo(() => {
    const count = data.length
    return data.map((item, idx) => ({
      x: PAD.left + (count > 1 ? (idx / (count - 1)) * plotWidth : plotWidth / 2),
      y: baselineY - (item.value / max) * plotHeight,
      item,
    }))
  }, [baselineY, data, max, plotHeight, plotWidth])

  const { line, area } = useMemo(() => smoothPath(points, baselineY), [baselineY, points])
  const bandWidth = data.length > 1 ? plotWidth / (data.length - 1) : plotWidth
  const activePoint = active === null ? null : points[active]

  return (
    <figure className="area-chart">
      <div className="area-chart-canvas">
        <svg viewBox={`0 0 ${VIEW_WIDTH} ${height}`} role="img" aria-label={title}>
          <defs>
            <linearGradient id={`${gradId}-fill`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={palette.fillTop} />
              <stop offset="100%" stopColor={palette.fillBottom} />
            </linearGradient>
          </defs>

          {ticks.map((tick, idx) => {
            const tickY = baselineY - (tick / max) * plotHeight
            return (
              <g key={`${idx}-${tick}`}>
                <line className="column-chart-grid" x1={PAD.left} x2={VIEW_WIDTH - PAD.right} y1={tickY} y2={tickY} />
                <text className="column-chart-tick" x={PAD.left - 8} y={tickY} dy="0.32em" textAnchor="end">{tick}</text>
              </g>
            )
          })}

          {area && <path d={area} fill={`url(#${gradId}-fill)`} />}
          {line && <path d={line} fill="none" stroke={palette.stroke} strokeWidth={2.5} strokeLinecap="round" />}

          {activePoint && (
            <line
              x1={activePoint.x}
              x2={activePoint.x}
              y1={PAD.top}
              y2={baselineY}
              stroke={palette.stroke}
              strokeDasharray="3 3"
              strokeOpacity={0.45}
              strokeWidth={1.2}
            />
          )}

          {points.map((pt, index) => {
            const isHovered = active === index
            const hitLeft = Math.max(PAD.left, pt.x - bandWidth / 2)
            const hitRight = Math.min(VIEW_WIDTH - PAD.right, pt.x + bandWidth / 2)
            return (
              <g
                key={pt.item.key}
                className="area-chart-pt"
                tabIndex={0}
                role="button"
                aria-label={`${pt.item.label}: ${formatNumber(pt.item.value)} ${valueLabel}`}
                onMouseEnter={() => setActive(index)}
                onMouseLeave={() => setActive(null)}
                onFocus={() => setActive(index)}
                onBlur={() => setActive(null)}
              >
                <rect x={hitLeft} y={PAD.top} width={Math.max(10, hitRight - hitLeft)} height={plotHeight} fill="transparent" />
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isHovered ? 5.5 : pt.item.value > 0 ? 3.4 : 2.2}
                  fill={isHovered || pt.item.value > 0 ? '#ffffff' : palette.stroke}
                  stroke={palette.stroke}
                  strokeWidth={isHovered ? 3 : 2}
                />
                {index % labelEvery === 0 && (
                  <text
                    className={`column-chart-label${isHovered ? ' is-active' : ''}`}
                    x={pt.x}
                    y={height - 8}
                    textAnchor="middle"
                  >
                    {pt.item.label}
                  </text>
                )}
              </g>
            )
          })}
        </svg>

        {activePoint && (
          <div
            className="column-chart-tooltip"
            style={{
              left: `${(activePoint.x / VIEW_WIDTH) * 100}%`,
              top: `${(activePoint.y / height) * 100}%`,
            }}
            role="status"
          >
            <strong>{formatNumber(activePoint.item.value)} {valueLabel}</strong>
            <span>{activePoint.item.label}</span>
            {activePoint.item.details?.map(lineText => <span key={lineText}>{lineText}</span>)}
          </div>
        )}
      </div>

      <table className="visually-hidden">
        <caption>{title}</caption>
        <thead><tr><th scope="col">Mốc thời gian</th><th scope="col">{valueLabel}</th></tr></thead>
        <tbody>{data.map(item => <tr key={item.key}><td>{item.label}</td><td>{item.value}</td></tr>)}</tbody>
      </table>
    </figure>
  )
}
