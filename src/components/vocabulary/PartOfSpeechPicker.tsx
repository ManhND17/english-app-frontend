import type { PartOfSpeech } from '../../types'
import { PART_OF_SPEECH_LABEL, PART_OF_SPEECH_OPTIONS } from './partOfSpeechLabels'

const MAX_SELECTED = 4

interface Props {
  value: PartOfSpeech[]
  onChange: (next: PartOfSpeech[]) => void
}

export default function PartOfSpeechPicker({ value, onChange }: Props) {
  function toggle(code: PartOfSpeech) {
    if (value.includes(code)) onChange(value.filter(item => item !== code))
    else if (value.length < MAX_SELECTED) onChange([...value, code])
  }

  return (
    <div className="ai-cefr" role="group" aria-label="Loại từ">
      {PART_OF_SPEECH_OPTIONS.map(code => {
        const selected = value.includes(code)
        return (
          <button key={code} type="button" aria-pressed={selected}
            className={selected ? 'ai-cefr--active' : undefined}
            disabled={!selected && value.length >= MAX_SELECTED}
            title={selected && value[0] === code ? 'Loại từ chính' : undefined}
            onClick={() => toggle(code)}>{PART_OF_SPEECH_LABEL[code].label}</button>
        )
      })}
    </div>
  )
}
