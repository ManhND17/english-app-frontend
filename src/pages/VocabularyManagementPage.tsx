import { FormEvent, memo, useCallback, useEffect, useState } from 'react'
import { AlertCircle, BookMarked, CheckCircle2, Edit3, ExternalLink, Eye, FileEdit, Image as ImageIcon, Maximize2, Pencil, Plus, RefreshCw, Search, Sparkles, Trash2, Volume2, X } from 'lucide-react'
import Button from '../components/common/Button'
import Pagination from '../components/common/Pagination'
import ConfirmDeleteModal from '../components/common/ConfirmDeleteModal'
import ImageLightboxModal from '../components/common/ImageLightboxModal'
import KpiCard from '../components/common/KpiCard'
import MessageComponent from '../components/MessageComponent'
import { vocabularyService } from '../services/vocabularyService'
import { topicService } from '../services/topicService'
import type { CefrLevel, Topic, Vocabulary, VocabularyPayload, VocabularyStatus } from '../types'
import { optimizedImageUrl } from '../utils/image'
import ScrollArea from '../components/common/ScrollArea'
import VocabularyDetailView, { missingForGamesText } from '../components/vocabulary/VocabularyDetailView'
import { useDebouncedSearch } from '../hooks/useDebouncedSearch'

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

interface VocabThumbnailProps {
  imageUrl?: string | null
  word: string
  onClick: () => void
}

function VocabThumbnail({ imageUrl, word, onClick }: VocabThumbnailProps) {
  const [hasError, setHasError] = useState(false)

  if (!imageUrl || hasError) {
    return (
      <div className="vocab-thumb-box" title={hasError ? 'Không thể tải ảnh minh họa' : 'Chưa có ảnh'}>
        <ImageIcon size={18} />
      </div>
    )
  }

  return (
    <div
      className="vocab-thumb-box vocab-thumb-box--clickable"
      onClick={onClick}
      title="Bấm để phóng to xem ảnh"
    >
      <img
        src={optimizedImageUrl(imageUrl, 'thumb')}
        alt={word}
        className="vocab-thumb-img"
        loading="lazy"
        decoding="async"
        onError={() => setHasError(true)}
      />
    </div>
  )
}

