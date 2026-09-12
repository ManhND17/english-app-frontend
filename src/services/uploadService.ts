import { api } from '../lib/api'
import type { ImageUploadResponse } from '../types'

export const uploadService = {
  image: (file: File) => {
    const data = new FormData()
    data.append('file', file)
    return api<ImageUploadResponse>('/upload-image', { method: 'POST', body: data })
  },
}
