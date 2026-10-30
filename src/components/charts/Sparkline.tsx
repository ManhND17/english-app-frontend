import { useId } from 'react'

export interface SparklineProps {
  values: number[]
}

const WIDTH = 160
const HEIGHT = 48
const PAD_Y = 6

function smoothPath(points: Array<[number, number]>) {
  return points.reduce((path, [x, y], index) => {
    if (index === 0) return `M${x},${y}`
    const [prevX, prevY] = points[index - 1]
    const midX = (prevX + x) / 2
    return `${path} C${midX},${prevY} ${midX},${y} ${x},${y}`
  }, '')
}

export default function Sparkline({ values }: SparklineProps) {
  const gradientId = useId().replace(/:/g, '')
  if (values.length < 2) return null

  const max = Math.max(...values, 1)
  const stepX = WIDTH / (values.length - 1)
  const points = values.map<[number, number]>((value, index) => [
    index * stepX,
    HEIGHT - PAD_Y - (value / max) * (HEIGHT - PAD_Y * 2),
  ])
  const linePath = smoothPath(points)
  const [lastX, lastY] = points[points.length - 1]

  return (
    <svg className="kpi-spark" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.28" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${linePath} L${WIDTH},${HEIGHT} L0,${HEIGHT} Z`} fill={`url(#${gradientId})`} />
      <path d={linePath} className="kpi-spark-line" />
      <circle cx={lastX} cy={lastY} r="2.6" className="kpi-spark-dot" />
    </svg>
  )
}

