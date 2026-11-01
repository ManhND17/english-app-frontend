import { api } from '../lib/api'
import type {
  AutoGenerateIpaMediaPayload,
  AutoGenerateIpaMediaResponse,
  GeneratedWordAudioResponse,
  GenerateWordAudioPayload,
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

const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:8080/api/v1').replace(/\/+$/, '')

// Chuẩn hóa ký tự ngữ âm IPA
export function canonicalIpaSymbol(symbol: string): string {
  if (!symbol) return ''
  return symbol
    .trim()
    .replace(/^\/+|\/+$/g, '')
    .replace(/ː/g, ':')
    .replace(/ɡ/g, 'g')
    .replace(/ɑ/g, 'a')
    .replace(/ɛ/g, 'e')
    .toLowerCase()
}

export { standardIpaBoardData, standardMinimalPairs, standardPhoneticRules }

const allStandardPhonemes = [
  ...standardIpaBoardData.monophthongs,
  ...standardIpaBoardData.diphthongs,
  ...standardIpaBoardData.consonants,
]
const standardBySymbol = new Map(allStandardPhonemes.map((p) => [p.symbol, p]))
const standardByCanonical = new Map(allStandardPhonemes.map((p) => [canonicalIpaSymbol(p.symbol), p]))
const standardById = new Map(allStandardPhonemes.map((p) => [p.id, p]))

export function isInvalidOrMockUrl(url?: string | null): boolean {
  if (!url || !url.trim()) return true
  return url.includes('example.com') || url.includes('cdn.example')
}

export function resolveAudioUrl(url?: string | null): string | null {
  if (!url || !url.trim()) return null
  if (isInvalidOrMockUrl(url)) return null
  if (url.includes('bed--_us_1.mp3')) return '/audio/words/bed_us.mp3'
  if (url.includes('bed--_gb_1.mp3')) return '/audio/words/bed_uk.mp3'
  if (url.startsWith('http://') || url.startsWith('https://')) return url
  if (url.startsWith('/api/')) {
    const origin = API_BASE.replace(/\/api\/v1\/?$/, '')
    return `${origin}${url}`
  }
  return url
}

export function getPhonemeTtsStreamUrl(symbol: string, voice: 'MALE' | 'FEMALE'): string {
  return `${API_BASE}/ipa/phonemes/tts/stream?text=${encodeURIComponent(symbol)}&type=PHONEME&voice=${voice}`
}

export function getWordTtsStreamUrl(word: string, voice: 'MALE' | 'FEMALE' = 'MALE'): string {
  return `${API_BASE}/ipa/phonemes/tts/stream?text=${encodeURIComponent(word)}&type=WORD&voice=${voice}`
}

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

  const std =
    standardBySymbol.get(raw.symbol) ||
    standardByCanonical.get(canonicalIpaSymbol(raw.symbol)) ||
    standardById.get(Number(raw.id))

  const isWordStream = (u?: string | null) => Boolean(u && u.includes('type=WORD'))

  const validAudioMale = !isInvalidOrMockUrl(raw.audioMaleUrl) && !isWordStream(raw.audioMaleUrl)
    ? resolveAudioUrl(raw.audioMaleUrl)
    : null
  const validAudioFemale = !isInvalidOrMockUrl(raw.audioFemaleUrl) && !isWordStream(raw.audioFemaleUrl)
    ? resolveAudioUrl(raw.audioFemaleUrl)
    : null
  const validAudio = !isInvalidOrMockUrl(raw.audioUrl) && !isWordStream(raw.audioUrl)
    ? resolveAudioUrl(raw.audioUrl)
    : null

  const backendTtsUs = resolveAudioUrl(raw.audioMaleTtsUrl) || getPhonemeTtsStreamUrl(raw.symbol, 'MALE')
  const backendTtsUk = resolveAudioUrl(raw.audioFemaleTtsUrl) || getPhonemeTtsStreamUrl(raw.symbol, 'FEMALE')

  const audioUsUrl = std?.audioUsUrl || validAudioMale || validAudio || backendTtsUs || std?.audioUrl || null
  const audioUkUrl = std?.audioUkUrl || validAudioFemale || validAudio || backendTtsUk || std?.audioUrl || null
  const audioUrl = audioUsUrl || audioUkUrl || null

  const rawExamples: any[] = Array.isArray(raw.exampleWords)
    ? raw.exampleWords
    : Array.isArray(raw.examples)
    ? raw.examples
    : []

  const examples: PhonemeWordExample[] =
    rawExamples.length > 0
      ? rawExamples.map((w: any) => ({
          id: Number(w.id),
          phonemeId: Number(raw.id),
          word: w.word,
          ipa: w.ipaTranscription || w.ipa || '',
          meaningVi: w.meaningVi || '',
          audioUrl: resolveAudioUrl(w.audioUrl) || resolveAudioUrl(w.ttsUrl) || getWordTtsStreamUrl(w.word, 'MALE'),
          audioUsUrl: resolveAudioUrl(w.audioUrl) || resolveAudioUrl(w.ttsUrl) || getWordTtsStreamUrl(w.word, 'MALE'),
          audioUkUrl: resolveAudioUrl(w.audioUkUrl) || resolveAudioUrl(w.audioUrl) || getWordTtsStreamUrl(w.word, 'FEMALE'),
          imageUrl: w.imageUrl || null,
          ttsUrl: resolveAudioUrl(w.ttsUrl) || getWordTtsStreamUrl(w.word, 'MALE'),
        }))
      : (std?.examples || [])

  const isOldLongName = typeof raw.nameVi === 'string' && raw.nameVi.includes('(') && raw.nameVi.includes(')')
  const cleanNameVi =
    isOldLongName && std?.nameVi
      ? std.nameVi
      : raw.nameVi || raw.name || std?.nameVi || `Âm /${raw.symbol}/`

  return {
    id: Number(raw.id),
    symbol: raw.symbol,
    type: frontendType,
    name: raw.symbol,
    nameVi: cleanNameVi,
    descriptionVi: raw.pronunciationTipVi || raw.descriptionVi || std?.descriptionVi || '',
    videoMouthUrl: raw.videoMouthUrl || std?.videoMouthUrl || null,
    cefrIntroLevel: raw.cefrIntroLevel || std?.cefrIntroLevel || 'A1',
    isCommonVnError: raw.isCommonVnError !== undefined ? Boolean(raw.isCommonVnError) : Boolean(std?.isCommonVnError),
    pronunciationTipVi: raw.pronunciationTipVi || std?.descriptionVi || '',
    audioUrl,
    audioUsUrl,
    audioUkUrl,
    voiced: raw.voiced !== undefined ? Boolean(raw.voiced) : Boolean(std?.voiced),
    examples,
  }
}

export const ipaService = {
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

  deleteExampleWord: async (phonemeId: number, wordId: number): Promise<void> => {
    await api<void>(`/admin/ipa/words/${wordId}`, {
      method: 'DELETE',
    })
  },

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

  resetToStandardData: (): IpaBoardData => {
    return standardIpaBoardData
  },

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

  generateWordAudio: (payload: GenerateWordAudioPayload) => {
    return api<GeneratedWordAudioResponse>('/admin/ipa/media/generate-word', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  getPhonemeTtsStreamUrl,
  getWordTtsStreamUrl,
  canonicalIpaSymbol,
}
