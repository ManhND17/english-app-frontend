import type { AdminExerciseScore } from '../../types'
import { formatNumber } from '../../utils/format'
import { skillLabels } from '../skill-exercises/SkillExerciseStatusBadge'

interface Props {
  items: AdminExerciseScore[]
  emptyText: string
  onOpen: () => void
}

export default function ExerciseScoreList({ items, emptyText, onOpen }: Props) {
  if (items.length === 0) return <p className="cm-muted">{emptyText}</p>

  return (
    <ul className="ov-list">
      {items.map(item => (
        <li key={item.exerciseId}>
          <button type="button" className="ov-row" onClick={onOpen}>
            <span className="ov-row-main">
              <strong title={item.title}>{item.title}</strong>
              <small>{skillLabels[item.skill]} · {item.level} · {formatNumber(item.attempts)} lượt làm</small>
            </span>
            <span className="ov-chip">{item.averageScore === null ? '—' : `${item.averageScore} điểm`}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}
