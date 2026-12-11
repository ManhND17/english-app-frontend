import type { PartOfSpeech } from '../../types'

export const PART_OF_SPEECH_LABEL: Record<PartOfSpeech, { label: string; short: string }> = {
  NOUN: { label: 'Danh từ', short: 'n.' },
  VERB: { label: 'Động từ', short: 'v.' },
  MODAL_VERB: { label: 'Động từ khuyết thiếu', short: 'modal v.' },
  PHRASAL_VERB: { label: 'Cụm động từ', short: 'phr. v.' },
  ADJECTIVE: { label: 'Tính từ', short: 'adj.' },
  ADVERB: { label: 'Trạng từ', short: 'adv.' },
  PRONOUN: { label: 'Đại từ', short: 'pron.' },
  PREPOSITION: { label: 'Giới từ', short: 'prep.' },
  CONJUNCTION: { label: 'Liên từ', short: 'conj.' },
  DETERMINER: { label: 'Từ hạn định', short: 'det.' },
  INTERJECTION: { label: 'Thán từ', short: 'interj.' },
  NUMERAL: { label: 'Số từ', short: 'num.' },
  PHRASE: { label: 'Cụm từ', short: 'phr.' },
}

export const PART_OF_SPEECH_OPTIONS = Object.keys(PART_OF_SPEECH_LABEL) as PartOfSpeech[]

export function formatPartsOfSpeech(parts?: string[] | null): string {
  if (!parts || parts.length === 0) return '—'
  return parts.map(code => PART_OF_SPEECH_LABEL[code as PartOfSpeech]?.short ?? code).join(', ')
}
