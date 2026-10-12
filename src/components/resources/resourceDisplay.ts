import type { TeachingMaterial } from '../../types'

export const FILE_TYPE_LABELS: Record<TeachingMaterial['fileType'], string> = {
  PDF: 'PDF',
  DOCX: 'Word',
  PPTX: 'PowerPoint',
  MP4: 'Video',
  MP3: 'Audio',
  OTHER: 'Hình ảnh / khác',
}

/** Accepted upload types (must match TeachingMaterialService.ALLOWED_CONTENT_TYPES, 5 MB max). */
export const MATERIAL_ACCEPT = '.pdf,.docx,.pptx,video/mp4,audio/mpeg,audio/mp3,image/jpeg,image/png,image/webp'
export const MATERIAL_MAX_BYTES = 5 * 1024 * 1024

export function formatFileSize(sizeKb?: number | null) {
  if (!sizeKb) return '—'
  return sizeKb >= 1024 ? `${(sizeKb / 1024).toFixed(1)} MB` : `${sizeKb} KB`
}

export function formatBytes(bytes: number) {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`
}

/** Preview kind for the in-app viewer; Office files can only be downloaded. */
export function previewKind(fileType: TeachingMaterial['fileType']): 'pdf' | 'video' | 'audio' | 'image' | 'none' {
  if (fileType === 'PDF') return 'pdf'
  if (fileType === 'MP4') return 'video'
  if (fileType === 'MP3') return 'audio'
  if (fileType === 'OTHER') return 'image'
  return 'none'
}

export function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 0)
}
