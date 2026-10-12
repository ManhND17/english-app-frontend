import { api } from '../lib/api'
import type {
  AutoGenerateIpaMediaPayload,
  AutoGenerateIpaMediaResponse,
  IpaBoardData,
  MinimalPair,
  Phoneme,
  PhonemeRule,
  PhonemeType,
  PhonemeWordExample,
} from '../types'
import {
  standardIpaBoardData,
  standardMinimalPairs,
  standardPhoneticRules,
} from '../data/standardIpaData'

// Re-export for standard usage
export { standardIpaBoardData, standardMinimalPairs, standardPhoneticRules }

/**
 * Chuẩn hóa đối tượng Phoneme từ Backend Spring Boot sang ViewModel của Frontend
 */
function normalizePhoneme(raw: any): Phoneme {
  const isMono =
    raw.phonemeType === 'VOWEL_MONO' ||
    raw.type === 'MONOPHTHONG' ||
    raw.type === 'VOWEL_MONO'
  const isDiph =
    raw.phonemeType === 'VOWEL_DIPH' ||
    raw.type === 'DIPHTHONG' ||
    raw.type === 'VOWEL_DIPH'
  const frontendType: PhonemeType = isMono
    ? 'MONOPHTHONG'
    : isDiph
    ? 'DIPHTHONG'
    : 'CONSONANT'

  const examples: PhonemeWordExample[] = Array.isArray(raw.exampleWords)
    ? raw.exampleWords.map((w: any) => ({
        id: Number(w.id),
        phonemeId: Number(raw.id),
        word: w.word,
        ipa: w.ipaTranscription || w.ipa || '',
        meaningVi: w.meaningVi || '',
        audioUrl: w.audioUrl || w.ttsUrl || null,
        audioUsUrl: w.audioUrl || w.ttsUrl || null,
        audioUkUrl: w.audioUkUrl || null,
        imageUrl: w.imageUrl || null,
        ttsUrl: w.ttsUrl || null,
      }))
    : Array.isArray(raw.examples)
    ? raw.examples
    : []

  return {
    id: Number(raw.id),
    symbol: raw.symbol,
    type: frontendType,
    name: raw.symbol,
    nameVi: raw.nameVi || raw.name || `Âm /${raw.symbol}/`,
    descriptionVi: raw.pronunciationTipVi || raw.descriptionVi || '',
    videoMouthUrl: raw.videoMouthUrl || null,
    cefrIntroLevel: raw.cefrIntroLevel || 'A1',
    isCommonVnError: Boolean(raw.isCommonVnError),
    pronunciationTipVi: raw.pronunciationTipVi || '',
    audioUrl: raw.audioMaleUrl || raw.audioFemaleUrl || raw.audioUrl || null,
    audioUsUrl: raw.audioMaleUrl || raw.audioUsUrl || raw.audioUrl || null,
    audioUkUrl: raw.audioFemaleUrl || raw.audioUkUrl || raw.audioUrl || null,
    voiced: Boolean(raw.voiced),
    examples,
  }
}

/**
 * Service Quản Trị & Học Liệu IPA (Enterprise REST Client)
 * Tương thích 100% với Spring Boot AdminIpaController & IpaController
 */
