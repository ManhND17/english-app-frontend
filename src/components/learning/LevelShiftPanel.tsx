import type { AdminLearning, CefrLevel } from '../../types'
import { formatNumber } from '../../utils/format'

interface Props {
  levels: AdminLearning['levels']
}

const LEVELS: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']
const percentOf = (part: number, total: number) => (total > 0 ? Math.round((part / total) * 100) : 0)

export default function LevelShiftPanel({ levels }: Props) {
  const max = Math.max(1, ...LEVELS.map(level => Math.max(levels.placement[level] ?? 0, levels.current[level] ?? 0)))

  return (
    <div className="lo-levels">
      <ul className="lo-level-bars" aria-label="Số học viên theo trình độ đầu vào và hiện tại">
        {LEVELS.map(level => {
          const placed = levels.placement[level] ?? 0
          const now = levels.current[level] ?? 0
          return (
            <li key={level}>
              <strong>{level}</strong>
              <span className="lo-level-pair">
                <span className="lo-bar lo-bar--placement" title={`Đầu vào: ${formatNumber(placed)}`}>
                  <i style={{ width: `${percentOf(placed, max)}%` }} /><small>{formatNumber(placed)}</small>
                </span>
                <span className="lo-bar lo-bar--current" title={`Hiện tại: ${formatNumber(now)}`}>
                  <i style={{ width: `${percentOf(now, max)}%` }} /><small>{formatNumber(now)}</small>
                </span>
              </span>
            </li>
          )
        })}
      </ul>
      <p className="lo-legend">
        <span className="lo-dot lo-dot--placement" /> Đầu vào (bài kiểm tra)
        <span className="lo-dot lo-dot--current" /> Hiện tại
      </p>
      {levels.compared > 0 && (
        <p className="ov-footnote">
          Trong {formatNumber(levels.compared)} học viên có cả hai: <b>{percentOf(levels.movedUp, levels.compared)}%</b> đã lên trình,
          {' '}{percentOf(levels.unchanged, levels.compared)}% giữ nguyên, {percentOf(levels.movedDown, levels.compared)}% thấp hơn đầu vào.
        </p>
      )}
    </div>
  )
}
