import type { TeachingMaterial } from '../../types'

export const FILE_TYPE_LABELS: Record<TeachingMaterial['fileType'], string> = {
  PDF: 'PDF',
  DOCX: 'Word',
  PPTX: 'PowerPoint',
  XLSX: 'Excel',
  MP4: 'Video',
  MP3: 'Audio',
  OTHER: 'Hình ảnh / khác',
}

/**
 * Accepted upload types (must match TeachingMaterialService, 10 MB max). Extensions rather than MIME types: Windows
 * without Office reports .pptx/.xlsx as a generic binary, which a MIME filter would hide.
 */
export const MATERIAL_ACCEPT = '.pdf,.docx,.pptx,.xlsx,.mp4,.mp3,.jpg,.jpeg,.png,.webp'
export const MATERIAL_MAX_BYTES = 10 * 1024 * 1024

export function formatFileSize(sizeKb?: number | null) {
  if (!sizeKb) return '—'
  return sizeKb >= 1024 ? `${(sizeKb / 1024).toFixed(1)} MB` : `${sizeKb} KB`
}

export function formatBytes(bytes: number) {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`
}

/** Preview kind for the in-app viewer: Office files open in Microsoft's Office Online viewer, the rest in the browser. */
export function previewKind(fileType: TeachingMaterial['fileType']): 'pdf' | 'video' | 'audio' | 'image' | 'office' | 'none' {
  if (fileType === 'PDF') return 'pdf'
  if (fileType === 'MP4') return 'video'
  if (fileType === 'MP3') return 'audio'
  if (fileType === 'OTHER') return 'image'
  if (fileType === 'DOCX' || fileType === 'PPTX' || fileType === 'XLSX') return 'office'
  return 'none'
}

/** Largest files Office Online opens: Excel workbooks 5 MB, Word and PowerPoint 10 MB. */
const OFFICE_VIEWER_MAX_KB: Partial<Record<TeachingMaterial['fileType'], number>> = { XLSX: 5 * 1024, DOCX: 10 * 1024, PPTX: 10 * 1024 }

/**
 * Office Online embed link for a Word, PowerPoint or Excel material. Microsoft downloads the file itself from its
 * Cloudinary link (public, with the extension it needs); null when the file is too large for the viewer.
 */
export function officeViewerUrl(material: TeachingMaterial): string | null {
  const maxKb = OFFICE_VIEWER_MAX_KB[material.fileType]
  if (!maxKb || !material.fileUrl || (material.fileSizeKb ?? 0) > maxKb) return null
  return `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(material.fileUrl)}`
}

const EXTENSION_BY_MIME: Record<string, string> = {
  'application/pdf': '.pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': '.pptx',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': '.xlsx',
  'video/mp4': '.mp4',
  'audio/mpeg': '.mp3',
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
}

/** Titles have no extension; without one Windows cannot tell which app opens the saved file. */
function withExtension(filename: string, mimeType: string) {
  const extension = EXTENSION_BY_MIME[mimeType.split(';')[0].trim()]
  return extension && !filename.toLowerCase().endsWith(extension) ? `${filename}${extension}` : filename
}

export function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = withExtension(filename, blob.type)
  // Some browsers ignore clicks on links that are not in the document.
  document.body.appendChild(link)
  link.click()
  link.remove()
  // Revoking right away cancels large downloads (audio, video) in Firefox and Safari.
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