function VocabularyManagementPage({ canManage = true }: VocabularyManagementPageProps) {
  const [vocabularies, setVocabularies] = useState<Vocabulary[]>([])
  const [topics, setTopics] = useState<Topic[]>([])
  const [loading, setLoading] = useState(true)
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
  const [aiError, setAiError] = useState('')

  // Xem chi tiết một từ (chỉ đọc)
  const [viewingVocab, setViewingVocab] = useState<Vocabulary | null>(null)
  const [viewLoading, setViewLoading] = useState(false)

  // Lightbox xem ảnh lớn
  const [lightboxImageUrl, setLightboxImageUrl] = useState<string | null>(null)
  const [imageLoadError, setImageLoadError] = useState(false)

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
    status: 'PUBLISHED',
    exampleSentencesJson: '[]',
    collocationJson: '[]',
    dialogueJson: '[]',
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

  useDebouncedSearch(searchInput, value => { setPage(0); setWordSearch(value) })

  function playAudio(url?: string | null) {
    if (!url) {
      setNotice('Từ vựng này chưa có bản ghi âm audio.')
      return
    }
    const audio = new Audio(url)
    audio.play().catch(() => setNotice('Không thể phát âm thanh từ nguồn này.'))
  }

  /** Opens the read-only detail at once with the list row, then refreshes it with the full record. */
  async function openDetail(v: Vocabulary) {
    setViewingVocab(v)
    setViewLoading(true)
    try {
      const full = await vocabularyService.getById(v.id)
      setViewingVocab(current => (current?.id === v.id ? { ...v, ...full } : current))
    } catch { /* keep showing the list row */ } finally {
      setViewLoading(false)
    }
  }

  function openAiModal() {
    setAiGeneratedResult(null)
    setAiError('')
    setAiWord('')
    setIsAiModalOpen(true)
  }

  function closeAiModal() {
    setIsAiModalOpen(false)
    setAiGeneratedResult(null)
    setAiError('')
  }

  // Gọi AI sinh từ vựng; backend lưu luôn thành bản nháp
  async function handleGenerateAi(e: FormEvent) {
    e.preventDefault()
    if (!aiWord.trim()) return
    setIsGeneratingAi(true)
    setError('')
    setNotice('')
    setAiGeneratedResult(null)
    setAiError('')

    try {
      const result = await vocabularyService.generateAi(aiWord.trim(), aiTopicId, aiCefr)
      setAiGeneratedResult(result)
      setNotice(`Đã sinh và lưu từ "${result.word}" ở trạng thái Bản nháp.`)
      void loadVocabularies()
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Không sinh được từ vựng. Vui lòng thử lại.')
    } finally {
      setIsGeneratingAi(false)
    }
  }

  // Mở modal tạo thủ công
  function openCreateModal() {
    setEditingVocab(null)
    setImageLoadError(false)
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
      status: 'PUBLISHED',
      exampleSentencesJson: '[]',
      collocationJson: '[]',
      dialogueJson: '[]',
    })
    setIsFormModalOpen(true)
  }

  // Mở modal sửa
  function openEditModal(v: Vocabulary) {
    setEditingVocab(v)
    setImageLoadError(false)
    const matchedTopicId = v.topic?.id ? Number(v.topic.id) : (v.topicId || topics[0]?.id || 1)
    const exJson = v.exampleSentencesJson
      || (v.exampleSentences && v.exampleSentences.length > 0 ? JSON.stringify(v.exampleSentences) : '[]')
    const colJson = v.collocationJson
      || (v.collocations && v.collocations.length > 0 ? JSON.stringify(v.collocations) : '[]')
    const diaJson = v.dialogueJson
      || (v.dialogue && v.dialogue.length > 0 ? JSON.stringify(v.dialogue) : '[]')

    setForm({
      word: v.word,
      topicId: matchedTopicId,
      cefrLevel: (v.cefrLevel as CefrLevel) || 'B1',
      ipaTranscription: v.ipaTranscription || '',
      definitionVi: v.definitionVi,
      nuanceNote: v.nuanceNote || '',
      imageUrl: v.imageUrl || '',
      audioUsUrl: v.audioUsUrl || '',
      audioUkUrl: v.audioUkUrl || '',
      status: (v.status as VocabularyStatus) || 'PUBLISHED',
      exampleSentencesJson: exJson,
      collocationJson: colJson,
      dialogueJson: diaJson,
    })
    setIsFormModalOpen(true)
  }

  async function handleSaveForm(e: FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')
    try {
      const payload: VocabularyPayload = {
        ...form,
        exampleSentencesJson: form.exampleSentencesJson || '[]',
        collocationJson: form.collocationJson || '[]',
        dialogueJson: form.dialogueJson || '[]',
      }
      const saved = editingVocab
        ? await vocabularyService.update(editingVocab.id, payload)
        : await vocabularyService.create(payload)
      const unplayable = saved.playable === false && saved.status === 'PUBLISHED'
        ? ` — lưu ý: từ chưa chơi được trong mini-game (thiếu ${missingForGamesText(saved)})`
        : ''
      setNotice(`${editingVocab ? 'Đã cập nhật' : 'Đã thêm mới'} từ vựng "${form.word}"${unplayable}`)
      setIsFormModalOpen(false)
      loadVocabularies()
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Lỗi kết nối máy chủ'
      setError(`Lưu từ vựng thất bại: ${errMsg}`)
      if (editingVocab) {
        setVocabularies(prev => prev.map(v => v.id === editingVocab.id ? { ...v, ...form } : v))
      } else {
        const newV: Vocabulary = {
          id: Date.now(),
          ...form,
          topicName: topics.find(t => t.id === form.topicId)?.nameEn || 'General',
          createdAt: new Date().toISOString(),
        }
        mockVocabularies.unshift(newV)
        setVocabularies(prev => [newV, ...prev])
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
    } catch (err) {
      // e.g. 409 VOCABULARY_IN_USE: students already learned the word, so it is kept; show why.
      setError(err instanceof Error ? err.message : 'Không thể xóa từ vựng.')
      setDeletingVocab(null)
    } finally {
      setDeleting(false)
    }
  }

  const publishedCount = vocabularies.filter(v => v.status === 'PUBLISHED' || v.status === 'ACTIVE').length
  const unplayableCount = vocabularies.filter(v => v.playable === false).length
  const filtersActive = wordSearch.trim() !== '' || selectedTopicId !== undefined || selectedCefr !== 'ALL' || selectedStatus !== 'ALL'

  return (
    <div className="sm-page">
      <MessageComponent type="error" message={error} onClose={() => setError('')} />
      <MessageComponent type="success" message={notice} onClose={() => setNotice('')} />

      <div className="sm-kpi-grid">
        <KpiCard icon={<BookMarked size={18} />} label="Tổng từ vựng" value={String(totalElements)} sub={filtersActive ? 'Theo bộ lọc hiện tại' : 'Toàn hệ thống'} />
        <KpiCard icon={<CheckCircle2 size={18} />} label="Đã xuất bản" value={String(publishedCount)} sub="Trong danh sách đang hiển thị" />
        <KpiCard icon={<FileEdit size={18} />} label="Nháp & chờ duyệt" value={String(vocabularies.length - publishedCount)} sub="Trong danh sách đang hiển thị" />
        <KpiCard icon={<AlertCircle size={18} />} label="Thiếu dữ liệu chơi" value={String(unplayableCount)} sub="Mini-game chưa chơi được" />
      </div>

      <section className="sm-card sm-list-card">
        <div className="sm-list-toolbar vocab-toolbar">
          <div className="sm-toolbar-filters">
            <label className="sm-search-wrap">
              <Search size={15} />
              <input value={searchInput} onChange={event => setSearchInput(event.target.value)} placeholder="Tìm theo từ hoặc nghĩa..." aria-label="Tìm kiếm từ vựng" />
            </label>
            <select className="cm-select vocab-topic-select" value={selectedTopicId ?? ''} aria-label="Lọc theo chủ đề" onChange={event => { setSelectedTopicId(event.target.value ? Number(event.target.value) : undefined); setPage(0) }}>
              <option value="">Tất cả chủ đề</option>
              {topics.map(t => <option key={t.id} value={t.id} title={`${t.nameEn} (${t.nameVi})`}>{t.nameEn}</option>)}
            </select>
            <select className="cm-select" value={selectedCefr} aria-label="Lọc theo trình độ" onChange={event => { setSelectedCefr(event.target.value as CefrLevel | 'ALL'); setPage(0) }}>
              <option value="ALL">Tất cả trình độ</option>
              {(['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as CefrLevel[]).map(level => <option key={level} value={level}>CEFR {level}</option>)}
            </select>
            <select className="cm-select" value={selectedStatus} aria-label="Lọc theo trạng thái" onChange={event => { setSelectedStatus(event.target.value as VocabularyStatus | 'ALL'); setPage(0) }}>
              <option value="ALL">Tất cả trạng thái</option>
              <option value="PUBLISHED">Đã xuất bản</option>
              <option value="PENDING_REVIEW">Chờ duyệt</option>
              <option value="DRAFT">Bản nháp</option>
            </select>
          </div>
          <div className="sm-list-actions">
            <Button variant="outline" size="icon" title="Làm mới" aria-label="Làm mới danh sách từ vựng" disabled={loading} onClick={() => void loadVocabularies()}>
              <RefreshCw size={15} className={loading ? 'cm-spin' : ''} />
            </Button>
            {canManage && (
              <>
                <Button variant="secondary" icon={<Sparkles size={16} />} onClick={openAiModal}>Sinh bằng AI</Button>
                <Button variant="primary" icon={<Plus size={16} />} onClick={openCreateModal}>Thêm từ vựng</Button>
              </>
            )}
          </div>
        </div>

        <ScrollArea direction="horizontal" className="sm-table-wrap">
          <table className="sm-table sm-student-table">
            <thead>
              <tr>
                <th>Từ vựng & phát âm</th>
                <th>Trình độ</th>
                <th>Ảnh</th>
                <th>Nghĩa tiếng Việt</th>
                <th>Chủ đề</th>
                <th className="sm-col-status">Trạng thái</th>
                <th className="sm-col-actions">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? Array.from({ length: 5 }, (_, index) => (
                <tr key={index} className="cm-skeleton-row">
                  <td><span className="cm-sk cm-sk-text" /></td><td><span className="cm-sk cm-sk-badge" /></td>
                  <td><span className="cm-sk cm-sk-code" /></td><td><span className="cm-sk cm-sk-text" /></td>
                  <td><span className="cm-sk cm-sk-teacher" /></td><td><span className="cm-sk cm-sk-badge" /></td>
                  <td><span className="cm-sk cm-sk-actions" /></td>
                </tr>
              )) : vocabularies.length === 0 ? (
                <tr><td colSpan={7}><div className="sm-empty"><BookMarked size={32} />
                  <strong>{filtersActive ? 'Không có từ vựng phù hợp' : 'Chưa có từ vựng nào'}</strong>
                  <span>{filtersActive ? 'Thử đổi từ khóa hoặc bộ lọc.' : canManage ? 'Bấm "Thêm từ vựng" hoặc "Sinh bằng AI" để tạo từ đầu tiên.' : 'Chưa có từ vựng nào trong hệ thống.'}</span>
                </div></td></tr>
              ) : vocabularies.map(v => {
                const topicName = v.topic?.nameEn || v.topicName || topics.find(t => t.id === (v.topic?.id || v.topicId))?.nameEn || 'Chưa phân loại'
                const published = v.status === 'PUBLISHED' || v.status === 'ACTIVE'
                return (
                  <tr key={v.id} className={`sm-row${published ? '' : ' sm-row--inactive'}`}>
                    <td>
                      <div className="vocab-word-cell">
                        <div className="vocab-word-row">
                          <button type="button" className="vocab-word-text vocab-word-link" title="Xem chi tiết" onClick={() => void openDetail(v)}>{v.word}</button>
                          <div className="vocab-audio-inline">
                            <button type="button" className="vocab-audio-mini vocab-audio-mini--us" onClick={() => playAudio(v.audioUsUrl)} title="Phát âm US"><Volume2 size={11} /></button>
                            {v.audioUkUrl && (
                              <button type="button" className="vocab-audio-mini vocab-audio-mini--uk" onClick={() => playAudio(v.audioUkUrl)} title="Phát âm UK"><Volume2 size={11} /></button>
                            )}
                          </div>
                        </div>
                        <span className="vocab-word-ipa">{v.ipaTranscription || '—'}</span>
                      </div>
                    </td>
                    <td>{v.cefrLevel ? <span className="cm-level">{v.cefrLevel}</span> : <span className="cm-level cm-level--none">—</span>}</td>
                    <td>
                      <VocabThumbnail imageUrl={v.imageUrl} word={v.word} onClick={() => v.imageUrl && setLightboxImageUrl(v.imageUrl)} />
                    </td>
                    <td><span className="vocab-def-truncate" title={v.definitionVi}>{v.definitionVi}</span></td>
                    <td><span className="vocab-topic-name" title={topicName}>{topicName}</span></td>
                    <td>
                      <div className="vocab-status-cell">
                        <span className={`sm-status ${published ? 'sm-status--active' : v.status === 'PENDING_REVIEW' ? 'sm-status--pending' : 'sm-status--inactive'}`}>
                          <i aria-hidden="true" />{published ? 'Đã xuất bản' : v.status === 'PENDING_REVIEW' ? 'Chờ duyệt' : 'Bản nháp'}
                        </span>
                        {v.playable === false && (
                          <span className="badge-vocab-unplayable" title={`Mini-game chưa chơi được từ này. Thiếu: ${missingForGamesText(v)}`}>
                            <AlertCircle size={11} />
                            Thiếu dữ liệu chơi
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      <div className="sm-actions-wrap">
                        <Button variant="ghost" size="icon" className="app-btn--sm" title="Xem chi tiết" aria-label="Xem chi tiết" onClick={() => void openDetail(v)}><Eye size={16} /></Button>
                        {canManage && (
                          <>
                            <Button variant="ghost" size="icon" className="app-btn--sm" title="Chỉnh sửa từ vựng" aria-label="Chỉnh sửa từ vựng" onClick={() => openEditModal(v)}><Pencil size={15} /></Button>
                            <Button variant="ghost" size="icon" className="app-btn--sm cc-danger-button" title="Xóa từ vựng" aria-label="Xóa từ vựng" onClick={() => setDeletingVocab(v)}><Trash2 size={15} /></Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </ScrollArea>

        {totalElements > 0 && (
          <Pagination page={page} size={size} totalPages={totalPages} totalElements={totalElements} itemName="từ vựng" loading={loading} onPageChange={setPage} onSizeChange={newSize => { setSize(newSize); setPage(0) }} />
        )}
      </section>

      {/* Modal xem chi tiết từ vựng */}
      {viewingVocab && (
        <div className="tm-overlay" role="dialog" aria-modal="true" aria-labelledby="vocab-detail-title"
          onMouseDown={event => { if (event.target === event.currentTarget) setViewingVocab(null) }}>
          <div className="tm-modal tm-modal-lg ai-vocab-modal">
            <div className="tm-modal-header">
              <div className="tm-modal-title-row">
                <h2 id="vocab-detail-title" className="tm-modal-title">Chi tiết từ vựng</h2>
              </div>
              <button type="button" className="tm-icon-btn" aria-label="Đóng" onClick={() => setViewingVocab(null)}>
                <X size={18} />
              </button>
            </div>
            <div className="tm-modal-body ai-vocab-body">
              {viewLoading && <p className="ai-vr-missing">Đang tải đầy đủ thông tin…</p>}
              <VocabularyDetailView vocabulary={viewingVocab} topics={topics} onPlay={playAudio} />
            </div>
            <div className="modal-actions">
              <Button type="button" variant="secondary" onClick={() => setViewingVocab(null)}>Đóng</Button>
              {canManage && (
                <Button type="button" variant="primary" icon={<Pencil size={15} />}
                  onClick={() => { const current = viewingVocab; setViewingVocab(null); openEditModal(current) }}>
                  Chỉnh sửa
                </Button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal sinh từ vựng bằng AI */}
      {isAiModalOpen && (
        <div className="tm-overlay" role="dialog" aria-modal="true" aria-labelledby="ai-vocab-title">
          <div className="tm-modal tm-modal-lg ai-vocab-modal">
            <div className="tm-modal-header">
              <div className="tm-modal-title-row">
                <span className="ai-modal-badge"><Sparkles size={14} /> Gemini · Pollinations · ElevenLabs</span>
                <h2 id="ai-vocab-title" className="tm-modal-title">{aiGeneratedResult ? 'Từ vựng AI vừa tạo' : 'Sinh từ vựng bằng AI'}</h2>
              </div>
              <button type="button" className="tm-icon-btn" aria-label="Đóng" onClick={closeAiModal} disabled={isGeneratingAi}>
                <X size={18} />
              </button>
            </div>

            {aiGeneratedResult ? (
              <>
                <div className="tm-modal-body ai-vocab-body">
                  <p className="ai-vr-saved">Đã lưu vào kho ở trạng thái <strong>Bản nháp</strong>: học viên chưa thấy từ này cho tới khi bạn xuất bản.</p>
                  <VocabularyDetailView vocabulary={aiGeneratedResult} topics={topics} onPlay={playAudio} />
                </div>
                <div className="modal-actions">
                  <Button type="button" variant="secondary" onClick={closeAiModal}>Đóng</Button>
                  <Button type="button" variant="outline" icon={<Sparkles size={15} />} onClick={() => { setAiGeneratedResult(null); setAiWord('') }}>Sinh từ khác</Button>
                  <Button type="button" variant="primary" icon={<Pencil size={15} />} onClick={() => { const created = aiGeneratedResult; closeAiModal(); openEditModal(created) }}>Chỉnh sửa & xuất bản</Button>
                </div>
              </>
            ) : (
              <form onSubmit={handleGenerateAi}>
                <div className="tm-modal-body ai-vocab-body">
                  <p className="tm-modal-desc">
                    Nhập một từ tiếng Anh, chọn chủ đề và trình độ. AI tạo phiên âm IPA, nghĩa tiếng Việt, ghi chú cách dùng,
                    câu ví dụ, cụm từ đi kèm, hội thoại mẫu, ảnh minh họa và audio phát âm, rồi lưu thành bản nháp để bạn duyệt.
                  </p>

                  <div className="modal-form-grid">
                    <div className="modal-form-group">
                      <label className="modal-form-label" htmlFor="ai-word">Từ tiếng Anh *</label>
                      <input id="ai-word" type="text" className="modal-form-input" placeholder="Ví dụ: resilient, innovative, dilemma..."
                        value={aiWord} onChange={(e) => setAiWord(e.target.value)} required disabled={isGeneratingAi} autoFocus />
                    </div>
                    <div className="modal-form-group">
                      <label className="modal-form-label" htmlFor="ai-topic">Chủ đề *</label>
                      <select id="ai-topic" className="modal-form-select" value={aiTopicId} onChange={(e) => setAiTopicId(Number(e.target.value))} disabled={isGeneratingAi}>
                        {topics.map(t => <option key={t.id} value={t.id}>{t.nameEn} ({t.nameVi})</option>)}
                      </select>
                    </div>
                    <div className="modal-form-group full-width">
                      <label className="modal-form-label" htmlFor="ai-cefr">Trình độ (CEFR) *</label>
                      <select id="ai-cefr" className="modal-form-select" value={aiCefr} onChange={(e) => setAiCefr(e.target.value as CefrLevel)} disabled={isGeneratingAi}>
                        <option value="A1">A1 · Mới bắt đầu</option>
                        <option value="A2">A2 · Sơ cấp</option>
                        <option value="B1">B1 · Trung cấp</option>
                        <option value="B2">B2 · Trung cao cấp</option>
                        <option value="C1">C1 · Cao cấp</option>
                        <option value="C2">C2 · Thành thạo</option>
                      </select>
                    </div>
                  </div>

                  {isGeneratingAi && (
                    <div className="ai-loading-indicator">
                      <Sparkles size={32} className="ai-spin-icon" />
                      <strong>AI đang tạo từ "{aiWord.trim()}"…</strong>
                      <span className="profile-form-hint">Chạy song song: nội dung (Gemini) · ảnh minh họa (Pollinations) · audio (ElevenLabs). Thường mất 10–40 giây.</span>
                    </div>
                  )}
                  {aiError && !isGeneratingAi && <div className="cc-modal-error" role="alert">{aiError}</div>}
                </div>

                <div className="modal-actions">
                  <Button type="button" variant="secondary" onClick={closeAiModal} disabled={isGeneratingAi}>Đóng</Button>
                  <Button type="submit" variant="primary" className="vocab-btn-ai" loading={isGeneratingAi} loadingText="Đang tạo..." disabled={!aiWord.trim()} icon={<Sparkles size={15} />}>
                    Sinh với AI
                  </Button>
                </div>
              </form>
            )}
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
                {editingVocab?.playable === false && (
                  <div className="vocab-playable-warning" role="status">
                    <AlertCircle size={16} />
                    <span>
                      Mini-game chưa chơi được từ này: thiếu <strong>{missingForGamesText(editingVocab)}</strong>.
                      Bổ sung rồi lưu lại để học viên chơi được và giáo viên giao được trong bài tập.
                    </span>
                  </div>
                )}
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

                  <div className="modal-form-group full-width">
                    <label className="modal-form-label">Link Ảnh minh họa (URL)</label>
                    <input
                      type="url"
                      className="modal-form-input"
                      placeholder="https://example.com/image.jpg"
                      value={form.imageUrl || ''}
                      onChange={(e) => {
                        setForm(prev => ({ ...prev, imageUrl: e.target.value }))
                        setImageLoadError(false)
                      }}
                    />
                    {form.imageUrl && (
                      <div className="vocab-form-preview-card--image">
                        <div
                          className={`vocab-preview-img-box--clickable ${imageLoadError ? 'has-error' : ''}`}
                          onClick={() => !imageLoadError && form.imageUrl && setLightboxImageUrl(form.imageUrl)}
                          title={imageLoadError ? 'Link ảnh không hợp lệ hoặc lỗi tải' : 'Bấm vào để xem ảnh lớn'}
                        >
                          {!imageLoadError ? (
                            <>
                              <img
                                key={form.imageUrl}
                                src={optimizedImageUrl(form.imageUrl, 'thumb')}
                                decoding="async"
                                alt="Xem trước ảnh"
                                className="vocab-preview-img"
                                onError={() => setImageLoadError(true)}
                              />
                              <div className="vocab-preview-img-hover-hint">
                                <Eye size={20} />
                              </div>
                            </>
                          ) : (
                            <div className="vocab-img-error-box" title="Ảnh lỗi không tải được">
                              <AlertCircle size={22} color="#dc2626" />
                            </div>
                          )}
                        </div>
                        <div className="vocab-image-actions">
                          {imageLoadError ? (
                            <span className="profile-form-hint profile-form-hint--error">
                              ⚠️ Không tải được ảnh từ link này (kiểm tra lại URL hoặc quyền truy cập)
                            </span>
                          ) : (
                            <span className="profile-form-hint">
                              Xem trước ảnh minh họa (Bấm vào ảnh để phóng to)
                            </span>
                          )}
                          <div className="users-row-actions">
                            {!imageLoadError && (
                              <button
                                type="button"
                                className="vocab-btn-view-large"
                                onClick={() => form.imageUrl && setLightboxImageUrl(form.imageUrl)}
                              >
                                <Maximize2 size={13} />
                                <span>Phóng to xem ảnh</span>
                              </button>
                            )}
                            <a
                              href={form.imageUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="vocab-btn-view-large"
                              title="Mở trong tab mới"
                            >
                              <ExternalLink size={13} />
                              <span>Mở link gốc</span>
                            </a>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* 2 Link Audio nằm trên cùng 1 hàng */}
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
                      <option value="PUBLISHED">Đã xuất bản (Published)</option>
                      <option value="PENDING_REVIEW">Chờ duyệt (Pending Review)</option>
                      <option value="DRAFT">Bản nháp (Draft)</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="modal-actions">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setIsFormModalOpen(false)}
                  disabled={saving}
                >
                  Hủy
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  loading={saving}
                  loadingText="Đang lưu..."
                >
                  Lưu từ vựng
                </Button>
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

      {/* Lightbox Xem ảnh lớn phóng to dùng chung */}
      <ImageLightboxModal
        imageUrl={lightboxImageUrl}
        onClose={() => setLightboxImageUrl(null)}
      />
    </div>
  )
}

export default memo(VocabularyManagementPage)
