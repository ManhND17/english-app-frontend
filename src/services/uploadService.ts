import { api } from '../lib/api'
import type { ChatAttachmentUpload, ImageUploadResponse } from '../types'

export const uploadService = {
  image: (file: File) => {
    const data = new FormData()
    data.append('file', file)
    return api<ImageUploadResponse>('/upload-image', { method: 'POST', body: data })
  },

  /** Upload a chat attachment (image, PDF, Word, Excel, PowerPoint, MP4, MP3). */
  chatAttachment: (file: File) => {
    const data = new FormData()
    data.append('file', file)
    return api<ChatAttachmentUpload>('/chat/upload', { method: 'POST', body: data })
  },
}
