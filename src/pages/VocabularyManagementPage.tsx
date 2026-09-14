import { FormEvent, useCallback, useEffect, useState } from 'react'
import { AlertCircle, BookMarked, CheckCircle, Edit3, Image as ImageIcon, Plus, RefreshCw, Search, Sparkles, Trash2, Volume2, X } from 'lucide-react'
import Pagination from '../components/common/Pagination'
import ConfirmDeleteModal from '../components/common/ConfirmDeleteModal'
import { vocabularyService } from '../services/vocabularyService'
import { topicService } from '../services/topicService'
import type { CefrLevel, Topic, Vocabulary, VocabularyPayload, VocabularyStatus } from '../types'

export interface VocabularyManagementPageProps {
  canManage?: boolean
}

const mockVocabularies: Vocabulary[] = [
  {
    id: 1,
    word: 'resilient',
    ipaTranscription: '/rɪˈzɪl.jənt/',
    cefrLevel: 'B2',
    definitionVi: 'Có khả năng phục hồi nhanh chóng sau khó khăn, kiên cường',
    nuanceNote: 'Thường dùng miêu tả tính cách con người hoặc nền kinh tế bền bỉ vượt khủng hoảng.',
    imageUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=300&auto=format&fit=crop&q=60',
    audioUsUrl: 'https://dictionary.cambridge.org/media/english/us_pron/r/res/resil/resilient.mp3',
    audioUkUrl: 'https://dictionary.cambridge.org/media/english/uk_pron/u/ukr/ukres/ukresil008.mp3',
    topicId: 1,
    topicName: 'Personality & Emotion',
    status: 'ACTIVE',
    createdAt: '2026-09-01T08:00:00Z',
  },
  {
    id: 2,
    word: 'sustainable',
    ipaTranscription: '/səˈsteɪ.nə.bəl/',
    cefrLevel: 'B1',
    definitionVi: 'Bền vững, có thể duy trì lâu dài mà không gây hại cho môi trường',
    nuanceNote: 'Rất phổ biến trong chủ đề Môi trường và Kinh doanh xanh.',
    imageUrl: 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=300&auto=format&fit=crop&q=60',
    audioUsUrl: 'https://dictionary.cambridge.org/media/english/us_pron/s/sus/susta/sustainable.mp3',
    audioUkUrl: 'https://dictionary.cambridge.org/media/english/uk_pron/u/uks/uksus/sustai006.mp3',
    topicId: 2,
    topicName: 'Environment & Nature',
    status: 'ACTIVE',
    createdAt: '2026-09-03T10:30:00Z',
  },
  {
    id: 3,
    word: 'meticulous',
    ipaTranscription: '/məˈtɪk.jə.ləs/',
    cefrLevel: 'C1',
    definitionVi: 'Tỉ mỉ, cẩn thận từng chi tiết nhỏ nhất',
    nuanceNote: 'Nhấn mạnh sự chính xác cao độ, đôi khi mang hàm ý quá cầu toàn.',
    imageUrl: null,
    audioUsUrl: null,
    topicId: 1,
    topicName: 'Personality & Emotion',
    status: 'DRAFT',
    createdAt: '2026-09-05T14:00:00Z',
  },
]

const mockTopics: Topic[] = [
  { id: 1, nameEn: 'Personality & Emotion', nameVi: 'Tính cách & Cảm xúc', isActive: true, vocabularyCount: 24 },
  { id: 2, nameEn: 'Environment & Nature', nameVi: 'Môi trường & Tự nhiên', isActive: true, vocabularyCount: 18 },
  { id: 3, nameEn: 'Technology & AI', nameVi: 'Công nghệ & AI', isActive: true, vocabularyCount: 32 },
  { id: 4, nameEn: 'Business & Economy', nameVi: 'Kinh doanh & Kinh tế', isActive: true, vocabularyCount: 15 },
]

