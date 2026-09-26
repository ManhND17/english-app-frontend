import { api } from '../lib/api'
import { topicService } from './topicService'
import type { IpaPhoneme, IpaPhonemeDetail, PageResponse, SpeakingScenario, Topic } from '../types'

/** Catalogs a teacher can pick from when choosing what an assignment targets. */
export const learningTargetService = {
  listTopics: async (): Promise<Topic[]> => (await topicService.list({ size: 100, isActive: true })).content || [],
  listScenarios: async (): Promise<SpeakingScenario[]> =>
    (await api<PageResponse<SpeakingScenario>>('/speaking-scenarios?size=100&isActive=true')).content || [],
  listPhonemes: () => api<IpaPhoneme[]>('/ipa/phonemes'),
  getPhoneme: (phonemeId: number) => api<IpaPhonemeDetail>(`/ipa/phonemes/${phonemeId}`),
}
