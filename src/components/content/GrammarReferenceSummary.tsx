import type { GrammarPointReference, GrammarReferenceItem } from '../../skillExerciseTypes'

type Framework = 'cefrj' | 'coreInventory' | 'egp'

const FRAMEWORKS: { key: Framework; label: string }[] = [
  { key: 'cefrj', label: 'CEFR-J' },
  { key: 'coreInventory', label: 'Core Inventory' },
  { key: 'egp', label: 'EGP' },
]

export function frameworkLevels(items: GrammarReferenceItem[], key: Framework): string {
  const levels = [...new Set(items.map(item => item[key]).filter((level): level is string => Boolean(level)))]
  return levels.length > 0 ? levels.join('; ') : '—'
}

export default function GrammarReferenceSummary({ reference }: { reference?: GrammarPointReference | null }) {
  if (!reference) return <span className="cs-muted">Chủ điểm của khóa học, chưa đối chiếu khung tham chiếu.</span>
  if (reference.items.length === 0) {
    return <span className="cs-muted">{reference.note || 'Cấp độ do nhóm biên soạn xác định.'}</span>
  }
  return (
    <span className="cs-reference-line">
      Đối chiếu CEFR-J Grammar Profile:{' '}
      {FRAMEWORKS.map(framework => `${framework.label} ${frameworkLevels(reference.items, framework.key)}`).join(' · ')}
      {reference.note && <em> ({reference.note})</em>}
    </span>
  )
}
