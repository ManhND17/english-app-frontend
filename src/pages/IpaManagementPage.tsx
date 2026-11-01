import { FormEvent, memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { BookOpen, Edit3, GitCompare, HelpCircle, Languages, LayoutGrid, Plus, RefreshCw, Search, Sparkles, Trash2, Type, Volume2, Waves, X } from 'lucide-react'
import Button from '../components/common/Button'
import ConfirmDeleteModal from '../components/common/ConfirmDeleteModal'
import KpiCard from '../components/common/KpiCard'
import NoticeBanner from '../components/common/NoticeBanner'
import WordAudioGeneratorModal from '../components/ipa/WordAudioGeneratorModal'
import { toast } from '../lib/toast'
import { ipaService } from '../services/ipaService'
import type {
  AutoGenerateIpaMediaPayload,
  IpaBoardData,
  MinimalPair,
  Phoneme,
  PhonemeRule,
  PhonemeWordExample,
} from '../types'

export interface IpaManagementPageProps {
  canManage?: boolean
}

type TabType = 'chart' | 'pairs' | 'rules'
type ChartFilterType = 'ALL' | 'VOWELS' | 'MONOPHTHONGS' | 'DIPHTHONGS' | 'CONSONANTS' | 'VOICED' | 'UNVOICED'

function IpaManagementPage({ canManage = true }: IpaManagementPageProps) {
  const [activeTab, setActiveTab] = useState<TabType>('chart')
  const [chartFilter, setChartFilter] = useState<ChartFilterType>('ALL')
  const [ruleCategoryFilter, setRuleCategoryFilter] = useState('')
  const [boardData, setBoardData] = useState<IpaBoardData>({
    monophthongs: [],
    diphthongs: [],
    consonants: [],
  })
  const [minimalPairs, setMinimalPairs] = useState<MinimalPair[]>([])
  const [rules, setRules] = useState<PhonemeRule[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  const [selectedPhoneme, setSelectedPhoneme] = useState<Phoneme | null>(null)
  const [playingId, setPlayingId] = useState<string | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  const [isTtsModalOpen, setIsTtsModalOpen] = useState(false)
  const [isWordAudioModalOpen, setIsWordAudioModalOpen] = useState(false)
  const [ttsVoice, setTtsVoice] = useState('en-US-JennyNeural')
  const [ttsOverwrite, setTtsOverwrite] = useState(false)
  const [isGeneratingTts, setIsGeneratingTts] = useState(false)

  const [isEditPhonemeOpen, setIsEditPhonemeOpen] = useState(false)
  const [phonemeForm, setPhonemeForm] = useState<{
    nameVi: string
    name: string
    descriptionVi: string
    voiced: boolean
    audioUsUrl: string
    audioUkUrl: string
  }>({ nameVi: '', name: '', descriptionVi: '', voiced: false, audioUsUrl: '', audioUkUrl: '' })
  const [savingPhoneme, setSavingPhoneme] = useState(false)

  const [isWordModalOpen, setIsWordModalOpen] = useState(false)
  const [editingWord, setEditingWord] = useState<PhonemeWordExample | null>(null)
  const [wordForm, setWordForm] = useState<{
    word: string
    ipa: string
    meaningVi: string
    audioUsUrl: string
    audioUkUrl: string
  }>({ word: '', ipa: '', meaningVi: '', audioUsUrl: '', audioUkUrl: '' })
  const [savingWord, setSavingWord] = useState(false)
  const [deletingWord, setDeletingWord] = useState<PhonemeWordExample | null>(null)

  const [isPairModalOpen, setIsPairModalOpen] = useState(false)
  const [editingPair, setEditingPair] = useState<MinimalPair | null>(null)
  const [pairForm, setPairForm] = useState<{
    phoneme1Symbol: string
    phoneme2Symbol: string
    word1: string
    ipa1: string
    audio1UsUrl: string
    audio1UkUrl: string
    word2: string
    ipa2: string
    audio2UsUrl: string
    audio2UkUrl: string
    noteVi: string
  }>({
    phoneme1Symbol: '',
    phoneme2Symbol: '',
    word1: '',
    ipa1: '',
    audio1UsUrl: '',
    audio1UkUrl: '',
    word2: '',
    ipa2: '',
    audio2UsUrl: '',
    audio2UkUrl: '',
    noteVi: '',
  })
  const [savingPair, setSavingPair] = useState(false)
  const [deletingPair, setDeletingPair] = useState<MinimalPair | null>(null)

  const [isRuleModalOpen, setIsRuleModalOpen] = useState(false)
  const [editingRule, setEditingRule] = useState<PhonemeRule | null>(null)
  const [ruleForm, setRuleForm] = useState<{
    title: string
    category: string
    contentVi: string
  }>({ title: '', category: 'Đuôi từ (Suffixes)', contentVi: '' })
  const [savingRule, setSavingRule] = useState(false)
  const [deletingRule, setDeletingRule] = useState<PhonemeRule | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [boardRes, pairsRes, rulesRes] = await Promise.all([
        ipaService.getIpaBoard(),
        ipaService.listMinimalPairs(),
        ipaService.listRules(),
      ])
      setBoardData(boardRes)
      setMinimalPairs(pairsRes)
      setRules(rulesRes)
    } catch {
      setError('Không thể tải dữ liệu bảng âm IPA. Đang sử dụng cơ sở dữ liệu mẫu chuẩn.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])


  const playSound = useCallback(
    (
      id: string,
      audioUrl?: string | null,
      backupOrWord?: string | null,
      fallbackWordOrAccent?: string,
      maybeAccent: 'en-US' | 'en-GB' = 'en-US'
    ) => {
      if (audioRef.current) {
        audioRef.current.pause()
        audioRef.current.currentTime = 0
      }

      let backupUrl: string | null = null
      let word: string | undefined = undefined
      let accent: 'en-US' | 'en-GB' = 'en-US'

      const isUrl = (val?: string | null) =>
        Boolean(val && (val.startsWith('http://') || val.startsWith('https://') || val.startsWith('/')))

      if (isUrl(backupOrWord)) {
        backupUrl = backupOrWord || null
        word = fallbackWordOrAccent
        accent = maybeAccent
      } else {
        word = backupOrWord || fallbackWordOrAccent || undefined
        if (fallbackWordOrAccent === 'en-GB' || fallbackWordOrAccent === 'en-US') {
          accent = fallbackWordOrAccent
        } else if (maybeAccent) {
          accent = maybeAccent
        }
      }

      if (word && !backupUrl) {
        backupUrl = ipaService.getWordTtsStreamUrl(word, accent === 'en-GB' ? 'FEMALE' : 'MALE')
      }

      const isPhonemeSymbol = (w?: string) =>
        !w || w.length <= 2 || /[\/ːɪʊəɜɔæʌɑɒθðʃʒŋɡ]/.test(w)

      const trySpeechSynthesis = () => {
        if (word && !isPhonemeSymbol(word) && 'speechSynthesis' in window) {
          window.speechSynthesis.cancel()
          const utterance = new SpeechSynthesisUtterance(word)
          utterance.lang = accent
          utterance.rate = 0.85
          utterance.onend = () => setPlayingId(null)
          utterance.onerror = () => setPlayingId(null)
          window.speechSynthesis.speak(utterance)
        } else {
          setPlayingId(null)
        }
      }

      const tryFallback = () => {
        if (backupUrl && backupUrl !== audioUrl) {
          const backupAudio = new Audio(backupUrl)
          audioRef.current = backupAudio
          backupAudio
            .play()
            .then(() => {
              backupAudio.onended = () => setPlayingId(null)
              backupAudio.onerror = () => trySpeechSynthesis()
            })
            .catch(() => {
              trySpeechSynthesis()
            })
          return
        }

        trySpeechSynthesis()
      }

      const primaryUrl = audioUrl || backupUrl
      if (primaryUrl) {
        const audio = new Audio(primaryUrl)
        audioRef.current = audio
        setPlayingId(id)

        audio
          .play()
          .then(() => {
            audio.onended = () => setPlayingId(null)
            audio.onerror = () => tryFallback()
          })
          .catch(() => {
            tryFallback()
          })
      } else {
        tryFallback()
      }
    },
    []
  )

  const filterPhonemes = useCallback((list: Phoneme[], query: string) => {
    if (!query.trim()) return list
    const q = query.toLowerCase().trim()
    return list.filter(
      (p) =>
        p.symbol.toLowerCase().includes(q) ||
        p.name?.toLowerCase().includes(q) ||
        p.nameVi?.toLowerCase().includes(q) ||
        p.examples?.some((ex) => ex.word.toLowerCase().includes(q) || ex.ipa.toLowerCase().includes(q))
    )
  }, [])

  const filteredMonophthongs = useMemo(() => {
    if (chartFilter === 'CONSONANTS' || chartFilter === 'VOICED' || chartFilter === 'UNVOICED' || chartFilter === 'DIPHTHONGS') {
      return []
    }
    return filterPhonemes(boardData.monophthongs, search)
  }, [boardData.monophthongs, chartFilter, filterPhonemes, search])

  const filteredDiphthongs = useMemo(() => {
    if (chartFilter === 'CONSONANTS' || chartFilter === 'VOICED' || chartFilter === 'UNVOICED' || chartFilter === 'MONOPHTHONGS') {
      return []
    }
    return filterPhonemes(boardData.diphthongs, search)
  }, [boardData.diphthongs, chartFilter, filterPhonemes, search])

  const filteredConsonants = useMemo(() => {
    if (chartFilter === 'VOWELS' || chartFilter === 'MONOPHTHONGS' || chartFilter === 'DIPHTHONGS') {
      return []
    }
    let list = boardData.consonants
    if (chartFilter === 'VOICED') {
      list = list.filter((c) => c.voiced)
    } else if (chartFilter === 'UNVOICED') {
      list = list.filter((c) => !c.voiced)
    }
    return filterPhonemes(list, search)
  }, [boardData.consonants, chartFilter, filterPhonemes, search])

  const filteredMinimalPairs = useMemo(() => {
    if (!search.trim()) return minimalPairs
    const q = search.toLowerCase().trim()
    return minimalPairs.filter(
      (p) =>
        p.phoneme1Symbol?.toLowerCase().includes(q) ||
        p.phoneme2Symbol?.toLowerCase().includes(q) ||
        p.word1?.toLowerCase().includes(q) ||
        p.word2?.toLowerCase().includes(q) ||
        p.ipa1?.toLowerCase().includes(q) ||
        p.ipa2?.toLowerCase().includes(q) ||
        p.noteVi?.toLowerCase().includes(q)
    )
  }, [minimalPairs, search])

  const formatCategoryLabel = useCallback((category?: string) => {
    if (!category) return 'Chung'
    const map: Record<string, string> = {
      WORD_STRESS: 'Trọng âm từ',
      ENDING_SOUNDS: 'Đuôi từ (-ed, -s, -es)',
      LINKING_SOUNDS: 'Nối âm & Nuốt âm',
      INTONATION: 'Ngữ điệu câu',
      CONSONANT_CLUSTERS: 'Cụm phụ âm & Biến âm',
    }
    return map[category] || category
  }, [])

  const ruleCategories = useMemo(() => {
    const cats = new Set<string>()
    rules.forEach((r) => {
      if (r.category?.trim()) cats.add(r.category.trim())
    })
    return Array.from(cats)
  }, [rules])

  const filteredRules = useMemo(() => {
    return rules.filter((r) => {
      if (ruleCategoryFilter && r.category !== ruleCategoryFilter) return false
      if (!search.trim()) return true
      const q = search.toLowerCase().trim()
      return (
        r.title.toLowerCase().includes(q) ||
        r.category?.toLowerCase().includes(q) ||
        r.contentVi.toLowerCase().includes(q) ||
        r.examples?.some((ex) => ex.word.toLowerCase().includes(q) || ex.ipa.toLowerCase().includes(q))
      )
    })
  }, [rules, ruleCategoryFilter, search])

  const openDetailDrawer = useCallback(async (p: Phoneme) => {
    setSelectedPhoneme(p)
    try {
      const detail = await ipaService.getPhonemeDetail(p.id)
      setSelectedPhoneme((prev) => (prev && prev.id === p.id ? { ...prev, ...detail } : prev))
    } catch {
      // Keep state if offline
    }
  }, [])

  const closeDetailDrawer = () => {
    setSelectedPhoneme(null)
  }

  const openEditPhoneme = (p: Phoneme) => {
    setSelectedPhoneme(p)
    setPhonemeForm({
      nameVi: p.nameVi || '',
      name: p.name || '',
      descriptionVi: p.descriptionVi || '',
      voiced: Boolean(p.voiced),
      audioUsUrl: p.audioUsUrl || p.audioUrl || '',
      audioUkUrl: p.audioUkUrl || '',
    })
    setIsEditPhonemeOpen(true)
  }

  const handleSavePhoneme = async (e: FormEvent) => {
    e.preventDefault()
    if (!selectedPhoneme) return
    setSavingPhoneme(true)
    setError('')
    try {
      const payload: Partial<Phoneme> = {
        ...phonemeForm,
        audioUrl: phonemeForm.audioUsUrl || phonemeForm.audioUkUrl || '',
      }
      const updated = await ipaService.updatePhoneme(selectedPhoneme.id, payload)
      toast.success(`Đã cập nhật thông tin âm /${selectedPhoneme.symbol}/ thành công!`)
      setNotice(`Đã cập nhật thông tin âm /${selectedPhoneme.symbol}/ thành công!`)

      const updateList = (arr: Phoneme[]) =>
        arr.map((item) => (item.id === selectedPhoneme.id ? { ...item, ...payload, ...updated } : item))

      setBoardData((prev) => ({
        monophthongs: updateList(prev.monophthongs),
        diphthongs: updateList(prev.diphthongs),
        consonants: updateList(prev.consonants),
      }))

      setSelectedPhoneme((prev) => (prev ? { ...prev, ...payload, ...updated } : null))
      setIsEditPhonemeOpen(false)
    } catch (err: any) {
      toast.error(err?.message || 'Lỗi khi cập nhật thông tin âm IPA. Vui lòng thử lại.')
      setError(err?.message || 'Lỗi khi cập nhật thông tin âm IPA. Vui lòng thử lại.')
    } finally {
      setSavingPhoneme(false)
    }
  }

  const openAddWord = () => {
    setEditingWord(null)
    setWordForm({ word: '', ipa: '', meaningVi: '', audioUsUrl: '', audioUkUrl: '' })
    setIsWordModalOpen(true)
  }

  const openEditWord = (w: PhonemeWordExample) => {
    setEditingWord(w)
    setWordForm({
      word: w.word,
      ipa: w.ipa,
      meaningVi: w.meaningVi || '',
      audioUsUrl: w.audioUsUrl || w.audioUrl || '',
      audioUkUrl: w.audioUkUrl || '',
    })
    setIsWordModalOpen(true)
  }

  const handleSaveWord = async (e: FormEvent) => {
    e.preventDefault()
    if (!selectedPhoneme) return
    setSavingWord(true)
    setError('')
    try {
      const payload: Partial<PhonemeWordExample> = {
        ...wordForm,
        audioUrl: wordForm.audioUsUrl || wordForm.audioUkUrl || '',
      }

      let updatedExamples: PhonemeWordExample[]
      if (editingWord) {
        await ipaService.updateExampleWord(selectedPhoneme.id, editingWord.id, payload)
        toast.success(`Đã cập nhật từ ví dụ "${wordForm.word}"!`)
        setNotice(`Đã cập nhật từ ví dụ "${wordForm.word}"!`)
        updatedExamples = (selectedPhoneme.examples || []).map((ex) =>
          ex.id === editingWord.id ? { ...ex, ...payload } : ex
        )
      } else {
        const created = await ipaService.addExampleWord(
          selectedPhoneme.id,
          payload as Omit<PhonemeWordExample, 'id'>
        )
        toast.success(`Đã thêm từ ví dụ "${wordForm.word}" cho âm /${selectedPhoneme.symbol}/!`)
        setNotice(`Đã thêm từ ví dụ "${wordForm.word}" cho âm /${selectedPhoneme.symbol}/!`)
        updatedExamples = [...(selectedPhoneme.examples || []), created]
      }

      const updateList = (arr: Phoneme[]) =>
        arr.map((item) => (item.id === selectedPhoneme.id ? { ...item, examples: updatedExamples } : item))

      setBoardData((prev) => ({
        monophthongs: updateList(prev.monophthongs),
        diphthongs: updateList(prev.diphthongs),
        consonants: updateList(prev.consonants),
      }))

      setSelectedPhoneme((prev) => (prev ? { ...prev, examples: updatedExamples } : null))
      setIsWordModalOpen(false)
    } catch (err: any) {
      toast.error(err?.message || 'Lỗi khi lưu từ ví dụ lên máy chủ.')
      setError(err?.message || 'Lỗi khi lưu từ ví dụ lên máy chủ. Vui lòng thử lại.')
    } finally {
      setSavingWord(false)
    }
  }

  const handleDeleteWord = async () => {
    if (!selectedPhoneme || !deletingWord) return
    setIsDeleting(true)
    try {
      await ipaService.deleteExampleWord(selectedPhoneme.id, deletingWord.id)
      toast.success(`Đã xóa từ ví dụ "${deletingWord.word}"!`)
      setNotice(`Đã xóa từ ví dụ "${deletingWord.word}"!`)

      const updatedExamples = (selectedPhoneme.examples || []).filter((ex) => ex.id !== deletingWord.id)

      const updateList = (arr: Phoneme[]) =>
        arr.map((item) => (item.id === selectedPhoneme.id ? { ...item, examples: updatedExamples } : item))

      setBoardData((prev) => ({
        monophthongs: updateList(prev.monophthongs),
        diphthongs: updateList(prev.diphthongs),
        consonants: updateList(prev.consonants),
      }))

      setSelectedPhoneme((prev) => (prev ? { ...prev, examples: updatedExamples } : null))
      setDeletingWord(null)
    } catch (err: any) {
      toast.error(err?.message || 'Lỗi khi xóa từ ví dụ trên máy chủ.')
      setError(err?.message || 'Lỗi khi xóa từ ví dụ trên máy chủ.')
    } finally {
      setIsDeleting(false)
    }
  }

  const openCreatePair = () => {
    setEditingPair(null)
    setPairForm({
      phoneme1Symbol: 'iː',
      phoneme2Symbol: 'ɪ',
      word1: '',
      ipa1: '',
      audio1UsUrl: '',
      audio1UkUrl: '',
      word2: '',
      ipa2: '',
      audio2UsUrl: '',
      audio2UkUrl: '',
      noteVi: '',
    })
    setIsPairModalOpen(true)
  }

  const openEditPair = (pair: MinimalPair) => {
    setEditingPair(pair)
    setPairForm({
      phoneme1Symbol: pair.phoneme1Symbol || '',
      phoneme2Symbol: pair.phoneme2Symbol || '',
      word1: pair.word1,
      ipa1: pair.ipa1,
      audio1UsUrl: pair.audio1UsUrl || pair.audio1Url || '',
      audio1UkUrl: pair.audio1UkUrl || '',
      word2: pair.word2,
      ipa2: pair.ipa2,
      audio2UsUrl: pair.audio2UsUrl || pair.audio2Url || '',
      audio2UkUrl: pair.audio2UkUrl || '',
      noteVi: pair.noteVi || '',
    })
    setIsPairModalOpen(true)
  }

  const handleSavePair = async (e: FormEvent) => {
    e.preventDefault()
    setSavingPair(true)
    setError('')
    try {
      const payload: Partial<MinimalPair> = {
        ...pairForm,
        audio1Url: pairForm.audio1UsUrl || pairForm.audio1UkUrl || '',
        audio2Url: pairForm.audio2UsUrl || pairForm.audio2UkUrl || '',
      }
      if (editingPair) {
        const updated = await ipaService.updateMinimalPair(editingPair.id, payload)
        toast.success(`Đã cập nhật cặp âm "${pairForm.word1} - ${pairForm.word2}" thành công!`)
        setNotice(`Đã cập nhật cặp âm "${pairForm.word1} - ${pairForm.word2}" thành công!`)
        setMinimalPairs((prev) => prev.map((p) => (p.id === editingPair.id ? { ...p, ...payload, ...updated } : p)))
      } else {
        const created = await ipaService.createMinimalPair(payload as Omit<MinimalPair, 'id'>)
        toast.success(`Đã thêm cặp âm mới "${pairForm.word1} - ${pairForm.word2}" thành công!`)
        setNotice(`Đã thêm cặp âm mới "${pairForm.word1} - ${pairForm.word2}" thành công!`)
        setMinimalPairs((prev) => [created, ...prev])
      }
      setIsPairModalOpen(false)
    } catch (err: any) {
      toast.error(err?.message || 'Lỗi khi lưu cặp âm tối thiểu lên máy chủ.')
      setError(err?.message || 'Lỗi khi lưu cặp âm tối thiểu lên máy chủ.')
    } finally {
      setSavingPair(false)
    }
  }

  const handleDeletePair = async () => {
    if (!deletingPair) return
    setIsDeleting(true)
    try {
      await ipaService.deleteMinimalPair(deletingPair.id)
      toast.success(`Đã xóa cặp âm "${deletingPair.word1} - ${deletingPair.word2}" thành công!`)
      setNotice(`Đã xóa cặp âm "${deletingPair.word1} - ${deletingPair.word2}" thành công!`)
      setMinimalPairs((prev) => prev.filter((p) => p.id !== deletingPair.id))
      setDeletingPair(null)
    } catch (err: any) {
      toast.error(err?.message || 'Lỗi khi xóa cặp âm trên máy chủ.')
      setError(err?.message || 'Lỗi khi xóa cặp âm trên máy chủ.')
    } finally {
      setIsDeleting(false)
    }
  }

  const openCreateRule = () => {
    setEditingRule(null)
    setRuleForm({ title: '', category: 'Đuôi từ (Suffixes)', contentVi: '' })
    setIsRuleModalOpen(true)
  }

  const openEditRule = (rule: PhonemeRule) => {
    setEditingRule(rule)
    setRuleForm({
      title: rule.title,
      category: rule.category || 'Đuôi từ (Suffixes)',
      contentVi: rule.contentVi,
    })
    setIsRuleModalOpen(true)
  }

  const handleSaveRule = async (e: FormEvent) => {
    e.preventDefault()
    setSavingRule(true)
    setError('')
    try {
      if (editingRule) {
        const updated = await ipaService.updateRule(editingRule.id, ruleForm)
        toast.success(`Đã cập nhật quy tắc "${ruleForm.title}" thành công!`)
        setNotice(`Đã cập nhật quy tắc "${ruleForm.title}" thành công!`)
        setRules((prev) => prev.map((r) => (r.id === editingRule.id ? { ...r, ...ruleForm, ...updated } : r)))
      } else {
        const created = await ipaService.createRule(ruleForm)
        toast.success(`Đã tạo quy tắc mới "${ruleForm.title}" thành công!`)
        setNotice(`Đã tạo quy tắc mới "${ruleForm.title}" thành công!`)
        setRules((prev) => [created, ...prev])
      }
      setIsRuleModalOpen(false)
    } catch (err: any) {
      toast.error(err?.message || 'Lỗi khi lưu quy tắc ngữ âm lên máy chủ.')
      setError(err?.message || 'Lỗi khi lưu quy tắc ngữ âm lên máy chủ.')
    } finally {
      setSavingRule(false)
    }
  }

  const handleDeleteRule = async () => {
    if (!deletingRule) return
    setIsDeleting(true)
    try {
      await ipaService.deleteRule(deletingRule.id)
      toast.success(`Đã xóa quy tắc "${deletingRule.title}" thành công!`)
      setNotice(`Đã xóa quy tắc "${deletingRule.title}" thành công!`)
      setRules((prev) => prev.filter((r) => r.id !== deletingRule.id))
      setDeletingRule(null)
    } catch (err: any) {
      toast.error(err?.message || 'Lỗi khi xóa quy tắc trên máy chủ.')
      setError(err?.message || 'Lỗi khi xóa quy tắc trên máy chủ.')
    } finally {
      setIsDeleting(false)
    }
  }

  const handleAutoGenerateTts = async () => {
    setIsGeneratingTts(true)
    setError('')
    try {
      const payload: AutoGenerateIpaMediaPayload = {
        voice: ttsVoice,
        overwriteExisting: ttsOverwrite,
      }
      const res = await ipaService.autoGenerateMedia(payload)
      const msg = res.message || `Đã kích hoạt Azure TTS tạo thành công ${res.successCount || 44} file âm thanh mẫu!`
      toast.success(msg)
      setNotice(msg)
      setIsTtsModalOpen(false)
      loadData()
    } catch {
      toast.error('Lỗi kết nối Azure TTS Service. Vui lòng kiểm tra cấu hình Azure API Key trên Backend.')
      setError('Lỗi kết nối Azure TTS Service. Vui lòng kiểm tra cấu hình Azure API Key trên Backend.')
    } finally {
      setIsGeneratingTts(false)
    }
  }

  const totalPhonemes = boardData.monophthongs.length + boardData.diphthongs.length + boardData.consonants.length
  const totalVowels = boardData.monophthongs.length + boardData.diphthongs.length
  const voicedCount = boardData.consonants.filter((c) => c.voiced).length
  const unvoicedCount = boardData.consonants.filter((c) => !c.voiced).length

  return (
    <div className="sm-page ipa-page">
      <NoticeBanner message={notice} type="success" onDismiss={() => setNotice('')} />
      <NoticeBanner message={error} type="error" onDismiss={() => setError('')} />

      <div className="sm-kpi-grid">
        <KpiCard
          icon={<Languages size={18} />}
          label="Tổng số âm IPA"
          value={String(totalPhonemes || 44)}
          sub="Bảng phiên âm quốc tế"
        />
        <KpiCard
          icon={<Waves size={18} />}
          label="Nguyên âm (Vowels)"
          value={String(totalVowels || 20)}
          sub={`${boardData.monophthongs.length || 12} đơn • ${boardData.diphthongs.length || 8} đôi`}
        />
        <KpiCard
          icon={<Type size={18} />}
          label="Phụ âm (Consonants)"
          value={String(boardData.consonants.length || 24)}
          sub={`${voicedCount || 15} hữu thanh • ${unvoicedCount || 9} vô thanh`}
        />
        <KpiCard
          icon={<BookOpen size={18} />}
          label="Cặp âm & Quy tắc"
          value={`${minimalPairs.length} / ${rules.length}`}
          sub={`${minimalPairs.length} cặp âm • ${rules.length} quy tắc ngữ âm`}
        />
      </div>

      <section className="sm-card sm-list-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="sm-subnav-bar">
          <div className="sm-subnav-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'chart'}
              className={`sm-subnav-tab ${activeTab === 'chart' ? 'active' : ''}`}
              onClick={() => {
                setActiveTab('chart')
                setSearch('')
              }}
            >
              <LayoutGrid size={15} />
              <span>Bảng 44 Âm IPA</span>
              <span className="sm-subnav-badge">{totalPhonemes || 44}</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'pairs'}
              className={`sm-subnav-tab ${activeTab === 'pairs' ? 'active' : ''}`}
              onClick={() => {
                setActiveTab('pairs')
                setSearch('')
              }}
            >
              <GitCompare size={15} />
              <span>Cặp âm tối thiểu</span>
              <span className="sm-subnav-badge">{minimalPairs.length}</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'rules'}
              className={`sm-subnav-tab ${activeTab === 'rules' ? 'active' : ''}`}
              onClick={() => {
                setActiveTab('rules')
                setSearch('')
              }}
            >
              <BookOpen size={15} />
              <span>Quy tắc ngữ âm</span>
              <span className="sm-subnav-badge">{rules.length}</span>
            </button>
          </div>
        </div>

        <div className="sm-list-toolbar" style={{ padding: '12px 18px', borderBottom: '1px solid #f1f5f9' }}>
          <div className="sm-toolbar-filters">
            <label className="sm-search-wrap">
              <Search size={15} />
              <input
                type="text"
                placeholder={
                  activeTab === 'chart'
                    ? 'Tìm ký hiệu âm, từ ví dụ...'
                    : activeTab === 'pairs'
                    ? 'Tìm cặp từ, phiên âm...'
                    : 'Tìm quy tắc, đuôi từ...'
                }
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Tìm kiếm"
              />
            </label>

            {activeTab === 'chart' && (
              <select
                className="cm-select"
                value={chartFilter}
                aria-label="Lọc nhóm âm"
                onChange={(e) => setChartFilter(e.target.value as ChartFilterType)}
              >
                <option value="ALL">Tất cả nhóm âm (44)</option>
                <option value="VOWELS">Nguyên âm (20 âm)</option>
                <option value="MONOPHTHONGS">Nguyên âm đơn (12 âm)</option>
                <option value="DIPHTHONGS">Nguyên âm đôi (8 âm)</option>
                <option value="CONSONANTS">Phụ âm (24 âm)</option>
                <option value="VOICED">Phụ âm Hữu thanh (15 âm)</option>
                <option value="UNVOICED">Phụ âm Vô thanh (9 âm)</option>
              </select>
            )}

            {activeTab === 'rules' && (
              <select
                className="cm-select"
                value={ruleCategoryFilter}
                aria-label="Lọc danh mục quy tắc"
                onChange={(e) => setRuleCategoryFilter(e.target.value)}
              >
                <option value="">Tất cả phân loại</option>
                {ruleCategories.map((c) => (
                  <option key={c} value={c}>
                    {formatCategoryLabel(c)}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="sm-list-actions">
            {canManage && activeTab === 'chart' && (
              <Button
                variant="outline"
                icon={<Volume2 size={15} />}
                onClick={() => setIsTtsModalOpen(true)}
                title="Tạo file phát âm mẫu qua Azure Neural TTS"
              >
                Azure TTS Sinh Audio
              </Button>
            )}


            {canManage && activeTab === 'pairs' && (
              <Button variant="primary" icon={<Plus size={16} />} onClick={openCreatePair}>
                Thêm cặp âm
              </Button>
            )}

            {canManage && activeTab === 'rules' && (
              <Button variant="primary" icon={<Plus size={16} />} onClick={openCreateRule}>
                Thêm quy tắc
              </Button>
            )}

            {canManage && (
              <Button
                variant="outline"
                icon={<Sparkles size={15} />}
                onClick={() => setIsWordAudioModalOpen(true)}
                title="Sinh link phát âm từ vựng (chọn US/UK, Nam/Nữ)"
              >
                Sinh Audio Từ Vựng
              </Button>
            )}

            <Button
              variant="outline"
              size="icon"
              title="Làm mới"
              aria-label="Làm mới"
              disabled={loading}
              onClick={loadData}
            >
              <RefreshCw size={15} className={loading ? 'cm-spin' : ''} />
            </Button>
          </div>
        </div>

        {activeTab === 'chart' && (
          <div className="ipa-board-layout">
            {(filteredMonophthongs.length > 0 || filteredDiphthongs.length > 0) && (
              <div className="ipa-section-card">
                <div className="ipa-section-header">
                  <div className="ipa-section-title-wrap">
                    <span className="ipa-section-icon">
                      <Waves size={16} />
                    </span>
                    <h2 className="ipa-section-title">Nguyên Âm (Vowels - 20 âm)</h2>
                  </div>
                  <span className="ipa-section-desc">12 nguyên âm đơn & 8 nguyên âm đôi</span>
                </div>

                {filteredMonophthongs.length > 0 && (
                  <>
                    <div className="ipa-subgroup-label">
                      <span>Nguyên âm đơn (Monophthongs - {filteredMonophthongs.length})</span>
                    </div>
                    <div className="ipa-grid">
                      {filteredMonophthongs.map((p) => {
                        const isPlayingUs = playingId === `p-us-${p.id}`
                        const isPlayingUk = playingId === `p-uk-${p.id}`
                        const isPlayingWord = playingId === `p-w-${p.id}`
                        const firstExample = p.examples?.[0]
                        return (
                          <div
                            key={p.id}
                            className={`ipa-card ${selectedPhoneme?.id === p.id ? 'selected' : ''}`}
                            onClick={() => openDetailDrawer(p)}
                            title="Bấm để xem chi tiết khẩu hình và từ ví dụ"
                          >
                            <div className="ipa-card-top">
                              <span className="ipa-type-tag ipa-type-tag--vowel">Đơn</span>
                            </div>

                            <span className="ipa-card-symbol">/{p.symbol}/</span>
                            <span className="ipa-card-name">{p.nameVi || p.name || 'Nguyên âm'}</span>

                            <div className="ipa-card-audio-row">
                              <button
                                type="button"
                                className={`ipa-audio-chip ipa-audio-chip--us ${isPlayingUs ? 'playing' : ''}`}
                                title={`Nghe âm /${p.symbol}/ giọng Mỹ (US)`}
                                onClick={(e) => {
                                  e.stopPropagation()
                                  playSound(
                                    `p-us-${p.id}`,
                                    p.audioUsUrl || p.audioUrl,
                                    ipaService.getPhonemeTtsStreamUrl(p.symbol, 'MALE'),
                                    firstExample?.word,
                                    'en-US'
                                  )
                                }}
                              >
                                <Volume2 size={10} />
                                <span>US</span>
                              </button>
                              <button
                                type="button"
                                className={`ipa-audio-chip ipa-audio-chip--uk ${isPlayingUk ? 'playing' : ''}`}
                                title={`Nghe âm /${p.symbol}/ giọng Anh (UK)`}
                                onClick={(e) => {
                                  e.stopPropagation()
                                  playSound(
                                    `p-uk-${p.id}`,
                                    p.audioUkUrl || p.audioUrl,
                                    ipaService.getPhonemeTtsStreamUrl(p.symbol, 'FEMALE'),
                                    firstExample?.word,
                                    'en-GB'
                                  )
                                }}
                              >
                                <Volume2 size={10} />
                                <span>UK</span>
                              </button>
                            </div>

                            {firstExample ? (
                              <div
                                className="ipa-card-example"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  playSound(
                                    `p-w-${p.id}`,
                                    firstExample.audioUsUrl || firstExample.audioUrl,
                                    firstExample.ttsUrl,
                                    firstExample.word,
                                    'en-US'
                                  )
                                }}
                                title={`Nghe từ ví dụ "${firstExample.word}"`}
                              >
                                <span className="ipa-card-example-word">{firstExample.word}</span>
                                <Volume2
                                  size={11}
                                  className={`ipa-card-example-icon ${isPlayingWord ? 'playing' : ''}`}
                                />
                              </div>
                            ) : (
                              <div className="ipa-card-example-empty">Chưa có ví dụ</div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </>
                )}

                {filteredDiphthongs.length > 0 && (
                  <>
                    <div className="ipa-subgroup-label">
                      <span>Nguyên âm đôi (Diphthongs - {filteredDiphthongs.length})</span>
                    </div>
                    <div className="ipa-grid">
                      {filteredDiphthongs.map((p) => {
                        const isPlayingUs = playingId === `p-us-${p.id}`
                        const isPlayingUk = playingId === `p-uk-${p.id}`
                        const isPlayingWord = playingId === `p-w-${p.id}`
                        const firstExample = p.examples?.[0]
                        return (
                          <div
                            key={p.id}
                            className={`ipa-card ${selectedPhoneme?.id === p.id ? 'selected' : ''}`}
                            onClick={() => openDetailDrawer(p)}
                            title="Bấm để xem chi tiết khẩu hình và từ ví dụ"
                          >
                            <div className="ipa-card-top">
                              <span className="ipa-type-tag ipa-type-tag--vowel">Đôi</span>
                            </div>

                            <span className="ipa-card-symbol">/{p.symbol}/</span>
                            <span className="ipa-card-name">{p.nameVi || p.name || 'Nguyên âm đôi'}</span>

                            <div className="ipa-card-audio-row">
                              <button
                                type="button"
                                className={`ipa-audio-chip ipa-audio-chip--us ${isPlayingUs ? 'playing' : ''}`}
                                title={`Nghe âm /${p.symbol}/ giọng Mỹ (US)`}
                                onClick={(e) => {
                                  e.stopPropagation()
                                  playSound(
                                    `p-us-${p.id}`,
                                    p.audioUsUrl || p.audioUrl,
                                    ipaService.getPhonemeTtsStreamUrl(p.symbol, 'MALE'),
                                    firstExample?.word,
                                    'en-US'
                                  )
                                }}
                              >
                                <Volume2 size={10} />
                                <span>US</span>
                              </button>
                              <button
                                type="button"
                                className={`ipa-audio-chip ipa-audio-chip--uk ${isPlayingUk ? 'playing' : ''}`}
                                title={`Nghe âm /${p.symbol}/ giọng Anh (UK)`}
                                onClick={(e) => {
                                  e.stopPropagation()
                                  playSound(
                                    `p-uk-${p.id}`,
                                    p.audioUkUrl || p.audioUrl,
                                    ipaService.getPhonemeTtsStreamUrl(p.symbol, 'FEMALE'),
                                    firstExample?.word,
                                    'en-GB'
                                  )
                                }}
                              >
                                <Volume2 size={10} />
                                <span>UK</span>
                              </button>
                            </div>

                            {firstExample ? (
                              <div
                                className="ipa-card-example"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  playSound(
                                    `p-w-${p.id}`,
                                    firstExample.audioUsUrl || firstExample.audioUrl,
                                    firstExample.ttsUrl,
                                    firstExample.word,
                                    'en-US'
                                  )
                                }}
                                title={`Nghe từ ví dụ "${firstExample.word}"`}
                              >
                                <span className="ipa-card-example-word">{firstExample.word}</span>
                                <Volume2
                                  size={11}
                                  className={`ipa-card-example-icon ${isPlayingWord ? 'playing' : ''}`}
                                />
                              </div>
                            ) : (
                              <div className="ipa-card-example-empty">Chưa có ví dụ</div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </>
                )}
              </div>
            )}

            {filteredConsonants.length > 0 && (
              <div className="ipa-section-card">
                <div className="ipa-section-header">
                  <div className="ipa-section-title-wrap">
                    <span className="ipa-section-icon blue">
                      <Type size={16} />
                    </span>
                    <h2 className="ipa-section-title">Phụ Âm (Consonants - 24 âm)</h2>
                  </div>
                  <span className="ipa-section-desc">Phân loại theo Phụ âm Hữu thanh & Vô thanh</span>
                </div>

                <div className="ipa-grid">
                  {filteredConsonants.map((p) => {
                    const isPlayingUs = playingId === `p-us-${p.id}`
                    const isPlayingUk = playingId === `p-uk-${p.id}`
                    const isPlayingWord = playingId === `p-w-${p.id}`
                    const firstExample = p.examples?.[0]
                    return (
                      <div
                        key={p.id}
                        className={`ipa-card ${selectedPhoneme?.id === p.id ? 'selected' : ''}`}
                        onClick={() => openDetailDrawer(p)}
                        title="Bấm để xem chi tiết khẩu hình và từ ví dụ"
                      >
                        <div className="ipa-card-top">
                          <span
                            className={`ipa-type-tag ${
                              p.voiced ? 'ipa-type-tag--voiced' : 'ipa-type-tag--unvoiced'
                            }`}
                          >
                            {p.voiced ? 'Hữu thanh' : 'Vô thanh'}
                          </span>
                        </div>

                        <span className="ipa-card-symbol">/{p.symbol}/</span>
                        <span className="ipa-card-name">{p.nameVi || p.name || 'Phụ âm'}</span>

                        <div className="ipa-card-audio-row">
                          <button
                            type="button"
                            className={`ipa-audio-chip ipa-audio-chip--us ${isPlayingUs ? 'playing' : ''}`}
                            title={`Nghe âm /${p.symbol}/ giọng Mỹ (US)`}
                            onClick={(e) => {
                              e.stopPropagation()
                              playSound(
                                `p-us-${p.id}`,
                                p.audioUsUrl || p.audioUrl,
                                ipaService.getPhonemeTtsStreamUrl(p.symbol, 'MALE'),
                                firstExample?.word,
                                'en-US'
                              )
                            }}
                          >
                            <Volume2 size={10} />
                            <span>US</span>
                          </button>
                          <button
                            type="button"
                            className={`ipa-audio-chip ipa-audio-chip--uk ${isPlayingUk ? 'playing' : ''}`}
                            title={`Nghe âm /${p.symbol}/ giọng Anh (UK)`}
                            onClick={(e) => {
                              e.stopPropagation()
                              playSound(
                                `p-uk-${p.id}`,
                                p.audioUkUrl || p.audioUrl,
                                ipaService.getPhonemeTtsStreamUrl(p.symbol, 'FEMALE'),
                                firstExample?.word,
                                'en-GB'
                              )
                            }}
                          >
                            <Volume2 size={10} />
                            <span>UK</span>
                          </button>
                        </div>

                        {firstExample ? (
                          <div
                            className="ipa-card-example"
                            onClick={(e) => {
                              e.stopPropagation()
                              playSound(
                                `p-w-${p.id}`,
                                firstExample.audioUsUrl || firstExample.audioUrl,
                                firstExample.ttsUrl,
                                firstExample.word,
                                'en-US'
                              )
                            }}
                            title={`Nghe từ ví dụ "${firstExample.word}"`}
                          >
                            <span className="ipa-card-example-word">{firstExample.word}</span>
                            <Volume2
                              size={11}
                              className={`ipa-card-example-icon ${isPlayingWord ? 'playing' : ''}`}
                            />
                          </div>
                        ) : (
                          <div className="ipa-card-example-empty">Chưa có ví dụ</div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {filteredMonophthongs.length === 0 &&
              filteredDiphthongs.length === 0 &&
              filteredConsonants.length === 0 && (
                <div className="ipa-empty-state">
                  <Search size={32} />
                  <div className="ipa-empty-state-title">Không tìm thấy âm IPA phù hợp</div>
                  <div className="ipa-empty-state-desc">Thử thay đổi từ khóa tìm kiếm hoặc bộ lọc nhóm âm</div>
                </div>
              )}
          </div>
        )}

        {activeTab === 'pairs' && (
          <div>
            {filteredMinimalPairs.length > 0 ? (
              <div className="ipa-pairs-grid">
                {filteredMinimalPairs.map((pair) => {
                  const isPlaying1Us = playingId === `pair1-us-${pair.id}`
                  const isPlaying1Uk = playingId === `pair1-uk-${pair.id}`
                  const isPlaying2Us = playingId === `pair2-us-${pair.id}`
                  const isPlaying2Uk = playingId === `pair2-uk-${pair.id}`
                  return (
                    <div key={pair.id} className="ipa-pair-card">
                      <div className="ipa-pair-header">
                        <div className="ipa-pair-title">
                          <span className="ipa-pair-phoneme">/{pair.phoneme1Symbol}/</span>
                          <span className="ipa-pair-divider">vs</span>
                          <span className="ipa-pair-phoneme">/{pair.phoneme2Symbol}/</span>
                        </div>

                        {canManage && (
                          <div className="ipa-action-btns">
                            <button
                              type="button"
                              className="ipa-icon-action"
                              title="Chỉnh sửa cặp âm"
                              onClick={() => openEditPair(pair)}
                            >
                              <Edit3 size={13} />
                            </button>
                            <button
                              type="button"
                              className="ipa-icon-action danger"
                              title="Xóa cặp âm"
                              onClick={() => setDeletingPair(pair)}
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="ipa-pair-comparison">
                        <div className="ipa-pair-word-box">
                          <div className="ipa-pair-word-name">{pair.word1}</div>
                          <div className="ipa-pair-word-ipa">{pair.ipa1}</div>
                          <div className="ipa-pair-audio-row">
                            <button
                              type="button"
                              className={`ipa-audio-chip ipa-audio-chip--us ${isPlaying1Us ? 'playing' : ''}`}
                              title={`Nghe "${pair.word1}" giọng Mỹ (US)`}
                              onClick={() =>
                                playSound(
                                  `pair1-us-${pair.id}`,
                                  pair.audio1UsUrl || pair.audio1Url,
                                  pair.word1,
                                  'en-US'
                                )
                              }
                            >
                              <Volume2 size={10} />
                              <span>US</span>
                            </button>
                            <button
                              type="button"
                              className={`ipa-audio-chip ipa-audio-chip--uk ${isPlaying1Uk ? 'playing' : ''}`}
                              title={`Nghe "${pair.word1}" giọng Anh (UK)`}
                              onClick={() =>
                                playSound(
                                  `pair1-uk-${pair.id}`,
                                  pair.audio1UkUrl || pair.audio1Url,
                                  pair.word1,
                                  'en-GB'
                                )
                              }
                            >
                              <Volume2 size={10} />
                              <span>UK</span>
                            </button>
                          </div>
                        </div>

                        <div className="ipa-pair-center-vs">VS</div>

                        <div className="ipa-pair-word-box">
                          <div className="ipa-pair-word-name">{pair.word2}</div>
                          <div className="ipa-pair-word-ipa">{pair.ipa2}</div>
                          <div className="ipa-pair-audio-row">
                            <button
                              type="button"
                              className={`ipa-audio-chip ipa-audio-chip--us ${isPlaying2Us ? 'playing' : ''}`}
                              title={`Nghe "${pair.word2}" giọng Mỹ (US)`}
                              onClick={() =>
                                playSound(
                                  `pair2-us-${pair.id}`,
                                  pair.audio2UsUrl || pair.audio2Url,
                                  pair.word2,
                                  'en-US'
                                )
                              }
                            >
                              <Volume2 size={10} />
                              <span>US</span>
                            </button>
                            <button
                              type="button"
                              className={`ipa-audio-chip ipa-audio-chip--uk ${isPlaying2Uk ? 'playing' : ''}`}
                              title={`Nghe "${pair.word2}" giọng Anh (UK)`}
                              onClick={() =>
                                playSound(
                                  `pair2-uk-${pair.id}`,
                                  pair.audio2UkUrl || pair.audio2Url,
                                  pair.word2,
                                  'en-GB'
                                )
                              }
                            >
                              <Volume2 size={10} />
                              <span>UK</span>
                            </button>
                          </div>
                        </div>
                      </div>

                      {pair.noteVi && <p className="ipa-pair-note">{pair.noteVi}</p>}
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="ipa-empty-state">
                <GitCompare size={32} />
                <div className="ipa-empty-state-title">Chưa có cặp âm tối thiểu nào</div>
                <div className="ipa-empty-state-desc">Thử tìm kiếm từ khóa khác hoặc bấm "Thêm cặp âm"</div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'rules' && (
          <div>
            {filteredRules.length > 0 ? (
              <div className="ipa-rules-grid">
                {filteredRules.map((rule) => (
                  <div key={rule.id} className="ipa-rule-card">
                    <div className="ipa-rule-header">
                      <div className="ipa-rule-title-group">
                        {rule.category && <span className="ipa-rule-badge">{formatCategoryLabel(rule.category)}</span>}
                        <h3 className="ipa-rule-title">{rule.title}</h3>
                      </div>

                      {canManage && (
                        <div className="ipa-action-btns">
                          <button
                            type="button"
                            className="ipa-icon-action"
                            title="Chỉnh sửa quy tắc"
                            onClick={() => openEditRule(rule)}
                          >
                            <Edit3 size={13} />
                          </button>
                          <button
                            type="button"
                            className="ipa-icon-action danger"
                            title="Xóa quy tắc"
                            onClick={() => setDeletingRule(rule)}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      )}
                    </div>

                    <p className="ipa-rule-content">{rule.contentVi}</p>

                    {rule.examples && rule.examples.length > 0 && (
                      <div className="ipa-rule-examples">
                        <div className="ipa-rule-examples-label">Ví dụ minh họa:</div>
                        <div className="ipa-rule-examples-chips">
                          {rule.examples.map((ex, idx) => (
                            <div key={idx} className="ipa-rule-chip">
                              <span className="ipa-rule-chip-word">{ex.word}</span>
                              <span className="ipa-rule-chip-ipa">{ex.ipa}</span>
                              {ex.note && <span className="ipa-rule-chip-note">({ex.note})</span>}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="ipa-empty-state">
                <BookOpen size={32} />
                <div className="ipa-empty-state-title">Chưa có quy tắc ngữ âm nào</div>
                <div className="ipa-empty-state-desc">Thử tìm kiếm hoặc bấm "Thêm quy tắc" mới</div>
              </div>
            )}
          </div>
        )}
      </section>

      {selectedPhoneme && (
        <div className="ipa-drawer-backdrop" onClick={closeDetailDrawer}>
          <div className="ipa-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="ipa-drawer-header">
              <div className="ipa-drawer-header-left">
                <div className="ipa-drawer-symbol-badge">/{selectedPhoneme.symbol}/</div>
                <div className="ipa-drawer-title-info">
                  <h3 className="ipa-drawer-title">
                    {selectedPhoneme.nameVi || selectedPhoneme.name || `Âm /${selectedPhoneme.symbol}/`}
                  </h3>
                  <span className="ipa-drawer-subtitle">
                    {selectedPhoneme.type === 'MONOPHTHONG'
                      ? 'Nguyên âm đơn'
                      : selectedPhoneme.type === 'DIPHTHONG'
                      ? 'Nguyên âm đôi'
                      : `Phụ âm (${selectedPhoneme.voiced ? 'Hữu thanh' : 'Vô thanh'})`}
                    {selectedPhoneme.name && ` • ${selectedPhoneme.name}`}
                  </span>
                </div>
              </div>

              <div className="ipa-drawer-header-actions">
                {canManage && (
                  <button
                    type="button"
                    className="ipa-icon-action"
                    title="Chỉnh sửa khẩu hình & audio âm"
                    onClick={() => openEditPhoneme(selectedPhoneme)}
                  >
                    <Edit3 size={14} />
                  </button>
                )}
                <button
                  type="button"
                  className="ipa-drawer-close-btn"
                  onClick={closeDetailDrawer}
                  title="Đóng panel"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <div className="ipa-drawer-body">
              <div className="ipa-drawer-sound-card">
                <div className="ipa-drawer-card-label">
                  <Volume2 size={13} />
                  <span>Phát âm mẫu của âm /{selectedPhoneme.symbol}/</span>
                </div>
                <div className="ipa-drawer-sound-btns">
                  <button
                    type="button"
                    className={`ipa-drawer-sound-btn us ${
                      playingId === `drawer-sound-us-${selectedPhoneme.id}` ? 'playing' : ''
                    }`}
                    title="Nghe phát âm chuẩn giọng Mỹ (US)"
                    onClick={() =>
                      playSound(
                        `drawer-sound-us-${selectedPhoneme.id}`,
                        selectedPhoneme.audioUsUrl || selectedPhoneme.audioUrl,
                        ipaService.getPhonemeTtsStreamUrl(selectedPhoneme.symbol, 'MALE'),
                        selectedPhoneme.examples?.[0]?.word,
                        'en-US'
                      )
                    }
                  >
                    <Volume2 size={14} />
                    <span>Giọng Mỹ (US)</span>
                  </button>
                  <button
                    type="button"
                    className={`ipa-drawer-sound-btn uk ${
                      playingId === `drawer-sound-uk-${selectedPhoneme.id}` ? 'playing' : ''
                    }`}
                    title="Nghe phát âm chuẩn giọng Anh (UK)"
                    onClick={() =>
                      playSound(
                        `drawer-sound-uk-${selectedPhoneme.id}`,
                        selectedPhoneme.audioUkUrl || selectedPhoneme.audioUrl,
                        ipaService.getPhonemeTtsStreamUrl(selectedPhoneme.symbol, 'FEMALE'),
                        selectedPhoneme.examples?.[0]?.word,
                        'en-GB'
                      )
                    }
                  >
                    <Volume2 size={14} />
                    <span>Giọng Anh (UK)</span>
                  </button>
                </div>
              </div>

              <div className="ipa-drawer-guide-card">
                <div className="ipa-drawer-card-label">
                  <HelpCircle size={13} />
                  <span>Hướng dẫn khẩu hình & phát âm chuẩn</span>
                </div>
                <p className="ipa-drawer-guide-text">
                  {selectedPhoneme.descriptionVi ||
                    'Chưa có hướng dẫn khẩu hình chi tiết. Vui lòng nhấn nút chỉnh sửa để bổ sung.'}
                </p>
              </div>

              <div className="ipa-drawer-guide-card">
                <div className="ipa-drawer-words-header">
                  <div className="ipa-drawer-card-label">
                    <span>Từ ví dụ minh họa ({selectedPhoneme.examples?.length || 0})</span>
                  </div>
                  {canManage && (
                    <Button variant="outline" size="sm" icon={<Plus size={13} />} onClick={openAddWord}>
                      Thêm từ
                    </Button>
                  )}
                </div>

                {!selectedPhoneme.examples || selectedPhoneme.examples.length === 0 ? (
                  <p style={{ fontSize: '13px', color: '#94a3b8', margin: '8px 0 0' }}>
                    Chưa có từ ví dụ nào cho âm này.
                  </p>
                ) : (
                  <div className="ipa-drawer-words-list" style={{ marginTop: '10px' }}>
                    {selectedPhoneme.examples.map((ex) => {
                      const isPlayingUs = playingId === `word-us-${ex.id}`
                      const isPlayingUk = playingId === `word-uk-${ex.id}`
                      return (
                        <div key={ex.id} className="ipa-drawer-word-row">
                          <div className="ipa-drawer-word-left">
                            <div className="ipa-drawer-word-main">
                              <span className="ipa-drawer-word-text">{ex.word}</span>
                              <span className="ipa-drawer-word-ipa">{ex.ipa}</span>
                            </div>
                            {ex.meaningVi && (
                              <span className="ipa-drawer-word-meaning">{ex.meaningVi}</span>
                            )}
                          </div>

                          <div className="ipa-drawer-word-actions">
                            <button
                              type="button"
                              className={`ipa-audio-chip ipa-audio-chip--us ${isPlayingUs ? 'playing' : ''}`}
                              title={`Nghe phát âm "${ex.word}" giọng Mỹ (US)`}
                              onClick={() =>
                                playSound(
                                  `word-us-${ex.id}`,
                                  ex.audioUsUrl || ex.audioUrl,
                                  ex.ttsUrl,
                                  ex.word,
                                  'en-US'
                                )
                              }
                            >
                              <Volume2 size={10} />
                              <span>US</span>
                            </button>
                            <button
                              type="button"
                              className={`ipa-audio-chip ipa-audio-chip--uk ${isPlayingUk ? 'playing' : ''}`}
                              title={`Nghe phát âm "${ex.word}" giọng Anh (UK)`}
                              onClick={() =>
                                playSound(
                                  `word-uk-${ex.id}`,
                                  ex.audioUkUrl || ex.audioUrl,
                                  ex.ttsUrl,
                                  ex.word,
                                  'en-GB'
                                )
                              }
                            >
                              <Volume2 size={10} />
                              <span>UK</span>
                            </button>
                            {canManage && (
                              <>
                                <button
                                  type="button"
                                  className="ipa-icon-action"
                                  title="Chỉnh sửa từ"
                                  onClick={() => openEditWord(ex)}
                                >
                                  <Edit3 size={12} />
                                </button>
                                <button
                                  type="button"
                                  className="ipa-icon-action danger"
                                  title="Xóa từ"
                                  onClick={() => setDeletingWord(ex)}
                                >
                                  <Trash2 size={12} />
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {isTtsModalOpen && (
        <div className="ipa-modal-overlay" onClick={() => setIsTtsModalOpen(false)}>
          <div className="ipa-modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="ipa-modal-header">
              <h3 className="ipa-modal-title">
                <Volume2 size={17} color="var(--brand)" />
                Azure TTS Sinh Audio Hàng Loạt
              </h3>
              <button
                type="button"
                className="ipa-drawer-close-btn"
                onClick={() => setIsTtsModalOpen(false)}
              >
                <X size={16} />
              </button>
            </div>

            <div className="ipa-modal-body">
              <div className="ipa-tts-info-banner">
                <Volume2 size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
                <span>
                  Hệ thống sử dụng <strong>Azure Neural Text-to-Speech</strong> của Microsoft để tạo các file phát âm chất lượng cao cho toàn bộ 44 âm IPA và các từ ví dụ.
                </span>
              </div>

              <div className="ipa-form-group">
                <label className="ipa-form-label">Chọn giọng đọc chuẩn (Voice Persona)</label>
                <select
                  className="ipa-form-select"
                  value={ttsVoice}
                  onChange={(e) => setTtsVoice(e.target.value)}
                >
                  <option value="en-US-JennyNeural">en-US-JennyNeural (Nữ - Mỹ Chuẩn Bản Xứ)</option>
                  <option value="en-US-GuyNeural">en-US-GuyNeural (Nam - Mỹ Tự Nhiên)</option>
                  <option value="en-GB-SoniaNeural">en-GB-SoniaNeural (Nữ - Anh Anh RP Chuẩn)</option>
                  <option value="en-GB-RyanNeural">en-GB-RyanNeural (Nam - Anh Anh Trầm Ấm)</option>
                </select>
              </div>

              <label className="ipa-form-checkbox-row">
                <input
                  type="checkbox"
                  checked={ttsOverwrite}
                  onChange={(e) => setTtsOverwrite(e.target.checked)}
                />
                <span>Ghi đè lại các file âm thanh đã tồn tại</span>
              </label>
            </div>

            <div className="ipa-modal-footer">
              <Button
                variant="outline"
                size="md"
                onClick={() => setIsTtsModalOpen(false)}
                disabled={isGeneratingTts}
              >
                Hủy bỏ
              </Button>
              <Button
                variant="primary"
                size="md"
                icon={<Volume2 size={15} className={isGeneratingTts ? 'cm-spin' : ''} />}
                onClick={handleAutoGenerateTts}
                disabled={isGeneratingTts}
              >
                {isGeneratingTts ? 'Đang tạo Audio qua Azure...' : 'Bắt đầu sinh âm thanh'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {isEditPhonemeOpen && selectedPhoneme && (
        <div className="ipa-modal-overlay" onClick={() => setIsEditPhonemeOpen(false)}>
          <div className="ipa-modal-dialog" onClick={(e) => e.stopPropagation()}>
            <form onSubmit={handleSavePhoneme}>
              <div className="ipa-modal-header">
                <h3 className="ipa-modal-title">
                  <Edit3 size={16} color="var(--brand)" />
                  Chỉnh sửa âm /{selectedPhoneme.symbol}/
                </h3>
                <button
                  type="button"
                  className="ipa-drawer-close-btn"
                  onClick={() => setIsEditPhonemeOpen(false)}
                >
                  <X size={16} />
                </button>
              </div>

              <div className="ipa-modal-body">
                <div className="ipa-form-group">
                  <label className="ipa-form-label">Tên tiếng Việt chuẩn</label>
                  <input
                    type="text"
                    className="ipa-form-input"
                    value={phonemeForm.nameVi}
                    onChange={(e) => setPhonemeForm({ ...phonemeForm, nameVi: e.target.value })}
                    placeholder="Ví dụ: Âm i dài, Âm a bẹt..."
                    required
                  />
                </div>

                <div className="ipa-form-group">
                  <label className="ipa-form-label">Tên thuật ngữ tiếng Anh</label>
                  <input
                    type="text"
                    className="ipa-form-input"
                    value={phonemeForm.name}
                    onChange={(e) => setPhonemeForm({ ...phonemeForm, name: e.target.value })}
                    placeholder="Ví dụ: Long e, Short i, Ash..."
                  />
                </div>

                <div className="ipa-form-group">
                  <label className="ipa-form-label">Hướng dẫn khẩu hình & cách phát âm</label>
                  <textarea
                    className="ipa-form-textarea"
                    rows={4}
                    value={phonemeForm.descriptionVi}
                    onChange={(e) => setPhonemeForm({ ...phonemeForm, descriptionVi: e.target.value })}
                    placeholder="Vị trí mở miệng, chuyển động của môi, răng, đầu lưỡi..."
                    required
                  />
                </div>

                {selectedPhoneme.type === 'CONSONANT' && (
                  <label className="ipa-form-checkbox-row">
                    <input
                      type="checkbox"
                      checked={phonemeForm.voiced}
                      onChange={(e) => setPhonemeForm({ ...phonemeForm, voiced: e.target.checked })}
                    />
                    <span>Là phụ âm Hữu thanh (Voiced - Rung thanh quản)</span>
                  </label>
                )}

                <div className="ipa-form-group">
                  <label className="ipa-form-label">Link Audio phát âm riêng - Giọng Mỹ (US)</label>
                  <div className="ipa-audio-input-wrap">
                    <input
                      type="text"
                      className="ipa-form-input"
                      value={phonemeForm.audioUsUrl}
                      onChange={(e) => setPhonemeForm({ ...phonemeForm, audioUsUrl: e.target.value })}
                      placeholder="/audio/ipa/us/p01.wav hoặc https://..."
                    />
                    <button
                      type="button"
                      className={`ipa-audio-preview-btn ${
                        playingId === `preview-phoneme-us-${selectedPhoneme.id}` ? 'playing' : ''
                      }`}
                      disabled={!phonemeForm.audioUsUrl && !selectedPhoneme.symbol}
                      onClick={() =>
                        playSound(
                          `preview-phoneme-us-${selectedPhoneme.id}`,
                          phonemeForm.audioUsUrl,
                          selectedPhoneme.symbol,
                          'en-US'
                        )
                      }
                      title="Nghe thử audio US"
                    >
                      <Volume2 size={13} />
                      <span>Thử US</span>
                    </button>
                  </div>
                </div>

                <div className="ipa-form-group">
                  <label className="ipa-form-label">Link Audio phát âm riêng - Giọng Anh (UK)</label>
                  <div className="ipa-audio-input-wrap">
                    <input
                      type="text"
                      className="ipa-form-input"
                      value={phonemeForm.audioUkUrl}
                      onChange={(e) => setPhonemeForm({ ...phonemeForm, audioUkUrl: e.target.value })}
                      placeholder="/audio/ipa/uk/p01.mp3 hoặc https://..."
                    />
                    <button
                      type="button"
                      className={`ipa-audio-preview-btn ${
                        playingId === `preview-phoneme-uk-${selectedPhoneme.id}` ? 'playing' : ''
                      }`}
                      disabled={!phonemeForm.audioUkUrl && !selectedPhoneme.symbol}
                      onClick={() =>
                        playSound(
                          `preview-phoneme-uk-${selectedPhoneme.id}`,
                          phonemeForm.audioUkUrl,
                          selectedPhoneme.symbol,
                          'en-GB'
                        )
                      }
                      title="Nghe thử audio UK"
                    >
                      <Volume2 size={13} />
                      <span>Thử UK</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="ipa-modal-footer">
                <Button
                  variant="outline"
                  size="md"
                  type="button"
                  onClick={() => setIsEditPhonemeOpen(false)}
                  disabled={savingPhoneme}
                >
                  Hủy
                </Button>
                <Button variant="primary" size="md" type="submit" disabled={savingPhoneme}>
                  {savingPhoneme ? 'Đang lưu...' : 'Lưu thay đổi'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isWordModalOpen && (
        <div className="ipa-modal-overlay" onClick={() => setIsWordModalOpen(false)}>
          <div className="ipa-modal-dialog" onClick={(e) => e.stopPropagation()}>
            <form onSubmit={handleSaveWord}>
              <div className="ipa-modal-header">
                <h3 className="ipa-modal-title">
                  {editingWord ? 'Sửa từ ví dụ' : `Thêm từ ví dụ cho /${selectedPhoneme?.symbol}/`}
                </h3>
                <button
                  type="button"
                  className="ipa-drawer-close-btn"
                  onClick={() => setIsWordModalOpen(false)}
                >
                  <X size={16} />
                </button>
              </div>

              <div className="ipa-modal-body">
                <div className="ipa-form-group">
                  <label className="ipa-form-label">Từ tiếng Anh (Word)</label>
                  <input
                    type="text"
                    className="ipa-form-input"
                    value={wordForm.word}
                    onChange={(e) => setWordForm({ ...wordForm, word: e.target.value })}
                    placeholder="Ví dụ: sheep, meet, cat..."
                    required
                  />
                </div>

                <div className="ipa-form-group">
                  <label className="ipa-form-label">Phiên âm IPA</label>
                  <input
                    type="text"
                    className="ipa-form-input"
                    value={wordForm.ipa}
                    onChange={(e) => setWordForm({ ...wordForm, ipa: e.target.value })}
                    placeholder="Ví dụ: /ʃiːp/, /miːt/..."
                    required
                  />
                </div>

                <div className="ipa-form-group">
                  <label className="ipa-form-label">Nghĩa tiếng Việt</label>
                  <input
                    type="text"
                    className="ipa-form-input"
                    value={wordForm.meaningVi}
                    onChange={(e) => setWordForm({ ...wordForm, meaningVi: e.target.value })}
                    placeholder="Ví dụ: con cừu, gặp gỡ..."
                  />
                </div>

                <div className="ipa-form-group">
                  <label className="ipa-form-label">Link Audio giọng Mỹ (US)</label>
                  <div className="ipa-audio-input-wrap">
                    <input
                      type="text"
                      className="ipa-form-input"
                      value={wordForm.audioUsUrl}
                      onChange={(e) => setWordForm({ ...wordForm, audioUsUrl: e.target.value })}
                      placeholder="https://..._us_1.mp3"
                    />
                    <button
                      type="button"
                      className={`ipa-audio-preview-btn ${playingId === 'preview-word-us' ? 'playing' : ''}`}
                      disabled={!wordForm.audioUsUrl && !wordForm.word}
                      onClick={() => playSound('preview-word-us', wordForm.audioUsUrl, wordForm.word, 'en-US')}
                      title="Nghe thử audio US"
                    >
                      <Volume2 size={13} />
                      <span>Thử US</span>
                    </button>
                  </div>
                </div>

                <div className="ipa-form-group">
                  <label className="ipa-form-label">Link Audio giọng Anh (UK)</label>
                  <div className="ipa-audio-input-wrap">
                    <input
                      type="text"
                      className="ipa-form-input"
                      value={wordForm.audioUkUrl}
                      onChange={(e) => setWordForm({ ...wordForm, audioUkUrl: e.target.value })}
                      placeholder="https://..._gb_1.mp3"
                    />
                    <button
                      type="button"
                      className={`ipa-audio-preview-btn ${playingId === 'preview-word-uk' ? 'playing' : ''}`}
                      disabled={!wordForm.audioUkUrl && !wordForm.word}
                      onClick={() => playSound('preview-word-uk', wordForm.audioUkUrl, wordForm.word, 'en-GB')}
                      title="Nghe thử audio UK"
                    >
                      <Volume2 size={13} />
                      <span>Thử UK</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="ipa-modal-footer">
                <Button
                  variant="outline"
                  size="md"
                  type="button"
                  onClick={() => setIsWordModalOpen(false)}
                  disabled={savingWord}
                >
                  Hủy
                </Button>
                <Button variant="primary" size="md" type="submit" disabled={savingWord}>
                  {savingWord ? 'Đang lưu...' : 'Lưu từ'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isPairModalOpen && (
        <div className="ipa-modal-overlay" onClick={() => setIsPairModalOpen(false)}>
          <div className="ipa-modal-dialog" onClick={(e) => e.stopPropagation()}>
            <form onSubmit={handleSavePair}>
              <div className="ipa-modal-header">
                <h3 className="ipa-modal-title">
                  {editingPair ? 'Chỉnh sửa cặp âm đối lập' : 'Thêm cặp âm đối lập mới'}
                </h3>
                <button
                  type="button"
                  className="ipa-drawer-close-btn"
                  onClick={() => setIsPairModalOpen(false)}
                >
                  <X size={16} />
                </button>
              </div>

              <div className="ipa-modal-body">
                <div className="ipa-form-grid-2">
                  <div className="ipa-form-group">
                    <label className="ipa-form-label">Ký hiệu âm 1</label>
                    <input
                      type="text"
                      className="ipa-form-input"
                      value={pairForm.phoneme1Symbol}
                      onChange={(e) => setPairForm({ ...pairForm, phoneme1Symbol: e.target.value })}
                      placeholder="Ví dụ: iː"
                      required
                    />
                  </div>
                  <div className="ipa-form-group">
                    <label className="ipa-form-label">Ký hiệu âm 2</label>
                    <input
                      type="text"
                      className="ipa-form-input"
                      value={pairForm.phoneme2Symbol}
                      onChange={(e) => setPairForm({ ...pairForm, phoneme2Symbol: e.target.value })}
                      placeholder="Ví dụ: ɪ"
                      required
                    />
                  </div>
                </div>

                <div className="ipa-form-grid-2">
                  <div className="ipa-form-group">
                    <label className="ipa-form-label">Từ 1 (Word 1)</label>
                    <input
                      type="text"
                      className="ipa-form-input"
                      value={pairForm.word1}
                      onChange={(e) => setPairForm({ ...pairForm, word1: e.target.value })}
                      placeholder="Ví dụ: sheep"
                      required
                    />
                  </div>
                  <div className="ipa-form-group">
                    <label className="ipa-form-label">Từ 2 (Word 2)</label>
                    <input
                      type="text"
                      className="ipa-form-input"
                      value={pairForm.word2}
                      onChange={(e) => setPairForm({ ...pairForm, word2: e.target.value })}
                      placeholder="Ví dụ: ship"
                      required
                    />
                  </div>
                </div>

                <div className="ipa-form-grid-2">
                  <div className="ipa-form-group">
                    <label className="ipa-form-label">Phiên âm 1 (IPA 1)</label>
                    <input
                      type="text"
                      className="ipa-form-input"
                      value={pairForm.ipa1}
                      onChange={(e) => setPairForm({ ...pairForm, ipa1: e.target.value })}
                      placeholder="/ʃiːp/"
                      required
                    />
                  </div>
                  <div className="ipa-form-group">
                    <label className="ipa-form-label">Phiên âm 2 (IPA 2)</label>
                    <input
                      type="text"
                      className="ipa-form-input"
                      value={pairForm.ipa2}
                      onChange={(e) => setPairForm({ ...pairForm, ipa2: e.target.value })}
                      placeholder="/ʃɪp/"
                      required
                    />
                  </div>
                </div>

                <div className="ipa-form-grid-2">
                  <div className="ipa-form-group">
                    <label className="ipa-form-label">Audio Từ 1 - Giọng Mỹ (US)</label>
                    <div className="ipa-audio-input-wrap">
                      <input
                        type="text"
                        className="ipa-form-input"
                        value={pairForm.audio1UsUrl}
                        onChange={(e) => setPairForm({ ...pairForm, audio1UsUrl: e.target.value })}
                        placeholder="https://..._us_1.mp3"
                      />
                      <button
                        type="button"
                        className={`ipa-audio-preview-btn ${playingId === 'preview-pair-1-us' ? 'playing' : ''}`}
                        disabled={!pairForm.audio1UsUrl && !pairForm.word1}
                        onClick={() => playSound('preview-pair-1-us', pairForm.audio1UsUrl, pairForm.word1, 'en-US')}
                        title="Nghe thử từ 1 US"
                      >
                        <Volume2 size={12} />
                      </button>
                    </div>
                  </div>
                  <div className="ipa-form-group">
                    <label className="ipa-form-label">Audio Từ 1 - Giọng Anh (UK)</label>
                    <div className="ipa-audio-input-wrap">
                      <input
                        type="text"
                        className="ipa-form-input"
                        value={pairForm.audio1UkUrl}
                        onChange={(e) => setPairForm({ ...pairForm, audio1UkUrl: e.target.value })}
                        placeholder="https://..._gb_1.mp3"
                      />
                      <button
                        type="button"
                        className={`ipa-audio-preview-btn ${playingId === 'preview-pair-1-uk' ? 'playing' : ''}`}
                        disabled={!pairForm.audio1UkUrl && !pairForm.word1}
                        onClick={() => playSound('preview-pair-1-uk', pairForm.audio1UkUrl, pairForm.word1, 'en-GB')}
                        title="Nghe thử từ 1 UK"
                      >
                        <Volume2 size={12} />
                      </button>
                    </div>
                  </div>
                </div>

                <div className="ipa-form-grid-2">
                  <div className="ipa-form-group">
                    <label className="ipa-form-label">Audio Từ 2 - Giọng Mỹ (US)</label>
                    <div className="ipa-audio-input-wrap">
                      <input
                        type="text"
                        className="ipa-form-input"
                        value={pairForm.audio2UsUrl}
                        onChange={(e) => setPairForm({ ...pairForm, audio2UsUrl: e.target.value })}
                        placeholder="https://..._us_1.mp3"
                      />
                      <button
                        type="button"
                        className={`ipa-audio-preview-btn ${playingId === 'preview-pair-2-us' ? 'playing' : ''}`}
                        disabled={!pairForm.audio2UsUrl && !pairForm.word2}
                        onClick={() => playSound('preview-pair-2-us', pairForm.audio2UsUrl, pairForm.word2, 'en-US')}
                        title="Nghe thử từ 2 US"
                      >
                        <Volume2 size={12} />
                      </button>
                    </div>
                  </div>
                  <div className="ipa-form-group">
                    <label className="ipa-form-label">Audio Từ 2 - Giọng Anh (UK)</label>
                    <div className="ipa-audio-input-wrap">
                      <input
                        type="text"
                        className="ipa-form-input"
                        value={pairForm.audio2UkUrl}
                        onChange={(e) => setPairForm({ ...pairForm, audio2UkUrl: e.target.value })}
                        placeholder="https://..._gb_1.mp3"
                      />
                      <button
                        type="button"
                        className={`ipa-audio-preview-btn ${playingId === 'preview-pair-2-uk' ? 'playing' : ''}`}
                        disabled={!pairForm.audio2UkUrl && !pairForm.word2}
                        onClick={() => playSound('preview-pair-2-uk', pairForm.audio2UkUrl, pairForm.word2, 'en-GB')}
                        title="Nghe thử từ 2 UK"
                      >
                        <Volume2 size={12} />
                      </button>
                    </div>
                  </div>
                </div>

                <div className="ipa-form-group">
                  <label className="ipa-form-label">Ghi chú phân biệt & mẹo nhớ</label>
                  <textarea
                    className="ipa-form-textarea"
                    rows={3}
                    value={pairForm.noteVi}
                    onChange={(e) => setPairForm({ ...pairForm, noteVi: e.target.value })}
                    placeholder="Khác biệt khẩu hình giữa hai từ..."
                  />
                </div>
              </div>

              <div className="ipa-modal-footer">
                <Button
                  variant="outline"
                  size="md"
                  type="button"
                  onClick={() => setIsPairModalOpen(false)}
                  disabled={savingPair}
                >
                  Hủy
                </Button>
                <Button variant="primary" size="md" type="submit" disabled={savingPair}>
                  {savingPair ? 'Đang lưu...' : 'Lưu cặp âm'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isRuleModalOpen && (
        <div className="ipa-modal-overlay" onClick={() => setIsRuleModalOpen(false)}>
          <div className="ipa-modal-dialog" onClick={(e) => e.stopPropagation()}>
            <form onSubmit={handleSaveRule}>
              <div className="ipa-modal-header">
                <h3 className="ipa-modal-title">
                  {editingRule ? 'Chỉnh sửa quy tắc' : 'Thêm quy tắc ngữ âm mới'}
                </h3>
                <button
                  type="button"
                  className="ipa-drawer-close-btn"
                  onClick={() => setIsRuleModalOpen(false)}
                >
                  <X size={16} />
                </button>
              </div>

              <div className="ipa-modal-body">
                <div className="ipa-form-group">
                  <label className="ipa-form-label">Tên quy tắc</label>
                  <input
                    type="text"
                    className="ipa-form-input"
                    value={ruleForm.title}
                    onChange={(e) => setRuleForm({ ...ruleForm, title: e.target.value })}
                    placeholder="Ví dụ: Quy tắc phát âm đuôi -ed..."
                    required
                  />
                </div>

                <div className="ipa-form-group">
                  <label className="ipa-form-label">Phân loại danh mục</label>
                  <input
                    type="text"
                    className="ipa-form-input"
                    value={ruleForm.category}
                    onChange={(e) => setRuleForm({ ...ruleForm, category: e.target.value })}
                    placeholder="Ví dụ: Đuôi từ (Suffixes), Chữ cái câm, Nối âm..."
                  />
                </div>

                <div className="ipa-form-group">
                  <label className="ipa-form-label">Nội dung giải thích chi tiết</label>
                  <textarea
                    className="ipa-form-textarea"
                    rows={5}
                    value={ruleForm.contentVi}
                    onChange={(e) => setRuleForm({ ...ruleForm, contentVi: e.target.value })}
                    placeholder="Trình bày các trường hợp phát âm, quy tắc nhận biết..."
                    required
                  />
                </div>
              </div>

              <div className="ipa-modal-footer">
                <Button
                  variant="outline"
                  size="md"
                  type="button"
                  onClick={() => setIsRuleModalOpen(false)}
                  disabled={savingRule}
                >
                  Hủy
                </Button>
                <Button variant="primary" size="md" type="submit" disabled={savingRule}>
                  {savingRule ? 'Đang lưu...' : 'Lưu quy tắc'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDeleteModal
        isOpen={Boolean(deletingWord)}
        title="Xóa từ ví dụ"
        itemName={deletingWord ? deletingWord.word : ''}
        isDeleting={isDeleting}
        onConfirm={handleDeleteWord}
        onCancel={() => !isDeleting && setDeletingWord(null)}
      />

      <ConfirmDeleteModal
        isOpen={Boolean(deletingPair)}
        title="Xóa cặp âm đối lập"
        itemName={deletingPair ? `${deletingPair.word1} vs ${deletingPair.word2}` : ''}
        isDeleting={isDeleting}
        onConfirm={handleDeletePair}
        onCancel={() => !isDeleting && setDeletingPair(null)}
      />

      <ConfirmDeleteModal
        isOpen={Boolean(deletingRule)}
        title="Xóa quy tắc ngữ âm"
        itemName={deletingRule ? deletingRule.title : ''}
        isDeleting={isDeleting}
        onConfirm={handleDeleteRule}
        onCancel={() => !isDeleting && setDeletingRule(null)}
      />

      <WordAudioGeneratorModal
        isOpen={isWordAudioModalOpen}
        onClose={() => setIsWordAudioModalOpen(false)}
      />
    </div>
  )
}

export default memo(IpaManagementPage)
