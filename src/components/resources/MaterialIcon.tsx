import { FileAudio, FileImage, FileSpreadsheet, FileText, FileVideo, Presentation } from 'lucide-react'
import type { TeachingMaterial } from '../../types'

export interface MaterialIconProps {
  fileType: TeachingMaterial['fileType']
  large?: boolean
}

const ICONS = { PDF: FileText, DOCX: FileText, PPTX: Presentation, XLSX: FileSpreadsheet, MP4: FileVideo, MP3: FileAudio, OTHER: FileImage }

export default function MaterialIcon({ fileType, large = false }: MaterialIconProps) {
  const Icon = ICONS[fileType] ?? FileText
  return (
    <span className={`rs-file-icon rs-file-icon--${fileType.toLowerCase()}${large ? ' rs-file-icon--lg' : ''}`} aria-hidden="true">
      <Icon size={large ? 26 : 18} />
    </span>
  )
}