export default function VocabularyManagementPage({ canManage = true }: VocabularyManagementPageProps) {
  const [vocabularies, setVocabularies] = useState<Vocabulary[]>([])
  const [topics, setTopics] = useState<Topic[]>([])
  const [loading, setLoading] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  // Bộ lọc
  const [searchInput, setSearchInput] = useState('')
  const [wordSearch, setWordSearch] = useState('')
  const [selectedTopicId, setSelectedTopicId] = useState<number | undefined>(undefined)
  const [selectedCefr, setSelectedCefr] = useState<CefrLevel | 'ALL'>('ALL')
  const [selectedStatus, setSelectedStatus] = useState<VocabularyStatus | 'ALL'>('ALL')

  // Phân trang
  const [page, setPage] = useState(0)
  const [size, setSize] = useState(10)
  const [totalPages, setTotalPages] = useState(1)
  const [totalElements, setTotalElements] = useState(0)

  // Modal AI Generate
  const [isAiModalOpen, setIsAiModalOpen] = useState(false)
  const [aiWord, setAiWord] = useState('')
  const [aiTopicId, setAiTopicId] = useState<number>(1)
  const [aiCefr, setAiCefr] = useState<CefrLevel>('B1')
  const [isGeneratingAi, setIsGeneratingAi] = useState(false)
  const [aiGeneratedResult, setAiGeneratedResult] = useState<Vocabulary | null>(null)

  // Modal Thêm / Sửa thủ công
  const [isFormModalOpen, setIsFormModalOpen] = useState(false)
  const [editingVocab, setEditingVocab] = useState<Vocabulary | null>(null)
  const [form, setForm] = useState<VocabularyPayload>({
    word: '',
    topicId: 1,
    cefrLevel: 'B1',
    ipaTranscription: '',
    definitionVi: '',
    nuanceNote: '',
    imageUrl: '',
    audioUsUrl: '',
    audioUkUrl: '',
    status: 'ACTIVE',
  })
  const [saving, setSaving] = useState(false)

  // Modal Xóa
  const [deletingVocab, setDeletingVocab] = useState<Vocabulary | null>(null)
  const [deleting, setDeleting] = useState(false)

  // Load danh sách chủ đề
  useEffect(() => {
    topicService.list({ size: 100 })
      .then(res => {
        if (res.content && res.content.length > 0) {
          setTopics(res.content)
          setAiTopicId(res.content[0].id)
        } else {
          setTopics(mockTopics)
        }
      })
      .catch(() => setTopics(mockTopics))
  }, [])

  // Load danh sách từ vựng
  const loadVocabularies = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await vocabularyService.list({
        page,
        size,
        topicId: selectedTopicId,
        cefrLevel: selectedCefr === 'ALL' ? undefined : selectedCefr,
        status: selectedStatus === 'ALL' ? undefined : selectedStatus,
        wordSearch: wordSearch.trim() || undefined,
      })
      setVocabularies(res.content || [])
      setTotalPages(res.totalPages || 1)
      setTotalElements(res.totalElements || 0)
    } catch {
      // Fallback local mock data
      let filtered = [...mockVocabularies]
      if (wordSearch.trim()) {
        const kw = wordSearch.toLowerCase()
        filtered = filtered.filter(v => v.word.toLowerCase().includes(kw) || v.definitionVi.toLowerCase().includes(kw))
      }
      if (selectedTopicId) {
        filtered = filtered.filter(v => v.topicId === selectedTopicId)
      }
      if (selectedCefr !== 'ALL') {
        filtered = filtered.filter(v => v.cefrLevel === selectedCefr)
      }
      if (selectedStatus !== 'ALL') {
        filtered = filtered.filter(v => v.status === selectedStatus)
      }
      setVocabularies(filtered)
      setTotalPages(1)
      setTotalElements(filtered.length)
    } finally {
      setLoading(false)
    }
  }, [page, size, selectedTopicId, selectedCefr, selectedStatus, wordSearch])

  useEffect(() => {
    loadVocabularies()
  }, [loadVocabularies])

  function handleSearchSubmit(e: FormEvent) {
    e.preventDefault()
    setPage(0)
    setWordSearch(searchInput)
  }

  function playAudio(url?: string | null) {
    if (!url) {
      setNotice('Từ vựng này chưa có bản ghi âm audio.')
      return
    }
    const audio = new Audio(url)
    audio.play().catch(() => setNotice('Không thể phát âm thanh từ nguồn này.'))
  }

  // Gọi AI Gemini sinh từ vựng
  async function handleGenerateAi(e: FormEvent) {
    e.preventDefault()
    if (!aiWord.trim()) return
    setIsGeneratingAi(true)
    setError('')
    setNotice('')
    setAiGeneratedResult(null)

    try {
      const result = await vocabularyService.generateAi(aiWord.trim(), aiTopicId, aiCefr)
      setAiGeneratedResult(result)
      setNotice(`AI đã sinh thành công từ vựng "${result.word}" với đầy đủ phiên âm, nghĩa và audio!`)
      loadVocabularies()
    } catch (err) {
      // Fallback mô phỏng AI tạo khi chưa bật Backend
      const targetTopic = topics.find(t => t.id === aiTopicId)
      const mockAiResult: Vocabulary = {
        id: Date.now(),
        word: aiWord.trim().toLowerCase(),
        ipaTranscription: `/${aiWord.trim().toLowerCase()}/`,
        cefrLevel: aiCefr,
        definitionVi: `Định nghĩa tự động bằng AI cho "${aiWord.trim()}" trong ngữ cảnh ${targetTopic?.nameVi || 'chủ đề'}.`,
        nuanceNote: 'Được sinh tự động bởi Gemini AI Text Service.',
        imageUrl: 'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?w=300&auto=format&fit=crop&q=60',
        audioUsUrl: 'https://dictionary.cambridge.org/media/english/us_pron/e/exa/examp/example.mp3',
        topicId: aiTopicId,
        topicName: targetTopic?.nameEn || 'General',
        status: 'DRAFT',
        createdAt: new Date().toISOString(),
      }
      mockVocabularies.unshift(mockAiResult)
      setVocabularies(prev => [mockAiResult, ...prev])
      setAiGeneratedResult(mockAiResult)
      setNotice(`(Mô phỏng AI) Đã sinh thành công dữ liệu từ vựng "${mockAiResult.word}"!`)
    } finally {
      setIsGeneratingAi(false)
    }
  }

  // Mở modal tạo thủ công
  function openCreateModal() {
    setEditingVocab(null)
    setForm({
      word: '',
      topicId: topics[0]?.id || 1,
      cefrLevel: 'B1',
      ipaTranscription: '',
      definitionVi: '',
      nuanceNote: '',
      imageUrl: '',
      audioUsUrl: '',
      audioUkUrl: '',
      status: 'ACTIVE',
    })
    setIsFormModalOpen(true)
  }

  // Mở modal sửa
  function openEditModal(v: Vocabulary) {
    setEditingVocab(v)
    setForm({
      word: v.word,
      topicId: v.topicId || topics[0]?.id || 1,
      cefrLevel: (v.cefrLevel as CefrLevel) || 'B1',
      ipaTranscription: v.ipaTranscription || '',
      definitionVi: v.definitionVi,
      nuanceNote: v.nuanceNote || '',
      imageUrl: v.imageUrl || '',
      audioUsUrl: v.audioUsUrl || '',
      audioUkUrl: v.audioUkUrl || '',
      status: (v.status as VocabularyStatus) || 'ACTIVE',
    })
    setIsFormModalOpen(true)
  }

  async function handleSaveForm(e: FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')
    try {
      if (editingVocab) {
        await vocabularyService.update(editingVocab.id, form)
        setNotice(`Đã cập nhật từ vựng "${form.word}"`)
      } else {
        await vocabularyService.create(form)
        setNotice(`Đã thêm mới từ vựng "${form.word}"`)
      }
      setIsFormModalOpen(false)
      loadVocabularies()
    } catch {
      if (editingVocab) {
        setVocabularies(prev => prev.map(v => v.id === editingVocab.id ? { ...v, ...form } : v))
        setNotice(`Đã cập nhật từ vựng "${form.word}" (Local)`)
      } else {
        const newV: Vocabulary = {
          id: Date.now(),
          ...form,
          topicName: topics.find(t => t.id === form.topicId)?.nameEn || 'General',
          createdAt: new Date().toISOString(),
        }
        mockVocabularies.unshift(newV)
        setVocabularies(prev => [newV, ...prev])
        setNotice(`Đã thêm từ vựng "${form.word}" (Local)`)
      }
      setIsFormModalOpen(false)
    } finally {
      setSaving(false)
    }
  }

  async function handleConfirmDelete() {
    if (!deletingVocab) return
    setDeleting(true)
    setError('')
    try {
      await vocabularyService.delete(deletingVocab.id)
      setNotice(`Đã xóa từ vựng "${deletingVocab.word}"`)
      setDeletingVocab(null)
      loadVocabularies()
    } catch {
      setVocabularies(prev => prev.filter(v => v.id !== deletingVocab.id))
      setNotice(`Đã xóa từ vựng "${deletingVocab.word}" (Local)`)
      setDeletingVocab(null)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="vocab-container">
      {notice && (
        <div className="feedback-message feedback-message--success">
          <CheckCircle size={16} />
          <span>{notice}</span>
        </div>
      )}

      {error && (
        <div className="feedback-message feedback-message--error">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {/* Toolbar */}
      <div className="vocab-toolbar">
        <form onSubmit={handleSearchSubmit} className="vocab-filter-group">
          <div className="vocab-search-box">
            <Search size={16} className="vocab-search-icon" />
            <input
              type="text"
              className="vocab-search-input"
              placeholder="Tìm theo từ hoặc nghĩa..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>

          <select
            className="vocab-select-filter"
            value={selectedTopicId ?? ''}
            onChange={(e) => {
              const val = e.target.value ? Number(e.target.value) : undefined
              setSelectedTopicId(val)
              setPage(0)
            }}
          >
            <option value="">Tất cả chủ đề</option>
            {topics.map(t => (
              <option key={t.id} value={t.id}>{t.nameEn} ({t.nameVi})</option>
            ))}
          </select>

          <select
            className="vocab-select-filter"
            value={selectedCefr}
            onChange={(e) => {
              setSelectedCefr(e.target.value as CefrLevel | 'ALL')
              setPage(0)
            }}
          >
            <option value="ALL">Cấp độ CEFR</option>
            <option value="A1">A1 - Sơ cấp</option>
            <option value="A2">A2 - Tiền trung cấp</option>
            <option value="B1">B1 - Trung cấp</option>
            <option value="B2">B2 - Trên trung cấp</option>
            <option value="C1">C1 - Cao cấp</option>
            <option value="C2">C2 - Thành thạo</option>
          </select>

          <select
            className="vocab-select-filter"
            value={selectedStatus}
            onChange={(e) => {
              setSelectedStatus(e.target.value as VocabularyStatus | 'ALL')
              setPage(0)
            }}
          >
            <option value="ALL">Tất cả trạng thái</option>
            <option value="ACTIVE">Hoạt động (Active)</option>
            <option value="DRAFT">Bản nháp (Draft)</option>
          </select>
        </form>

        <div className="vocab-actions-group">
          <button
            type="button"
            className="btn-secondary"
            onClick={loadVocabularies}
            disabled={loading}
            title="Làm mới"
          >
            <RefreshCw size={15} />
            <span>Làm mới</span>
          </button>

          {canManage && (
            <>
              {/* Nút đặc biệt: AI Magic Generator */}
              <button
                type="button"
                className="vocab-btn-ai"
                onClick={() => {
                  setAiGeneratedResult(null)
                  setIsAiModalOpen(true)
                }}
              >
                <Sparkles size={16} />
                <span>AI Sinh Từ Vựng</span>
              </button>

              <button
                type="button"
                className="vocab-btn-add"
                onClick={openCreateModal}
              >
                <Plus size={16} />
                <span>Thêm thủ công</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="vocab-table-wrapper">
        <table className="vocab-table">
          <thead>
            <tr>
              <th>Từ vựng & Phát âm</th>
              <th>Cấp độ</th>
              <th>Ảnh minh họa</th>
              <th>Nghĩa tiếng Việt</th>
              <th>Chủ đề (Topic)</th>
              <th>Trạng thái</th>
              {canManage && <th>Thao tác</th>}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={canManage ? 7 : 6} className="text-center">
                  Đang tải danh sách từ vựng...
                </td>
              </tr>
            ) : vocabularies.length === 0 ? (
              <tr>
                <td colSpan={canManage ? 7 : 6} className="text-center">
                  Không tìm thấy từ vựng nào phù hợp.
                </td>
              </tr>
            ) : (
              vocabularies.map((v) => (
                <tr key={v.id}>
                  <td>
                    <div className="vocab-word-cell">
                      <div className="vocab-audio-group">
                        <button
                          type="button"
                          className="vocab-audio-btn vocab-audio-btn--us"
                          onClick={() => playAudio(v.audioUsUrl)}
                          title="Phát âm US (Anh-Mỹ)"
                        >
                          <Volume2 size={13} />
                          <span>US</span>
                        </button>
                        {v.audioUkUrl && (
                          <button
                            type="button"
                            className="vocab-audio-btn vocab-audio-btn--uk"
                            onClick={() => playAudio(v.audioUkUrl)}
                            title="Phát âm UK (Anh-Anh)"
                          >
                            <Volume2 size={13} />
                            <span>UK</span>
                          </button>
                        )}
                      </div>
                      <div className="vocab-word-main">
                        <span className="vocab-word-text">{v.word}</span>
                        <span className="vocab-word-ipa">{v.ipaTranscription || '—'}</span>
                      </div>
                    </div>
                  </td>

                  <td>
                    <span className={`badge-cefr badge-cefr-${String(v.cefrLevel || 'b1').toLowerCase()}`}>
                      {v.cefrLevel || 'B1'}
                    </span>
                  </td>

                  <td>
                    <div className="vocab-thumb-box">
                      {v.imageUrl ? (
                        <img src={v.imageUrl} alt={v.word} className="vocab-thumb-img" />
                      ) : (
                        <ImageIcon size={18} />
                      )}
                    </div>
                  </td>

                  <td>
                    <div className="user-names-box">
                      <strong>{v.definitionVi}</strong>
                      {v.nuanceNote && (
                        <span className="user-email-text">{v.nuanceNote}</span>
                      )}
                    </div>
                  </td>

                  <td>
                    <span className="profile-role-badge">
                      <BookMarked size={11} /> {v.topicName || topics.find(t => t.id === v.topicId)?.nameEn || 'General'}
                    </span>
                  </td>

                  <td>
                    {v.status === 'ACTIVE' ? (
                      <span className="badge-vocab-active">Xuất bản</span>
                    ) : (
                      <span className="badge-vocab-draft">Bản nháp</span>
                    )}
                  </td>

                  {canManage && (
                    <td>
                      <div className="users-row-actions">
                        <button
                          type="button"
                          className="users-action-icon-btn"
                          title="Chỉnh sửa từ vựng"
                          onClick={() => openEditModal(v)}
                        >
                          <Edit3 size={15} />
                        </button>
                        <button
                          type="button"
                          className="users-action-icon-btn danger"
                          title="Xóa từ vựng"
                          onClick={() => setDeletingVocab(v)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <Pagination
        page={page}
        size={size}
        totalPages={totalPages}
        totalElements={totalElements}
        itemName="từ vựng"
        loading={loading}
        onPageChange={(p) => setPage(p)}
        onSizeChange={(s) => {
          setSize(s)
          setPage(0)
        }}
      />

      {/* Modal AI Magic Generator */}
      {isAiModalOpen && (
        <div className="tm-overlay" role="dialog" aria-modal="true">
          <div className="tm-modal tm-modal-lg">
            <div className="tm-modal-header">
              <div className="tm-modal-title-row">
                <span className="ai-modal-badge">
                  <Sparkles size={14} /> Gemini 1.5 Flash + Azure TTS
                </span>
                <h2 className="tm-modal-title">Sinh dữ liệu từ vựng bằng AI</h2>
              </div>
              <button
                type="button"
                className="tm-icon-btn"
                onClick={() => setIsAiModalOpen(false)}
                disabled={isGeneratingAi}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleGenerateAi}>
              <div className="tm-modal-body">
                <p className="tm-modal-desc">
                  Chỉ cần nhập từ tiếng Anh, chọn chủ đề và cấp độ CEFR mong muốn. Hệ thống AI Backend sẽ tự động:
                  dịch nghĩa, sinh phiên âm IPA, tạo câu ví dụ, tạo âm thanh chuẩn bản ngữ (Azure TTS) và tạo hình ảnh minh họa bằng AI.
                </p>

                <div className="modal-form-grid">
                  <div className="modal-form-group">
                    <label className="modal-form-label">Từ tiếng Anh cần tạo *</label>
                    <input
                      type="text"
                      className="modal-form-input"
                      placeholder="Ví dụ: resilient, innovative, dilemma..."
                      value={aiWord}
                      onChange={(e) => setAiWord(e.target.value)}
                      required
                      disabled={isGeneratingAi}
                    />
                  </div>

                  <div className="modal-form-group">
                    <label className="modal-form-label">Chủ đề (Topic) *</label>
                    <select
                      className="modal-form-select"
                      value={aiTopicId}
                      onChange={(e) => setAiTopicId(Number(e.target.value))}
                      disabled={isGeneratingAi}
                    >
                      {topics.map(t => (
                        <option key={t.id} value={t.id}>{t.nameEn} ({t.nameVi})</option>
                      ))}
                    </select>
                  </div>

                  <div className="modal-form-group full-width">
                    <label className="modal-form-label">Cấp độ mục tiêu (CEFR Level) *</label>
                    <select
                      className="modal-form-select"
                      value={aiCefr}
                      onChange={(e) => setAiCefr(e.target.value as CefrLevel)}
                      disabled={isGeneratingAi}
                    >
                      <option value="A1">A1 - Căn bản, người mới</option>
                      <option value="A2">A2 - Tiền trung cấp</option>
                      <option value="B1">B1 - Trung cấp</option>
                      <option value="B2">B2 - Trên trung cấp</option>
                      <option value="C1">C1 - Cao cấp</option>
                      <option value="C2">C2 - Thành thạo như người bản xứ</option>
                    </select>
                  </div>
                </div>

                {/* Trạng thái sinh AI */}
                {isGeneratingAi && (
                  <div className="ai-loading-indicator">
                    <Sparkles size={32} className="ai-spin-icon" />
                    <strong>AI đang phân tích và sinh từ vựng đa phương tiện...</strong>
                    <span className="profile-form-hint">Đang chạy song song: Phân tích ngữ nghĩa + Sinh phát âm + Vẽ ảnh minh họa</span>
                  </div>
                )}

                {/* Kết quả sau khi AI tạo xong */}
                {aiGeneratedResult && !isGeneratingAi && (
                  <div className="ai-generation-box">
                    <div className="ai-result-preview">
                      <div className="ai-result-header">
                        <span className="ai-result-word">{aiGeneratedResult.word}</span>
                        <span className="vocab-word-ipa">{aiGeneratedResult.ipaTranscription}</span>
                        <span className={`badge-cefr badge-cefr-${String(aiGeneratedResult.cefrLevel).toLowerCase()}`}>
                          {aiGeneratedResult.cefrLevel}
                        </span>
                      </div>

                      <div className="ai-result-grid">
                        <div className="ai-result-image-box">
                          {aiGeneratedResult.imageUrl ? (
                            <img src={aiGeneratedResult.imageUrl} alt={aiGeneratedResult.word} className="ai-result-image" />
                          ) : (
                            <ImageIcon size={32} />
                          )}
                        </div>

                        <div className="ai-result-content">
                          <strong>Nghĩa tiếng Việt: {aiGeneratedResult.definitionVi}</strong>
                          <p>{aiGeneratedResult.nuanceNote}</p>
                          {aiGeneratedResult.audioUsUrl && (
                            <button
                              type="button"
                              className="btn-secondary"
                              onClick={() => playAudio(aiGeneratedResult.audioUsUrl)}
                            >
                              <Volume2 size={14} />
                              <span>Nghe thử phát âm AI vừa tạo</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setIsAiModalOpen(false)}
                  disabled={isGeneratingAi}
                >
                  Đóng
                </button>

                <button
                  type="submit"
                  className="vocab-btn-ai"
                  disabled={isGeneratingAi || !aiWord.trim()}
                >
                  <Sparkles size={15} />
                  <span>{isGeneratingAi ? 'Đang tạo...' : 'Bắt đầu sinh với AI'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Thêm / Sửa thủ công */}
      {isFormModalOpen && (
        <div className="tm-overlay" role="dialog" aria-modal="true">
          <div className="tm-modal tm-modal-lg">
            <div className="tm-modal-header">
              <h2 className="tm-modal-title">{editingVocab ? `Sửa từ vựng: ${editingVocab.word}` : 'Thêm từ vựng mới'}</h2>
              <button
                type="button"
                className="tm-icon-btn"
                onClick={() => setIsFormModalOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveForm}>
              <div className="tm-modal-body">
                <div className="modal-form-grid">
                  <div className="modal-form-group">
                    <label className="modal-form-label">Từ vựng tiếng Anh *</label>
                    <input
                      type="text"
                      className="modal-form-input"
                      placeholder="resilient"
                      value={form.word}
                      onChange={(e) => setForm(prev => ({ ...prev, word: e.target.value }))}
                      required
                    />
                  </div>

                  <div className="modal-form-group">
                    <label className="modal-form-label">Phiên âm IPA</label>
                    <input
                      type="text"
                      className="modal-form-input"
                      placeholder="/rɪˈzɪl.jənt/"
                      value={form.ipaTranscription || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, ipaTranscription: e.target.value }))}
                    />
                  </div>

                  <div className="modal-form-group">
                    <label className="modal-form-label">Chủ đề (Topic) *</label>
                    <select
                      className="modal-form-select"
                      value={form.topicId}
                      onChange={(e) => setForm(prev => ({ ...prev, topicId: Number(e.target.value) }))}
                    >
                      {topics.map(t => (
                        <option key={t.id} value={t.id}>{t.nameEn} ({t.nameVi})</option>
                      ))}
                    </select>
                  </div>

                  <div className="modal-form-group">
                    <label className="modal-form-label">Cấp độ CEFR *</label>
                    <select
                      className="modal-form-select"
                      value={form.cefrLevel}
                      onChange={(e) => setForm(prev => ({ ...prev, cefrLevel: e.target.value as CefrLevel }))}
                    >
                      <option value="A1">A1</option>
                      <option value="A2">A2</option>
                      <option value="B1">B1</option>
                      <option value="B2">B2</option>
                      <option value="C1">C1</option>
                      <option value="C2">C2</option>
                    </select>
                  </div>

                  <div className="modal-form-group full-width">
                    <label className="modal-form-label">Nghĩa tiếng Việt *</label>
                    <input
                      type="text"
                      className="modal-form-input"
                      placeholder="Kiên cường, phục hồi nhanh..."
                      value={form.definitionVi}
                      onChange={(e) => setForm(prev => ({ ...prev, definitionVi: e.target.value }))}
                      required
                    />
                  </div>

                  <div className="modal-form-group full-width">
                    <label className="modal-form-label">Ghi chú ngữ cảnh & sắc thái</label>
                    <input
                      type="text"
                      className="modal-form-input"
                      placeholder="Dùng trong văn phong trang trọng, mô tả tính cách..."
                      value={form.nuanceNote || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, nuanceNote: e.target.value }))}
                    />
                  </div>

                  <div className="modal-form-group">
                    <label className="modal-form-label">Link Ảnh minh họa (URL)</label>
                    <input
                      type="url"
                      className="modal-form-input"
                      placeholder="https://example.com/image.jpg"
                      value={form.imageUrl || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, imageUrl: e.target.value }))}
                    />
                    {form.imageUrl && (
                      <div className="vocab-form-preview-card">
                        <div className="vocab-preview-img-box">
                          <img src={form.imageUrl} alt="Xem trước" className="vocab-preview-img" onError={(e) => { (e.target as HTMLElement).style.display = 'none' }} />
                        </div>
                        <span className="profile-form-hint">Xem trước ảnh minh họa</span>
                      </div>
                    )}
                  </div>

                  <div className="modal-form-group">
                    <label className="modal-form-label">Link Âm thanh Anh - Mỹ (Audio US URL)</label>
                    <input
                      type="url"
                      className="modal-form-input"
                      placeholder="https://example.com/audio_us.mp3"
                      value={form.audioUsUrl || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, audioUsUrl: e.target.value }))}
                    />
                    {form.audioUsUrl && (
                      <div className="vocab-form-preview-card">
                        <button
                          type="button"
                          className="vocab-preview-audio-test"
                          onClick={() => playAudio(form.audioUsUrl)}
                        >
                          <Volume2 size={14} />
                          <span>Nghe thử Audio US (Mỹ)</span>
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="modal-form-group">
                    <label className="modal-form-label">Link Âm thanh Anh - Anh (Audio UK URL)</label>
                    <input
                      type="url"
                      className="modal-form-input"
                      placeholder="https://example.com/audio_uk.mp3"
                      value={form.audioUkUrl || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, audioUkUrl: e.target.value }))}
                    />
                    {form.audioUkUrl && (
                      <div className="vocab-form-preview-card">
                        <button
                          type="button"
                          className="vocab-preview-audio-test"
                          onClick={() => playAudio(form.audioUkUrl)}
                        >
                          <Volume2 size={14} />
                          <span>Nghe thử Audio UK (Anh)</span>
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="modal-form-group full-width">
                    <label className="modal-form-label">Trạng thái từ vựng</label>
                    <select
                      className="modal-form-select"
                      value={form.status}
                      onChange={(e) => setForm(prev => ({ ...prev, status: e.target.value as VocabularyStatus }))}
                    >
                      <option value="ACTIVE">Hoạt động (Active)</option>
                      <option value="DRAFT">Bản nháp (Draft)</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setIsFormModalOpen(false)}
                  disabled={saving}
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="vocab-btn-add"
                  disabled={saving}
                >
                  {saving ? 'Đang lưu...' : 'Lưu từ vựng'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Xác nhận xóa */}
      <ConfirmDeleteModal
        isOpen={Boolean(deletingVocab)}
        title="Xóa từ vựng"
        itemName={deletingVocab ? `${deletingVocab.word} (${deletingVocab.definitionVi})` : ''}
        isDeleting={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingVocab(null)}
      />
    </div>
  )
}
