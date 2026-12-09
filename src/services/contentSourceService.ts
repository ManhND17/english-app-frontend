import { api } from '../lib/api'
import type { ContentSource } from '../types'

export const contentSourceService = {
  list: () => api<ContentSource[]>('/content-sources'),
}
