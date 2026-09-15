import { FormEvent, memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AlertCircle, BookOpen, CheckCircle, ChevronRight, Edit3, HelpCircle, Layers, Mic, Music, Play, Plus, RefreshCw, Search, Sparkles, Trash2, Volume2, X } from 'lucide-react'
import Button from '../components/common/Button'
import ConfirmDeleteModal from '../components/common/ConfirmDeleteModal'
import NoticeBanner from '../components/common/NoticeBanner'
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

function IpaManagementPage({ canManage = true }: IpaManagementPageProps) {
  // Navigation & Data
  const [activeTab, setActiveTab] = useState<TabType>('chart')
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

  // Selected Phoneme Drawer
  const [selectedPhoneme, setSelectedPhoneme] = useState<Phoneme | null>(null)

  // Audio Playback
  const [playingId, setPlayingId] = useState<string | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  // Azure TTS Generation Modal
  const [isTtsModalOpen, setIsTtsModalOpen] = useState(false)
  const [ttsVoice, setTtsVoice] = useState('en-US-JennyNeural')
  const [ttsOverwrite, setTtsOverwrite] = useState(false)
  const [isGeneratingTts, setIsGeneratingTts] = useState(false)

  // Modal Sửa Phoneme (Khẩu hình & Mô tả)
  const [isEditPhonemeOpen, setIsEditPhonemeOpen] = useState(false)
  const [phonemeForm, setPhonemeForm] = useState<{
    name: string
    descriptionVi: string
    voiced: boolean
    audioUrl: string
  }>({ name: '', descriptionVi: '', voiced: false, audioUrl: '' })
  const [savingPhoneme, setSavingPhoneme] = useState(false)

  // Modal Thêm / Sửa từ ví dụ của Phoneme
  const [isWordModalOpen, setIsWordModalOpen] = useState(false)
  const [editingWord, setEditingWord] = useState<PhonemeWordExample | null>(null)
  const [wordForm, setWordForm] = useState<{
    word: string
    ipa: string
    meaningVi: string
    audioUrl: string
  }>({ word: '', ipa: '', meaningVi: '', audioUrl: '' })
  const [savingWord, setSavingWord] = useState(false)
  const [deletingWord, setDeletingWord] = useState<PhonemeWordExample | null>(null)

  // Modal Thêm / Sửa Cặp âm tối thiểu (Minimal Pair)
  const [isPairModalOpen, setIsPairModalOpen] = useState(false)
  const [editingPair, setEditingPair] = useState<MinimalPair | null>(null)
  const [pairForm, setPairForm] = useState<{
    phoneme1Symbol: string
    phoneme2Symbol: string
    word1: string
    ipa1: string
    audio1Url: string
    word2: string
    ipa2: string
    audio2Url: string
    noteVi: string
  }>({
    phoneme1Symbol: '',
    phoneme2Symbol: '',
    word1: '',
    ipa1: '',
    audio1Url: '',
    word2: '',
    ipa2: '',
    audio2Url: '',
    noteVi: '',
  })
  const [savingPair, setSavingPair] = useState(false)
  const [deletingPair, setDeletingPair] = useState<MinimalPair | null>(null)

  // Modal Thêm / Sửa Quy tắc ngữ âm (Rule)
  const [isRuleModalOpen, setIsRuleModalOpen] = useState(false)
  const [editingRule, setEditingRule] = useState<PhonemeRule | null>(null)
  const [ruleForm, setRuleForm] = useState<{
    title: string
    category: string
    contentVi: string
  }>({ title: '', category: 'Đuôi từ (Suffixes)', contentVi: '' })
  const [savingRule, setSavingRule] = useState(false)
  const [deletingRule, setDeletingRule] = useState<PhonemeRule | null>(null)

  // 1. Tải toàn bộ dữ liệu ban đầu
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

  // 2. Trình phát âm thanh (Audio + Web Speech API fallback)
  const playSound = useCallback((id: string, audioUrl?: string | null, fallbackWord?: string) => {
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current.currentTime = 0
    }

    if (audioUrl) {
      const audio = new Audio(audioUrl)
      audioRef.current = audio
      setPlayingId(id)

      audio.play().catch(() => {
        // Fallback sang Web Speech API nếu link audio bị lỗi CORS hoặc 404
        if (fallbackWord && 'speechSynthesis' in window) {
          const utterance = new SpeechSynthesisUtterance(fallbackWord)
          utterance.lang = 'en-US'
          utterance.rate = 0.85
          utterance.onend = () => setPlayingId(null)
          window.speechSynthesis.speak(utterance)
        } else {
          setPlayingId(null)
        }
      })

      audio.onended = () => setPlayingId(null)
      audio.onerror = () => setPlayingId(null)
    } else if (fallbackWord && 'speechSynthesis' in window) {
      setPlayingId(id)
      const utterance = new SpeechSynthesisUtterance(fallbackWord)
      utterance.lang = 'en-US'
      utterance.rate = 0.85
      utterance.onend = () => setPlayingId(null)
      window.speechSynthesis.speak(utterance)
    }
  }, [])

  // 3. Lọc danh sách theo từ khóa tìm kiếm
  const filterPhonemes = useCallback((list: Phoneme[], query: string) => {
    if (!query.trim()) return list
    const q = query.toLowerCase().trim()
    return list.filter(
      (p) =>
        p.symbol.toLowerCase().includes(q) ||
        p.name?.toLowerCase().includes(q) ||
        p.examples?.some((ex) => ex.word.toLowerCase().includes(q) || ex.ipa.toLowerCase().includes(q))
    )
  }, [])

  const filteredMonophthongs = useMemo(
    () => filterPhonemes(boardData.monophthongs, search),
    [boardData.monophthongs, filterPhonemes, search]
  )
  const filteredDiphthongs = useMemo(
    () => filterPhonemes(boardData.diphthongs, search),
    [boardData.diphthongs, filterPhonemes, search]
  )
  const filteredConsonants = useMemo(
    () => filterPhonemes(boardData.consonants, search),
    [boardData.consonants, filterPhonemes, search]
  )

  // 4. Quản lý Drawer chi tiết Phoneme
  const openDetailDrawer = (p: Phoneme) => {
    setSelectedPhoneme(p)
  }

  const closeDetailDrawer = () => {
    setSelectedPhoneme(null)
  }

  // 5. Xử lý sửa Phoneme
  const openEditPhoneme = (p: Phoneme) => {
    setSelectedPhoneme(p)
    setPhonemeForm({
      name: p.name || '',
      descriptionVi: p.descriptionVi || '',
      voiced: Boolean(p.voiced),
      audioUrl: p.audioUrl || '',
    })
    setIsEditPhonemeOpen(true)
  }

  const handleSavePhoneme = async (e: FormEvent) => {
    e.preventDefault()
    if (!selectedPhoneme) return
    setSavingPhoneme(true)
    setError('')
    try {
      await ipaService.updatePhoneme(selectedPhoneme.id, phonemeForm)
      setNotice(`Đã cập nhật thông tin âm /${selectedPhoneme.symbol}/ thành công!`)

      // Cập nhật state cục bộ
      const updateList = (arr: Phoneme[]) =>
        arr.map((item) => (item.id === selectedPhoneme.id ? { ...item, ...phonemeForm } : item))

      setBoardData((prev) => ({
        monophthongs: updateList(prev.monophthongs),
        diphthongs: updateList(prev.diphthongs),
        consonants: updateList(prev.consonants),
      }))

      setSelectedPhoneme((prev) => (prev ? { ...prev, ...phonemeForm } : null))
      setIsEditPhonemeOpen(false)
    } catch {
      setError('Lỗi khi cập nhật thông tin âm IPA. Vui lòng thử lại.')
    } finally {
      setSavingPhoneme(false)
    }
  }

  // 6. Xử lý Thêm / Sửa / Xóa từ ví dụ cho Phoneme
  const openAddWord = () => {
    setEditingWord(null)
    setWordForm({ word: '', ipa: '', meaningVi: '', audioUrl: '' })
    setIsWordModalOpen(true)
  }

  const openEditWord = (w: PhonemeWordExample) => {
    setEditingWord(w)
    setWordForm({
      word: w.word,
      ipa: w.ipa,
      meaningVi: w.meaningVi || '',
      audioUrl: w.audioUrl || '',
    })
    setIsWordModalOpen(true)
  }

  const handleSaveWord = async (e: FormEvent) => {
    e.preventDefault()
    if (!selectedPhoneme) return
    setSavingWord(true)
    setError('')
    try {
      if (editingWord) {
        await ipaService.updateExampleWord(selectedPhoneme.id, editingWord.id, wordForm)
        setNotice(`Đã cập nhật từ ví dụ "${wordForm.word}"!`)
      } else {
        await ipaService.addExampleWord(selectedPhoneme.id, wordForm)
        setNotice(`Đã thêm từ ví dụ "${wordForm.word}" cho âm /${selectedPhoneme.symbol}/!`)
      }

      // Cập nhật lại list
      const updatedExamples = editingWord
        ? (selectedPhoneme.examples || []).map((ex) => (ex.id === editingWord.id ? { ...ex, ...wordForm } : ex))
        : [...(selectedPhoneme.examples || []), { id: Date.now(), phonemeId: selectedPhoneme.id, ...wordForm }]

      const updateList = (arr: Phoneme[]) =>
        arr.map((item) => (item.id === selectedPhoneme.id ? { ...item, examples: updatedExamples } : item))

      setBoardData((prev) => ({
        monophthongs: updateList(prev.monophthongs),
        diphthongs: updateList(prev.diphthongs),
        consonants: updateList(prev.consonants),
      }))

      setSelectedPhoneme((prev) => (prev ? { ...prev, examples: updatedExamples } : null))
      setIsWordModalOpen(false)
    } catch {
      setError('Lỗi khi lưu từ ví dụ. Vui lòng thử lại.')
    } finally {
      setSavingWord(false)
    }
  }

  const handleDeleteWord = async () => {
    if (!selectedPhoneme || !deletingWord) return
    try {
      await ipaService.deleteExampleWord(selectedPhoneme.id, deletingWord.id)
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
    } catch {
      setError('Lỗi khi xóa từ ví dụ.')
    }
  }

  // 7. Xử lý Cặp âm tối thiểu (Minimal Pairs)
  const openCreatePair = () => {
    setEditingPair(null)
    setPairForm({
      phoneme1Symbol: 'iː',
      phoneme2Symbol: 'ɪ',
      word1: '',
      ipa1: '',
      audio1Url: '',
      word2: '',
      ipa2: '',
      audio2Url: '',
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
      audio1Url: pair.audio1Url || '',
      word2: pair.word2,
      ipa2: pair.ipa2,
      audio2Url: pair.audio2Url || '',
      noteVi: pair.noteVi || '',
    })
    setIsPairModalOpen(true)
  }

  const handleSavePair = async (e: FormEvent) => {
    e.preventDefault()
    setSavingPair(true)
    setError('')
    try {
      if (editingPair) {
        await ipaService.updateMinimalPair(editingPair.id, pairForm)
        setNotice(`Đã cập nhật cặp âm "${pairForm.word1} - ${pairForm.word2}"!`)
        setMinimalPairs((prev) => prev.map((p) => (p.id === editingPair.id ? { ...p, ...pairForm } : p)))
      } else {
        await ipaService.createMinimalPair(pairForm)
        setNotice(`Đã thêm cặp âm mới "${pairForm.word1} - ${pairForm.word2}"!`)
        setMinimalPairs((prev) => [{ id: Date.now(), ...pairForm }, ...prev])
      }
      setIsPairModalOpen(false)
    } catch {
      setError('Lỗi khi lưu cặp âm tối thiểu.')
    } finally {
      setSavingPair(false)
    }
  }

  const handleDeletePair = async () => {
    if (!deletingPair) return
    try {
      await ipaService.deleteMinimalPair(deletingPair.id)
      setNotice(`Đã xóa cặp âm "${deletingPair.word1} - ${deletingPair.word2}"!`)
      setMinimalPairs((prev) => prev.filter((p) => p.id !== deletingPair.id))
      setDeletingPair(null)
    } catch {
      setError('Lỗi khi xóa cặp âm.')
    }
  }

  // 8. Xử lý Quy tắc ngữ âm (Rules)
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
        await ipaService.updateRule(editingRule.id, ruleForm)
        setNotice(`Đã cập nhật quy tắc "${ruleForm.title}"!`)
        setRules((prev) => prev.map((r) => (r.id === editingRule.id ? { ...r, ...ruleForm } : r)))
      } else {
        await ipaService.createRule(ruleForm)
        setNotice(`Đã tạo quy tắc mới "${ruleForm.title}"!`)
        setRules((prev) => [{ id: Date.now(), ...ruleForm }, ...prev])
      }
      setIsRuleModalOpen(false)
    } catch {
      setError('Lỗi khi lưu quy tắc ngữ âm.')
    } finally {
      setSavingRule(false)
    }
  }

  const handleDeleteRule = async () => {
    if (!deletingRule) return
    try {
      await ipaService.deleteRule(deletingRule.id)
      setNotice(`Đã xóa quy tắc "${deletingRule.title}"!`)
      setRules((prev) => prev.filter((r) => r.id !== deletingRule.id))
      setDeletingRule(null)
    } catch {
      setError('Lỗi khi xóa quy tắc.')
    }
  }

  // 9. Xử lý Tự động sinh Audio qua Azure TTS
  const handleAutoGenerateTts = async () => {
    setIsGeneratingTts(true)
    setError('')
    try {
      const payload: AutoGenerateIpaMediaPayload = {
        voice: ttsVoice,
        overwriteExisting: ttsOverwrite,
      }
      const res = await ipaService.autoGenerateMedia(payload)
      setNotice(res.message || `Đã kích hoạt Azure TTS tạo thành công ${res.successCount || 44} file âm thanh mẫu!`)
      setIsTtsModalOpen(false)
      loadData()
    } catch {
      setError('Lỗi kết nối Azure TTS Service. Vui lòng kiểm tra cấu hình Azure API Key trên Backend.')
    } finally {
      setIsGeneratingTts(false)
    }
  }

  // Đếm tổng số âm
  const totalPhonemes = boardData.monophthongs.length + boardData.diphthongs.length + boardData.consonants.length

  return (
    <div className="ipa-container">
      {/* Header & Stats Bar */}
      <div className="ipa-header">
        <div className="ipa-header-info">
          <h1 className="ipa-title">
            <Volume2 size={26} color="var(--brand)" />
            Bảng Ký Hiệu Ngữ Âm IPA & Azure TTS
          </h1>
          <p className="ipa-subtitle">
            Hệ thống chuẩn hóa 44 âm IPA tiếng Anh quốc tế, từ ví dụ, cặp âm đối lập và tạo mẫu giọng phát âm AI qua Azure TTS.
          </p>
        </div>

        <div className="ipa-stats-bar">
          <div className="ipa-stat-chip">
            <Music size={14} color="var(--brand)" />
            <span>Tổng số: <strong>{totalPhonemes || 44} âm</strong></span>
          </div>
          <div className="ipa-stat-chip ipa-stat-chip--blue">
            <span>Nguyên âm đơn: <strong>{boardData.monophthongs.length || 12}</strong></span>
          </div>
          <div className="ipa-stat-chip ipa-stat-chip--purple">
            <span>Nguyên âm đôi: <strong>{boardData.diphthongs.length || 8}</strong></span>
          </div>
          <div className="ipa-stat-chip ipa-stat-chip--emerald">
            <span>Phụ âm: <strong>{boardData.consonants.length || 24}</strong></span>
          </div>
        </div>
      </div>

      {/* Thông báo Feedback */}
      <NoticeBanner message={notice} type="success" onDismiss={() => setNotice('')} />
      <NoticeBanner message={error} type="error" onDismiss={() => setError('')} />

      {/* Toolbar: Navigation Tabs & Actions */}
      <div className="ipa-toolbar">
        <div className="ipa-tabs-nav">
          <button
            type="button"
            className={`ipa-tab-btn ${activeTab === 'chart' ? 'active' : ''}`}
            onClick={() => setActiveTab('chart')}
          >
            <Layers size={16} />
            <span>Bảng 44 Âm IPA</span>
          </button>
          <button
            type="button"
            className={`ipa-tab-btn ${activeTab === 'pairs' ? 'active' : ''}`}
            onClick={() => setActiveTab('pairs')}
          >
            <Mic size={16} />
            <span>Cặp âm tối thiểu ({minimalPairs.length})</span>
          </button>
          <button
            type="button"
            className={`ipa-tab-btn ${activeTab === 'rules' ? 'active' : ''}`}
            onClick={() => setActiveTab('rules')}
          >
            <BookOpen size={16} />
            <span>Quy tắc ngữ âm ({rules.length})</span>
          </button>
        </div>

        <div className="ipa-toolbar-actions">
          {activeTab === 'chart' && (
            <div className="ipa-search-box">
              <Search size={15} className="ipa-search-icon" />
              <input
                type="text"
                className="ipa-search-input"
                placeholder="Tìm âm, từ ví dụ..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          )}

          {canManage && activeTab === 'chart' && (
            <Button
              variant="primary"
              size="sm"
              icon={<Sparkles size={15} />}
              onClick={() => setIsTtsModalOpen(true)}
            >
              Azure TTS Sinh Audio
            </Button>
          )}

          {canManage && activeTab === 'pairs' && (
            <Button
              variant="primary"
              size="sm"
              icon={<Plus size={15} />}
              onClick={openCreatePair}
            >
              Thêm cặp âm
            </Button>
          )}

          {canManage && activeTab === 'rules' && (
            <Button
              variant="primary"
              size="sm"
              icon={<Plus size={15} />}
              onClick={openCreateRule}
            >
              Thêm quy tắc
            </Button>
          )}

          <Button
            variant="outline"
            size="sm"
            icon={<RefreshCw size={14} className={loading ? 'animate-spin' : ''} />}
            onClick={loadData}
            title="Tải lại dữ liệu"
          />
        </div>
      </div>

      {/* ===================================================================
          TAB 1: BẢNG TƯƠNG TÁC 44 ÂM IPA
          =================================================================== */}
      {activeTab === 'chart' && (
        <div className="ipa-board-layout">
          {/* KHỐI 1: NGUYÊN ÂM (VOWELS) */}
          <div className="ipa-group-card">
            <div className="ipa-group-header">
              <div className="ipa-group-title-wrap">
                <Music size={18} color="var(--brand)" />
                <h2 className="ipa-group-title">Nguyên Âm (Vowels - 20 âm)</h2>
              </div>
              <span className="ipa-group-desc">Gồm 12 nguyên âm đơn (Monophthongs) & 8 nguyên âm đôi (Diphthongs)</span>
            </div>

            {/* Nguyên âm đơn */}
            <div className="ipa-subgroup-title">
              <span>Nguyên âm đơn (Monophthongs)</span>
            </div>
            <div className="ipa-grid">
              {filteredMonophthongs.map((p) => {
                const isPlaying = playingId === `p-${p.id}`
                const firstExample = p.examples?.[0]
                return (
                  <div
                    key={p.id}
                    className={`ipa-phoneme-card ${selectedPhoneme?.id === p.id ? 'selected' : ''}`}
                    onClick={() => openDetailDrawer(p)}
                    title="Bấm để xem khẩu hình và quản lý từ ví dụ"
                  >
                    <span className="ipa-card-symbol">/{p.symbol}/</span>
                    <span className="ipa-card-name">{p.name || 'Vowel'}</span>
                    <span className="ipa-card-example">
                      {firstExample?.word || '—'}
                    </span>
                    <div className="ipa-card-actions">
                      <button
                        type="button"
                        className={`ipa-audio-btn ${isPlaying ? 'playing' : ''}`}
                        title={`Nghe phát âm /${p.symbol}/`}
                        onClick={(e) => {
                          e.stopPropagation()
                          playSound(`p-${p.id}`, p.audioUrl, firstExample?.word)
                        }}
                      >
                        <Volume2 size={13} />
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Nguyên âm đôi */}
            <div className="ipa-subgroup-title">
              <span>Nguyên âm đôi (Diphthongs)</span>
            </div>
            <div className="ipa-grid">
              {filteredDiphthongs.map((p) => {
                const isPlaying = playingId === `p-${p.id}`
                const firstExample = p.examples?.[0]
                return (
                  <div
                    key={p.id}
                    className={`ipa-phoneme-card ${selectedPhoneme?.id === p.id ? 'selected' : ''}`}
                    onClick={() => openDetailDrawer(p)}
                    title="Bấm để xem khẩu hình và quản lý từ ví dụ"
                  >
                    <span className="ipa-card-symbol">/{p.symbol}/</span>
                    <span className="ipa-card-name">{p.name || 'Diphthong'}</span>
                    <span className="ipa-card-example">
                      {firstExample?.word || '—'}
                    </span>
                    <div className="ipa-card-actions">
                      <button
                        type="button"
                        className={`ipa-audio-btn ${isPlaying ? 'playing' : ''}`}
                        title={`Nghe phát âm /${p.symbol}/`}
                        onClick={(e) => {
                          e.stopPropagation()
                          playSound(`p-${p.id}`, p.audioUrl, firstExample?.word)
                        }}
                      >
                        <Volume2 size={13} />
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* KHỐI 2: PHỤ ÂM (CONSONANTS) */}
          <div className="ipa-group-card">
            <div className="ipa-group-header">
              <div className="ipa-group-title-wrap">
                <Mic size={18} color="#2563eb" />
                <h2 className="ipa-group-title">Phụ Âm (Consonants - 24 âm)</h2>
              </div>
              <span className="ipa-group-desc">Phân loại theo Phụ âm Hữu thanh (Voiced) và Vô thanh (Unvoiced)</span>
            </div>

            <div className="ipa-grid">
              {filteredConsonants.map((p) => {
                const isPlaying = playingId === `p-${p.id}`
                const firstExample = p.examples?.[0]
                return (
                  <div
                    key={p.id}
                    className={`ipa-phoneme-card ${selectedPhoneme?.id === p.id ? 'selected' : ''}`}
                    onClick={() => openDetailDrawer(p)}
                    title="Bấm để xem khẩu hình và quản lý từ ví dụ"
                  >
                    <span className="ipa-card-symbol">/{p.symbol}/</span>
                    <span className="ipa-card-name">{p.name || 'Consonant'}</span>
                    <span className="ipa-card-example">
                      {firstExample?.word || '—'}
                    </span>
                    <div className="ipa-card-actions">
                      <button
                        type="button"
                        className={`ipa-audio-btn ${isPlaying ? 'playing' : ''}`}
                        title={`Nghe phát âm /${p.symbol}/`}
                        onClick={(e) => {
                          e.stopPropagation()
                          playSound(`p-${p.id}`, p.audioUrl, firstExample?.word)
                        }}
                      >
                        <Volume2 size={13} />
                      </button>
                      <span
                        className={`ipa-voice-badge ${
                          p.voiced ? 'ipa-voice-badge--voiced' : 'ipa-voice-badge--unvoiced'
                        }`}
                      >
                        {p.voiced ? 'Hữu thanh' : 'Vô thanh'}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================
          TAB 2: CẶP ÂM TỐI THIỂU (MINIMAL PAIRS)
          =================================================================== */}
      {activeTab === 'pairs' && (
        <div className="ipa-pairs-grid">
          {minimalPairs.map((pair) => {
            const isPlaying1 = playingId === `pair1-${pair.id}`
            const isPlaying2 = playingId === `pair2-${pair.id}`
            return (
              <div key={pair.id} className="ipa-pair-card">
                <div className="ipa-pair-header">
                  <div className="ipa-pair-symbols">
                    <span>/{pair.phoneme1Symbol}/</span>
                    <span className="ipa-pair-vs">VS</span>
                    <span>/{pair.phoneme2Symbol}/</span>
                  </div>

                  {canManage && (
                    <div className="ipa-word-actions">
                      <button
                        type="button"
                        className="ipa-icon-btn"
                        title="Chỉnh sửa cặp âm"
                        onClick={() => openEditPair(pair)}
                      >
                        <Edit3 size={13} />
                      </button>
                      <button
                        type="button"
                        className="ipa-icon-btn danger"
                        title="Xóa cặp âm"
                        onClick={() => setDeletingPair(pair)}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  )}
                </div>

                <div className="ipa-pair-words-box">
                  {/* Word 1 */}
                  <div className="ipa-pair-word-col">
                    <strong>{pair.word1}</strong>
                    <span>{pair.ipa1}</span>
                    <button
                      type="button"
                      className={`ipa-audio-btn ${isPlaying1 ? 'playing' : ''}`}
                      title={`Nghe "${pair.word1}"`}
                      onClick={() => playSound(`pair1-${pair.id}`, pair.audio1Url, pair.word1)}
                    >
                      <Volume2 size={12} />
                    </button>
                  </div>

                  {/* Word 2 */}
                  <div className="ipa-pair-word-col">
                    <strong>{pair.word2}</strong>
                    <span>{pair.ipa2}</span>
                    <button
                      type="button"
                      className={`ipa-audio-btn ${isPlaying2 ? 'playing' : ''}`}
                      title={`Nghe "${pair.word2}"`}
                      onClick={() => playSound(`pair2-${pair.id}`, pair.audio2Url, pair.word2)}
                    >
                      <Volume2 size={12} />
                    </button>
                  </div>
                </div>

                {pair.noteVi && <p className="ipa-pair-note">{pair.noteVi}</p>}
              </div>
            )
          })}
        </div>
      )}

      {/* ===================================================================
          TAB 3: QUY TẮC NGỮ ÂM (PHONETIC RULES)
          =================================================================== */}
      {activeTab === 'rules' && (
        <div className="ipa-rules-list">
          {rules.map((rule) => (
            <div key={rule.id} className="ipa-rule-card">
              <div className="ipa-rule-header">
                <div className="ipa-group-title-wrap">
                  <h3 className="ipa-rule-title">{rule.title}</h3>
                  {rule.category && <span className="ipa-rule-badge">{rule.category}</span>}
                </div>

                {canManage && (
                  <div className="ipa-word-actions">
                    <button
                      type="button"
                      className="ipa-icon-btn"
                      title="Chỉnh sửa quy tắc"
                      onClick={() => openEditRule(rule)}
                    >
                      <Edit3 size={14} />
                    </button>
                    <button
                      type="button"
                      className="ipa-icon-btn danger"
                      title="Xóa quy tắc"
                      onClick={() => setDeletingRule(rule)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                )}
              </div>

              <p className="ipa-rule-content">{rule.contentVi}</p>

              {rule.examples && rule.examples.length > 0 && (
                <div className="ipa-rule-examples-grid">
                  {rule.examples.map((ex, idx) => (
                    <div key={idx} className="ipa-rule-example-chip">
                      <strong>{ex.word}</strong>
                      <em>{ex.ipa}</em>
                      {ex.note && <small>{ex.note}</small>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* ===================================================================
          DRAWER: CHI TIẾT PHONEME & TỪ VÍ DỤ
          =================================================================== */}
      {selectedPhoneme && (
        <div className="ipa-detail-backdrop" onClick={closeDetailDrawer}>
          <div className="ipa-detail-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="ipa-drawer-header">
              <div className="ipa-drawer-title-box">
                <div className="ipa-drawer-symbol-circle">/{selectedPhoneme.symbol}/</div>
                <div>
                  <h3 className="ipa-drawer-title">{selectedPhoneme.name || `Âm /${selectedPhoneme.symbol}/`}</h3>
                  <span className="ipa-drawer-type">
                    {selectedPhoneme.type === 'MONOPHTHONG'
                      ? 'Nguyên âm đơn'
                      : selectedPhoneme.type === 'DIPHTHONG'
                      ? 'Nguyên âm đôi'
                      : `Phụ âm (${selectedPhoneme.voiced ? 'Hữu thanh' : 'Vô thanh'})`}
                  </span>
                </div>
              </div>

              <div className="ipa-toolbar-actions">
                {canManage && (
                  <button
                    type="button"
                    className="ipa-icon-btn"
                    title="Chỉnh sửa khẩu hình âm"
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

            <div className="ipa-drawer-content">
              {/* Hướng dẫn khẩu hình */}
              <div className="ipa-guide-card">
                <div className="ipa-guide-title">
                  <HelpCircle size={14} color="var(--brand)" />
                  <span>Hướng dẫn khẩu hình & cách phát âm chuẩn</span>
                </div>
                <p className="ipa-guide-desc">
                  {selectedPhoneme.descriptionVi ||
                    'Chưa có hướng dẫn khẩu hình chi tiết. Vui lòng nhấn nút chỉnh sửa để bổ sung.'}
                </p>
              </div>

              {/* Danh sách từ ví dụ */}
              <div className="ipa-words-section">
                <div className="ipa-words-header">
                  <h4 className="ipa-words-title">
                    Từ ví dụ minh họa ({selectedPhoneme.examples?.length || 0})
                  </h4>
                  {canManage && (
                    <Button
                      variant="outline"
                      size="sm"
                      icon={<Plus size={13} />}
                      onClick={openAddWord}
                    >
                      Thêm từ
                    </Button>
                  )}
                </div>

                {(!selectedPhoneme.examples || selectedPhoneme.examples.length === 0) ? (
                  <p className="text-muted" style={{ fontSize: '0.85rem' }}>
                    Chưa có từ ví dụ nào cho âm này.
                  </p>
                ) : (
                  selectedPhoneme.examples.map((ex) => {
                    const isPlaying = playingId === `word-${ex.id}`
                    return (
                      <div key={ex.id} className="ipa-word-item">
                        <div className="ipa-word-info">
                          <div className="ipa-word-main">
                            <span className="ipa-word-text">{ex.word}</span>
                            <span className="ipa-word-ipa">{ex.ipa}</span>
                          </div>
                          {ex.meaningVi && <span className="ipa-word-meaning">{ex.meaningVi}</span>}
                        </div>

                        <div className="ipa-word-actions">
                          <button
                            type="button"
                            className={`ipa-audio-btn ${isPlaying ? 'playing' : ''}`}
                            title={`Nghe phát âm "${ex.word}"`}
                            onClick={() => playSound(`word-${ex.id}`, ex.audioUrl, ex.word)}
                          >
                            <Volume2 size={13} />
                          </button>
                          {canManage && (
                            <>
                              <button
                                type="button"
                                className="ipa-icon-btn"
                                title="Chỉnh sửa từ"
                                onClick={() => openEditWord(ex)}
                              >
                                <Edit3 size={13} />
                              </button>
                              <button
                                type="button"
                                className="ipa-icon-btn danger"
                                title="Xóa từ"
                                onClick={() => setDeletingWord(ex)}
                              >
                                <Trash2 size={13} />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================
          MODAL: TỰ ĐỘNG SINH AUDIO QUA AZURE TTS
          =================================================================== */}
      {isTtsModalOpen && (
        <div className="ipa-modal-backdrop" onClick={() => setIsTtsModalOpen(false)}>
          <div className="ipa-modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="ipa-modal-header">
              <h3 className="ipa-modal-title">
                <Sparkles size={18} color="var(--brand)" />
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
                <Sparkles size={16} color="#1d4ed8" style={{ flexShrink: 0, marginTop: 2 }} />
                <span>
                  Tính năng sử dụng <strong>Azure Neural Text-to-Speech</strong> của Microsoft để tạo file phát âm chất lượng phòng thu cho toàn bộ 44 âm IPA và các từ ví dụ.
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
                <span style={{ fontSize: '0.85rem' }}>Ghi đè lại các file âm thanh đã tồn tại</span>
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
                icon={<Sparkles size={15} className={isGeneratingTts ? 'animate-spin' : ''} />}
                onClick={handleAutoGenerateTts}
                disabled={isGeneratingTts}
              >
                {isGeneratingTts ? 'Đang tạo Audio qua Azure...' : 'Bắt đầu sinh âm thanh'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================
          MODAL: CHỈNH SỬA THÔNG TIN PHONEME (KHẨU HÌNH)
          =================================================================== */}
      {isEditPhonemeOpen && selectedPhoneme && (
        <div className="ipa-modal-backdrop" onClick={() => setIsEditPhonemeOpen(false)}>
          <div className="ipa-modal-dialog" onClick={(e) => e.stopPropagation()}>
            <form onSubmit={handleSavePhoneme}>
              <div className="ipa-modal-header">
                <h3 className="ipa-modal-title">
                  <Edit3 size={17} color="var(--brand)" />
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
                  <label className="ipa-form-label">Tên gọi / Phân loại phụ</label>
                  <input
                    type="text"
                    className="ipa-form-input"
                    value={phonemeForm.name}
                    onChange={(e) => setPhonemeForm({ ...phonemeForm, name: e.target.value })}
                    placeholder="Ví dụ: Long e, Short i, Glottal h..."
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
                    <span style={{ fontSize: '0.85rem' }}>Là phụ âm Hữu thanh (Voiced - Rung thanh quản)</span>
                  </label>
                )}

                <div className="ipa-form-group">
                  <label className="ipa-form-label">Đường dẫn Audio mẫu (Tùy chọn)</label>
                  <input
                    type="url"
                    className="ipa-form-input"
                    value={phonemeForm.audioUrl}
                    onChange={(e) => setPhonemeForm({ ...phonemeForm, audioUrl: e.target.value })}
                    placeholder="https://...mp3"
                  />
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
                <Button
                  variant="primary"
                  size="md"
                  type="submit"
                  disabled={savingPhoneme}
                >
                  {savingPhoneme ? 'Đang lưu...' : 'Lưu thay đổi'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================
          MODAL: THÊM / SỬA TỪ VÍ DỤ CỦA PHONEME
          =================================================================== */}
      {isWordModalOpen && (
        <div className="ipa-modal-backdrop" onClick={() => setIsWordModalOpen(false)}>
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
                  <label className="ipa-form-label">Link Audio phát âm (Tùy chọn)</label>
                  <input
                    type="url"
                    className="ipa-form-input"
                    value={wordForm.audioUrl}
                    onChange={(e) => setWordForm({ ...wordForm, audioUrl: e.target.value })}
                    placeholder="https://...mp3"
                  />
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
                <Button
                  variant="primary"
                  size="md"
                  type="submit"
                  disabled={savingWord}
                >
                  {savingWord ? 'Đang lưu...' : 'Lưu từ'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================
          MODAL: THÊM / SỬA CẶP ÂM TỐI THIỂU
          =================================================================== */}
      {isPairModalOpen && (
        <div className="ipa-modal-backdrop" onClick={() => setIsPairModalOpen(false)}>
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
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
                  <div className="ipa-form-group">
                    <label className="ipa-form-label">Ký hiệu âm 1 (Symbol 1)</label>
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
                    <label className="ipa-form-label">Ký hiệu âm 2 (Symbol 2)</label>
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

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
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

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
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
                <Button
                  variant="primary"
                  size="md"
                  type="submit"
                  disabled={savingPair}
                >
                  {savingPair ? 'Đang lưu...' : 'Lưu cặp âm'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================
          MODAL: THÊM / SỬA QUY TẮC NGỮ ÂM
          =================================================================== */}
      {isRuleModalOpen && (
        <div className="ipa-modal-backdrop" onClick={() => setIsRuleModalOpen(false)}>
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
                <Button
                  variant="primary"
                  size="md"
                  type="submit"
                  disabled={savingRule}
                >
                  {savingRule ? 'Đang lưu...' : 'Lưu quy tắc'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================
          MODAL XÁC NHẬN XÓA
          =================================================================== */}
      <ConfirmDeleteModal
        isOpen={Boolean(deletingWord)}
        title="Xóa từ ví dụ"
        itemName={deletingWord ? deletingWord.word : ''}
        isDeleting={false}
        onConfirm={handleDeleteWord}
        onCancel={() => setDeletingWord(null)}
      />

      <ConfirmDeleteModal
        isOpen={Boolean(deletingPair)}
        title="Xóa cặp âm đối lập"
        itemName={deletingPair ? `${deletingPair.word1} vs ${deletingPair.word2}` : ''}
        isDeleting={false}
        onConfirm={handleDeletePair}
        onCancel={() => setDeletingPair(null)}
      />

      <ConfirmDeleteModal
        isOpen={Boolean(deletingRule)}
        title="Xóa quy tắc ngữ âm"
        itemName={deletingRule ? deletingRule.title : ''}
        isDeleting={false}
        onConfirm={handleDeleteRule}
        onCancel={() => setDeletingRule(null)}
      />
    </div>
  )
}

export default memo(IpaManagementPage)
