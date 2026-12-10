import { AI_FIELD_LABEL, SOURCE_CODE_SHORT, SOURCE_LABEL } from './vocabularyReviewLabels'
import type { Vocabulary } from '../../types'

const AI_CODE = 'AI_ASSISTED'

interface Props {
  vocabulary: Pick<Vocabulary, 'attribution' | 'source'>
}

export default function AttributionSummary({ vocabulary }: Props) {
  const entries = Object.entries(vocabulary.attribution ?? {})
  if (entries.length === 0) return <span>{vocabulary.source ? SOURCE_LABEL[vocabulary.source] : '—'}</span>

  const sourced = [...new Set(entries.map(([, code]) => code).filter(code => code !== AI_CODE))]
  const aiFields = entries.filter(([, code]) => code === AI_CODE).map(([field]) => AI_FIELD_LABEL[field] ?? field)

  return (
    <div className="vr-origin">
      {sourced.length > 0 && <span>{sourced.map(code => SOURCE_CODE_SHORT[code] ?? code).join(' · ')}</span>}
      {aiFields.length > 0 && <small className="vr-origin-ai">AI hỗ trợ: {aiFields.join(', ')}</small>}
    </div>
  )
}