export const ipaService = {
  // Lấy toàn bộ bảng âm 44 IPA từ Backend
  getIpaBoard: async (): Promise<IpaBoardData> => {
    try {
      const res = await api<any[]>('/ipa/phonemes')
      if (Array.isArray(res) && res.length > 0) {
        const normalized = res.map(normalizePhoneme)
        return {
          monophthongs: normalized.filter((p) => p.type === 'MONOPHTHONG'),
          diphthongs: normalized.filter((p) => p.type === 'DIPHTHONG'),
          consonants: normalized.filter((p) => p.type === 'CONSONANT'),
        }
      }
    } catch (err) {
      console.warn(
        '[ipaService] Backend /api/v1/ipa/phonemes không khả dụng, sử dụng bộ dữ liệu chuẩn:',
        err
      )
    }
    return standardIpaBoardData
  },

  // Lấy chi tiết 1 âm (kèm danh sách từ ví dụ, khẩu hình, mẹo phát âm)
  getPhonemeDetail: async (id: number): Promise<Phoneme> => {
    try {
      const res = await api<any>(`/ipa/phonemes/${id}`)
      if (res && res.id) {
        return normalizePhoneme(res)
      }
    } catch (err) {
      console.warn(`[ipaService] Không thể lấy chi tiết âm id=${id} từ Backend:`, err)
    }
    const all = [
      ...standardIpaBoardData.monophthongs,
      ...standardIpaBoardData.diphthongs,
      ...standardIpaBoardData.consonants,
    ]
    const fallback = all.find((p) => p.id === id)
    if (!fallback) {
      throw new Error(`Không tìm thấy thông tin âm IPA #${id}`)
    }
    return fallback
  },

  // Cập nhật thông tin mô tả khẩu hình & Audio của âm (AdminPhonemeUpdateRequest)
  updatePhoneme: async (id: number, payload: Partial<Phoneme>): Promise<Phoneme> => {
    const backendPayload = {
      nameVi: payload.nameVi || '',
      audioMaleUrl: payload.audioUsUrl || payload.audioUrl || '',
      audioFemaleUrl: payload.audioUkUrl || payload.audioUrl || '',
      videoMouthUrl: payload.videoMouthUrl || '',
      cefrIntroLevel: payload.cefrIntroLevel || 'A1',
      isCommonVnError: Boolean(payload.isCommonVnError),
      pronunciationTipVi: payload.descriptionVi || payload.pronunciationTipVi || '',
    }

    const res = await api<any>(`/admin/ipa/phonemes/${id}`, {
      method: 'PUT',
      body: JSON.stringify(backendPayload),
    })

    return normalizePhoneme(res || { id, ...payload })
  },

  // Thêm từ ví dụ mới cho âm (AdminExampleWordRequest)
  addExampleWord: async (
    phonemeId: number,
    payload: Omit<PhonemeWordExample, 'id'>
  ): Promise<PhonemeWordExample> => {
    const backendPayload = {
      word: payload.word,
      ipaTranscription: payload.ipa || payload.ipaTranscription || '',
      audioUrl: payload.audioUsUrl || payload.audioUkUrl || payload.audioUrl || '',
      meaningVi: payload.meaningVi || '',
      imageUrl: payload.imageUrl || '',
    }

    const res = await api<any>(`/admin/ipa/phonemes/${phonemeId}/words`, {
      method: 'POST',
      body: JSON.stringify(backendPayload),
    })

    return {
      id: res?.id || Date.now(),
      phonemeId,
      word: res?.word || payload.word,
      ipa: res?.ipaTranscription || payload.ipa,
      audioUrl: res?.audioUrl || payload.audioUrl || null,
      audioUsUrl: res?.audioUrl || payload.audioUsUrl || null,
      audioUkUrl: payload.audioUkUrl || null,
      meaningVi: res?.meaningVi || payload.meaningVi || '',
      imageUrl: res?.imageUrl || payload.imageUrl || null,
      ttsUrl: res?.ttsUrl || null,
    }
  },

  // Cập nhật từ ví dụ (AdminExampleWordRequest)
  updateExampleWord: async (
    phonemeId: number,
    wordId: number,
    payload: Partial<PhonemeWordExample>
  ): Promise<PhonemeWordExample> => {
    const backendPayload = {
      word: payload.word || '',
      ipaTranscription: payload.ipa || payload.ipaTranscription || '',
      audioUrl: payload.audioUsUrl || payload.audioUkUrl || payload.audioUrl || '',
      meaningVi: payload.meaningVi || '',
      imageUrl: payload.imageUrl || '',
    }

    const res = await api<any>(`/admin/ipa/words/${wordId}`, {
      method: 'PUT',
      body: JSON.stringify(backendPayload),
    })

    return {
      id: wordId,
      phonemeId,
      word: res?.word || payload.word || '',
      ipa: res?.ipaTranscription || payload.ipa || '',
      audioUrl: res?.audioUrl || payload.audioUrl || null,
      audioUsUrl: res?.audioUrl || payload.audioUsUrl || null,
      audioUkUrl: payload.audioUkUrl || null,
      meaningVi: res?.meaningVi || payload.meaningVi || '',
      imageUrl: res?.imageUrl || payload.imageUrl || null,
      ttsUrl: res?.ttsUrl || null,
    }
  },

  // Xóa từ ví dụ
  deleteExampleWord: async (phonemeId: number, wordId: number): Promise<void> => {
    await api<void>(`/admin/ipa/words/${wordId}`, {
      method: 'DELETE',
    })
  },

  // Quản lý Cặp âm tối thiểu (Minimal Pairs)
  listMinimalPairs: async (): Promise<MinimalPair[]> => {
    try {
      const res = await api<any[]>('/ipa/phonemes/minimal-pairs')
      if (Array.isArray(res) && res.length > 0) {
        return res.map((item) => ({
          id: Number(item.id),
          title: item.title,
          description: item.description,
          phoneme1Id: item.phoneme1Id,
          phoneme2Id: item.phoneme2Id,
          phoneme1Symbol: item.phoneme1Symbol,
          phoneme2Symbol: item.phoneme2Symbol,
          word1: item.word1,
          ipa1: item.ipa1,
          audio1Url: item.audio1Url,
          audio1UsUrl: item.audio1Url,
          audio1UkUrl: item.audio1UkUrl || null,
          word2: item.word2,
          ipa2: item.ipa2,
          audio2Url: item.audio2Url,
          audio2UsUrl: item.audio2Url,
          audio2UkUrl: item.audio2UkUrl || null,
          noteVi: item.description || item.noteVi || '',
        }))
      }
    } catch (err) {
      console.warn(
        '[ipaService] Backend /api/v1/ipa/phonemes/minimal-pairs không khả dụng, sử dụng bộ dữ liệu chuẩn:',
        err
      )
    }
    return standardMinimalPairs
  },

  createMinimalPair: async (payload: Omit<MinimalPair, 'id'>): Promise<MinimalPair> => {
    const backendPayload = {
      phoneme1Id: payload.phoneme1Id || 1,
      phoneme2Id: payload.phoneme2Id || 2,
      title: payload.title || `${payload.word1} vs ${payload.word2}`,
      description: payload.noteVi || payload.description || '',
      word1: payload.word1,
      ipa1: payload.ipa1,
      audio1Url: payload.audio1UsUrl || payload.audio1UkUrl || payload.audio1Url || '',
      word2: payload.word2,
      ipa2: payload.ipa2,
      audio2Url: payload.audio2UsUrl || payload.audio2UkUrl || payload.audio2Url || '',
    }

    const res = await api<any>('/admin/ipa/minimal-pairs', {
      method: 'POST',
      body: JSON.stringify(backendPayload),
    })

    return {
      id: res?.id || Date.now(),
      ...payload,
    }
  },

  updateMinimalPair: async (
    id: number,
    payload: Partial<MinimalPair>
  ): Promise<MinimalPair> => {
    const backendPayload = {
      phoneme1Id: payload.phoneme1Id || 1,
      phoneme2Id: payload.phoneme2Id || 2,
      title: payload.title || `${payload.word1} vs ${payload.word2}`,
      description: payload.noteVi || payload.description || '',
      word1: payload.word1,
      ipa1: payload.ipa1,
      audio1Url: payload.audio1UsUrl || payload.audio1UkUrl || payload.audio1Url || '',
      word2: payload.word2,
      ipa2: payload.ipa2,
      audio2Url: payload.audio2UsUrl || payload.audio2UkUrl || payload.audio2Url || '',
    }

    const res = await api<any>(`/admin/ipa/minimal-pairs/${id}`, {
      method: 'PUT',
      body: JSON.stringify(backendPayload),
    })

    return {
      id,
      ...payload,
      ...res,
    }
  },

  deleteMinimalPair: async (id: number): Promise<void> => {
    await api<void>(`/admin/ipa/minimal-pairs/${id}`, {
      method: 'DELETE',
    })
  },

  // Quản lý Quy tắc ngữ âm (Pronunciation Rules)
  listRules: async (): Promise<PhonemeRule[]> => {
    try {
      const res = await api<any[]>('/ipa/phonemes/rules')
      if (Array.isArray(res) && res.length > 0) {
        return res.map((r) => {
          let examples: any[] = []
          if (Array.isArray(r.examples)) {
            examples = r.examples
          } else if (typeof r.examplesJson === 'string') {
            try {
              examples = JSON.parse(r.examplesJson)
            } catch {}
          }
          return {
            id: Number(r.id),
            title: r.titleVi || r.title || '',
            titleVi: r.titleVi || r.title || '',
            category: r.category || 'WORD_STRESS',
            summaryVi: r.summaryVi || '',
            contentVi: r.contentMarkdown || r.contentVi || r.summaryVi || '',
            contentMarkdown: r.contentMarkdown || r.contentVi || '',
            orderIndex: r.orderIndex,
            examples,
          }
        })
      }
    } catch (err) {
      console.warn(
        '[ipaService] Backend /api/v1/ipa/phonemes/rules không khả dụng, sử dụng bộ dữ liệu chuẩn:',
        err
      )
    }
    return standardPhoneticRules
  },

  createRule: async (payload: Omit<PhonemeRule, 'id'>): Promise<PhonemeRule> => {
    const categoryMap: Record<string, string> = {
      'Trọng âm từ': 'WORD_STRESS',
      'Nối âm': 'LINKING_SOUNDS',
      'Đuôi từ (Suffixes)': 'ENDING_SOUNDS',
      'Cụm phụ âm': 'CONSONANT_CLUSTERS',
      'Ngữ điệu': 'INTONATION',
    }
    const categoryEnum =
      categoryMap[payload.category || ''] || payload.category || 'WORD_STRESS'

    const backendPayload = {
      category: categoryEnum,
      titleVi: payload.title || payload.titleVi || '',
      summaryVi: payload.summaryVi || payload.contentVi?.slice(0, 150) || payload.title,
      contentMarkdown: payload.contentMarkdown || payload.contentVi || '',
      examplesJson: JSON.stringify(payload.examples || []),
      orderIndex: payload.orderIndex ?? 1,
      isActive: payload.isActive ?? true,
    }

    const res = await api<any>('/admin/ipa/rules', {
      method: 'POST',
      body: JSON.stringify(backendPayload),
    })

    return {
      id: res?.id || Date.now(),
      ...payload,
      titleVi: backendPayload.titleVi,
      contentVi: backendPayload.contentMarkdown,
    }
  },

  updateRule: async (id: number, payload: Partial<PhonemeRule>): Promise<PhonemeRule> => {
    const categoryMap: Record<string, string> = {
      'Trọng âm từ': 'WORD_STRESS',
      'Nối âm': 'LINKING_SOUNDS',
      'Đuôi từ (Suffixes)': 'ENDING_SOUNDS',
      'Cụm phụ âm': 'CONSONANT_CLUSTERS',
      'Ngữ điệu': 'INTONATION',
    }
    const categoryEnum = payload.category
      ? categoryMap[payload.category] || payload.category
      : 'WORD_STRESS'

    const backendPayload = {
      category: categoryEnum,
      titleVi: payload.title || payload.titleVi || '',
      summaryVi:
        payload.summaryVi || payload.contentVi?.slice(0, 150) || payload.title || '',
      contentMarkdown: payload.contentMarkdown || payload.contentVi || '',
      examplesJson: JSON.stringify(payload.examples || []),
      orderIndex: payload.orderIndex ?? 1,
      isActive: payload.isActive ?? true,
    }

    const res = await api<any>(`/admin/ipa/rules/${id}`, {
      method: 'PUT',
      body: JSON.stringify(backendPayload),
    })

    return {
      id,
      ...payload,
      ...res,
    }
  },

  deleteRule: async (id: number): Promise<void> => {
    await api<void>(`/admin/ipa/rules/${id}`, {
      method: 'DELETE',
    })
  },

  // Đồng bộ và tải lại dữ liệu chuẩn của hệ thống
  resetToStandardData: (): IpaBoardData => {
    return standardIpaBoardData
  },

  // Kích hoạt Azure TTS sinh audio mẫu hàng loạt
  autoGenerateMedia: (payload: AutoGenerateIpaMediaPayload = {}) => {
    const params = new URLSearchParams()
    if (payload.overwriteExisting !== undefined) {
      params.set('overwriteAll', String(Boolean(payload.overwriteExisting)))
    }
    if (payload.voice) {
      params.set('voice', payload.voice)
    }
    const query = params.toString() ? `?${params.toString()}` : ''
    return api<AutoGenerateIpaMediaResponse>(`/admin/ipa/media/auto-generate${query}`, {
      method: 'POST',
      body:
        payload.phonemeIds && payload.phonemeIds.length > 0
          ? JSON.stringify({ phonemeIds: payload.phonemeIds })
          : undefined,
    })
  },
}
