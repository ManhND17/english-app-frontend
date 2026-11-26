import type { TutorFileType, TutorPageUnit } from '../types'

const WORDS: Record<TutorPageUnit, string> = {
  PAGE: 'trang',
  SLIDE: 'slide',
  SHEET: 'sheet',
  SECTION: 'đoạn',
}

// DOCX and TXT have no real pages: the server splits them into sections.
const UNIT_OF_FILE: Record<TutorFileType, TutorPageUnit> = {
  PDF: 'PAGE',
  PPTX: 'SLIDE',
  XLSX: 'SHEET',
  DOCX: 'SECTION',
  TXT: 'SECTION',
}

export function pageWord(unit: TutorPageUnit | null | undefined): string {
  return WORDS[unit ?? 'PAGE']
}

export function pageWordOfFile(type: TutorFileType): string {
  return WORDS[UNIT_OF_FILE[type]]
}
