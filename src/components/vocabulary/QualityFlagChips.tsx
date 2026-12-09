import { AlertTriangle } from 'lucide-react'
import { QUALITY_FLAG_LABEL } from './vocabularyReviewLabels'
import type { VocabularyQualityFlag } from '../../types'

interface Props {
  flags?: VocabularyQualityFlag[] | null
  /** Show each flag's explanation next to it instead of only as a tooltip. */
  detailed?: boolean
}

export default function QualityFlagChips({ flags, detailed = false }: Props) {
  if (!flags || flags.length === 0) return <span className="vr-flag vr-flag--clean">Không có cảnh báo</span>
  return (
    <ul className={`vr-flags${detailed ? ' vr-flags--detailed' : ''}`}>
      {flags.map(flag => (
        <li key={flag} className="vr-flag" title={QUALITY_FLAG_LABEL[flag]?.hint}>
          <AlertTriangle size={11} aria-hidden="true" />
          <span>{QUALITY_FLAG_LABEL[flag]?.label ?? flag}</span>
          {detailed && <small>{QUALITY_FLAG_LABEL[flag]?.hint}</small>}
        </li>
      ))}
    </ul>
  )
}
