import { ChangeEvent, FormEvent, memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import PartOfSpeechPicker from '../components/vocabulary/PartOfSpeechPicker'
import { PART_OF_SPEECH_LABEL, PART_OF_SPEECH_OPTIONS, formatPartsOfSpeech } from '../components/vocabulary/partOfSpeechLabels'
import { AlertCircle, BookMarked, CheckCircle2, Eye, FileEdit, Image as ImageIcon, ImageUp, Languages, Link2, MessagesSquare, NotebookPen, Pencil, Plus, Quote, RefreshCw, Search, Sparkles, Trash2, Volume2, Wand2, X } from 'lucide-react'
import SelectMenu from '../components/common/SelectMenu'
import Button from '../components/common/Button'
import Pagination from '../components/common/Pagination'
import ConfirmDeleteModal from '../components/common/ConfirmDeleteModal'
import ImageLightboxModal from '../components/common/ImageLightboxModal'
import KpiCard from '../components/common/KpiCard'
import MessageComponent from '../components/MessageComponent'
import { vocabularyService } from '../services/vocabularyService'
import { uploadService } from '../services/uploadService'
import { topicService } from '../services/topicService'
import type { CefrLevel, PartOfSpeech, Topic, Vocabulary, VocabularyPayload, VocabularyStatus } from '../types'
import { optimizedImageUrl } from '../utils/image'
import ScrollArea from '../components/common/ScrollArea'
import VocabularyDetailView, { missingForGamesText } from '../components/vocabulary/VocabularyDetailView'
import { useDebouncedSearch } from '../hooks/useDebouncedSearch'
import { usePagination } from '../hooks/usePagination'
import { currentUserId } from '../lib/currentUser'

export interface VocabularyManagementPageProps {
  canManage?: boolean
  /** Admins change any word; a teacher only unpublished words they wrote or that came from an import. */
  isAdmin?: boolean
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


/** What one AI run fills in, shown in the generate dialog so the admin sees what they get for one word. */
const AI_OUTPUTS = [
  { icon: Languages, label: 'Nghĩa tiếng Việt' },
  { icon: Volume2, label: 'IPA & audio phát âm' },
  { icon: NotebookPen, label: 'Ghi chú cách dùng' },
  { icon: Quote, label: 'Câu ví dụ' },
  { icon: Link2, label: 'Cụm từ đi kèm' },
  { icon: MessagesSquare, label: 'Hội thoại mẫu' },
  { icon: ImageIcon, label: 'Ảnh minh họa' },
]
/** One editable line of the examples / collocations / dialogue lists. */
type EditRow = { speaker: string; text: string; vi: string }

/**
 * The three JSON list columns. Rows are read whatever key style they were stored with (AI writes en/vi,
 * the API returns sentence/translationVi…) and written back in the API's own keys, which the backend also reads.
 */
const LIST_FIELDS: Record<'exampleSentencesJson' | 'collocationJson' | 'dialogueJson', { text: string[]; vi: string[]; write: (r: EditRow) => Record<string, string> }> = {
  exampleSentencesJson: { text: ['sentence', 'en'], vi: ['translationVi', 'vi'], write: (r: EditRow) => ({ sentence: r.text, translationVi: r.vi }) },
  collocationJson: { text: ['phrase', 'collocation'], vi: ['meaningVi', 'vi'], write: (r: EditRow) => ({ phrase: r.text, meaningVi: r.vi }) },
  dialogueJson: { text: ['text', 'en', 'sentence'], vi: ['translationVi', 'vi'], write: (r: EditRow) => ({ speaker: r.speaker, text: r.text, translationVi: r.vi }) },
}
type ListField = keyof typeof LIST_FIELDS

function readRows(json: string | null | undefined, field: ListField): EditRow[] {
  let value: unknown
  try { value = JSON.parse(json || '[]') } catch { return [] }
  if (!Array.isArray(value)) return []
  const pick = (row: Record<string, unknown>, keys: string[]) => String(keys.map(key => row[key]).find(item => typeof item === 'string') ?? '')
  return value
    .filter((row): row is Record<string, unknown> => row !== null && typeof row === 'object')
    .map(row => ({ speaker: String(row.speaker ?? ''), text: pick(row, LIST_FIELDS[field].text), vi: pick(row, LIST_FIELDS[field].vi) }))
}

/** The list as it is saved: blank lines dropped. */
function cleanList(json: string | null | undefined, field: ListField) {
  return JSON.stringify(readRows(json, field).filter(row => row.text.trim()).map(row => LIST_FIELDS[field].write({
    speaker: row.speaker.trim(), text: row.text.trim(), vi: row.vi.trim(),
  })))
}

const STATUS_CHOICES: { value: VocabularyStatus; label: string }[] = [
  { value: 'DRAFT', label: 'Bản nháp' },
  { value: 'PENDING_REVIEW', label: 'Chờ duyệt' },
  { value: 'PUBLISHED', label: 'Đã xuất bản' },
]
function statusLabel(status: Vocabulary['status'], published: boolean) {
  if (published) return 'Đã xuất bản'
  if (status === 'PENDING_REVIEW') return 'Chờ duyệt'
  if (status === 'REJECTED') return 'Bị từ chối'
  return 'Bản nháp'
}

function statusClass(status: Vocabulary['status'], published: boolean) {
  if (published) return 'sm-status--active'
  if (status === 'PENDING_REVIEW') return 'sm-status--pending'
  if (status === 'REJECTED') return 'sm-status--rejected'
  return 'sm-status--inactive'
}

const MAX_IMAGE_BYTES = 5 * 1024 * 1024

const AI_CEFR_LEVELS: { value: CefrLevel; hint: string }[] = [
  { value: 'A1', hint: 'Mới bắt đầu' }, { value: 'A2', hint: 'Sơ cấp' }, { value: 'B1', hint: 'Trung cấp' },
  { value: 'B2', hint: 'Trung cao cấp' }, { value: 'C1', hint: 'Cao cấp' }, { value: 'C2', hint: 'Thành thạo' },
]

function VocabularyManagementPage({ canManage = true, isAdmin = true }: VocabularyManagementPageProps) {
  const me = useMemo(() => currentUserId(), [])
  /** Mirrors the backend rule; the backend still checks every change. */
  const canChange = (v: Vocabulary) => canManage && (isAdmin
    || (v.status !== 'PUBLISHED' && v.status !== 'ACTIVE' && ((me !== null && v.createdBy?.id === me) || v.importBatchId != null)))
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
  const [selectedPos, setSelectedPos] = useState<PartOfSpeech | 'ALL' | 'NONE'>('ALL')
  const [selectedStatus, setSelectedStatus] = useState<VocabularyStatus | 'ALL'>('ALL')

  // Phân trang
  const { page, size, setPage, setSize } = usePagination({ defaultSize: 10 })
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
    partsOfSpeech: [],
    nuanceNote: '',
    imageUrl: '',
    audioUsUrl: '',
    audioUkUrl: '',
    status: 'PENDING_REVIEW',
    exampleSentencesJson: '[]',
    collocationJson: '[]',
    dialogueJson: '[]',
  })
  const [saving, setSaving] = useState(false)
  const [uploadingImage, setUploadingImage] = useState(false)
  const imageInput = useRef<HTMLInputElement>(null)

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
        partOfSpeech: selectedPos === 'ALL' || selectedPos === 'NONE' ? undefined : selectedPos,
        posMissing: selectedPos === 'NONE' ? true : undefined,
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
  }, [page, size, selectedTopicId, selectedCefr, selectedPos, selectedStatus, wordSearch])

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
      partsOfSpeech: [],
      nuanceNote: '',
      imageUrl: '',
      audioUsUrl: '',
      audioUkUrl: '',
      status: 'PENDING_REVIEW',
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
      partsOfSpeech: v.partsOfSpeech ?? [],
      nuanceNote: v.nuanceNote || '',
      imageUrl: v.imageUrl || '',
      audioUsUrl: v.audioUsUrl || '',
      audioUkUrl: v.audioUkUrl || '',
      status: v.status === 'PUBLISHED' ? 'PUBLISHED' : v.status === 'PENDING_REVIEW' ? 'PENDING_REVIEW' : 'DRAFT',
      exampleSentencesJson: exJson,
      collocationJson: colJson,
      dialogueJson: diaJson,
    })
    setIsFormModalOpen(true)
  }

  function listRows(field: ListField) {
    return readRows(form[field], field)
  }

  function setListRows(field: ListField, rows: EditRow[]) {
    setForm(prev => ({ ...prev, [field]: JSON.stringify(rows.map(LIST_FIELDS[field].write)) }))
  }

  function patchListRow(field: ListField, index: number, patch: Partial<EditRow>) {
    setListRows(field, listRows(field).map((row, at) => at === index ? { ...row, ...patch } : row))
  }

  async function handleImagePicked(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) { setError('Vui lòng chọn file ảnh (JPG, PNG, WebP…).'); return }
    if (file.size > MAX_IMAGE_BYTES) { setError('Ảnh tối đa 5 MB.'); return }
    setUploadingImage(true)
    try {
      const { url } = await uploadService.image(file)
      setForm(prev => ({ ...prev, imageUrl: url }))
      setImageLoadError(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không tải được ảnh lên.')
    } finally {
      setUploadingImage(false)
    }
  }

  async function handleSaveForm(e: FormEvent) {
    e.preventDefault()
    if (form.partsOfSpeech.length === 0) {
      setError('Vui lòng chọn ít nhất một loại từ')
      return
    }
    setSaving(true)
    setError('')
    setNotice('')
    try {
      const payload: VocabularyPayload = {
        ...form,
        exampleSentencesJson: cleanList(form.exampleSentencesJson, 'exampleSentencesJson'),
        collocationJson: cleanList(form.collocationJson, 'collocationJson'),
        dialogueJson: cleanList(form.dialogueJson, 'dialogueJson'),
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
  // Publishing only happens through review; the published option exists so an admin can fix a live word in place.
  const statusChoices = STATUS_CHOICES.filter(choice => choice.value !== 'PUBLISHED' || (isAdmin && editingVocab?.status === 'PUBLISHED'))
  const filtersActive = wordSearch.trim() !== '' || selectedTopicId !== undefined || selectedCefr !== 'ALL' || selectedPos !== 'ALL' || selectedStatus !== 'ALL'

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
            <select className="cm-select" value={selectedPos} aria-label="Lọc theo loại từ" onChange={event => { setSelectedPos(event.target.value as PartOfSpeech | 'ALL' | 'NONE'); setPage(0) }}>
              <option value="ALL">Tất cả loại từ</option>
              <option value="NONE">Chưa có loại từ</option>
              {PART_OF_SPEECH_OPTIONS.map(code => <option key={code} value={code}>{PART_OF_SPEECH_LABEL[code].label}</option>)}
            </select>
            <select className="cm-select" value={selectedStatus} aria-label="Lọc theo trạng thái" onChange={event => { setSelectedStatus(event.target.value as VocabularyStatus | 'ALL'); setPage(0) }}>
              <option value="ALL">Tất cả trạng thái</option>
              <option value="PUBLISHED">Đã xuất bản</option>
              <option value="PENDING_REVIEW">Chờ duyệt</option>
              <option value="DRAFT">Bản nháp</option>
              <option value="REJECTED">Bị từ chối</option>
            </select>
          </div>
          <div className="sm-list-actions">
            <Button variant="outline" size="icon" title="Làm mới" aria-label="Làm mới danh sách từ vựng" disabled={loading} onClick={() => void loadVocabularies()}>
              <RefreshCw size={15} className={loading ? 'cm-spin' : ''} />
            </Button>
            {canManage && (
              <>
                <Button variant="secondary" className="ai-entry-btn" icon={<Sparkles size={16} />} onClick={openAiModal}>Sinh bằng AI</Button>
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
                <th>Loại từ</th>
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
                    <td>{formatPartsOfSpeech(v.partsOfSpeech)}</td>
                    <td><span className="vocab-def-truncate" title={v.definitionVi}>{v.definitionVi}</span></td>
                    <td><span className="vocab-topic-name" title={topicName}>{topicName}</span></td>
                    <td>
                      <div className="vocab-status-cell">
                        <span className={`sm-status ${statusClass(v.status, published)}`} title={v.status === 'REJECTED' && v.reviewNote ? `Lý do từ chối: ${v.reviewNote}` : undefined}>
                          <i aria-hidden="true" />{statusLabel(v.status, published)}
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
                        {canChange(v) && (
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
          <Pagination page={page} size={size} totalPages={totalPages} totalElements={totalElements} itemName="từ vựng" loading={loading} onPageChange={setPage} onSizeChange={setSize} />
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
            <div className="tm-modal-body ai-vocab-body vf-canvas">
              {viewLoading && <p className="ai-vr-missing">Đang tải đầy đủ thông tin…</p>}
              <VocabularyDetailView vocabulary={viewingVocab} topics={topics} onPlay={playAudio} />
            </div>
            <div className="modal-actions">
              <Button type="button" variant="secondary" onClick={() => setViewingVocab(null)}>Đóng</Button>
              {canChange(viewingVocab) && (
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
            <div className="ai-hero">
              <span className="ai-hero-icon" aria-hidden="true"><Sparkles size={22} /></span>
              <div className="ai-hero-text">
                <h2 id="ai-vocab-title" className="tm-modal-title">{aiGeneratedResult ? 'Từ vựng AI vừa tạo' : 'Sinh từ vựng bằng AI'}</h2>
                <p>{aiGeneratedResult
                  ? 'Đã lưu bản nháp. Kiểm tra lại rồi xuất bản cho học viên.'
                  : 'Chỉ cần một từ: AI soạn trọn bộ nội dung học, ảnh và audio cho bạn.'}</p>
              </div>
              <button type="button" className="ai-hero-close" aria-label="Đóng" onClick={closeAiModal} disabled={isGeneratingAi}>
                <X size={18} />
              </button>
            </div>

            {aiGeneratedResult ? (
              <>
                <div className="tm-modal-body ai-vocab-body vf-canvas">
                  <VocabularyDetailView vocabulary={aiGeneratedResult} topics={topics} onPlay={playAudio} />
                </div>
                <div className="modal-actions">
                  <Button type="button" variant="secondary" onClick={closeAiModal}>Đóng</Button>
                  <Button type="button" variant="outline" icon={<Sparkles size={15} />} onClick={() => { setAiGeneratedResult(null); setAiWord('') }}>Sinh từ khác</Button>
                  <Button type="button" variant="primary" icon={<Pencil size={15} />} onClick={() => { const created = aiGeneratedResult; closeAiModal(); openEditModal(created) }}>Chỉnh sửa & gửi duyệt</Button>
                </div>
              </>
            ) : (
              <form onSubmit={handleGenerateAi}>
                <div className="tm-modal-body ai-vocab-body">
                  <div className="ai-word-field">
                    <label className="modal-form-label" htmlFor="ai-word">Từ tiếng Anh <span className="cf-required">*</span></label>
                    <div className="ai-word-input">
                      <Wand2 size={20} aria-hidden="true" />
                      <input id="ai-word" type="text" placeholder="resilient, innovative, dilemma…" autoComplete="off"
                        value={aiWord} onChange={(e) => setAiWord(e.target.value)} required disabled={isGeneratingAi} autoFocus />
                    </div>
                  </div>

                  <div className="ai-options">
                    <div className="modal-form-group">
                      <span className="modal-form-label">Chủ đề <span className="cf-required">*</span></span>
                      <SelectMenu
                        block
                        label="Chủ đề"
                        disabled={isGeneratingAi}
                        options={topics.map(t => ({ value: t.id, label: t.nameVi, hint: t.nameEn }))}
                        value={aiTopicId}
                        onChange={value => { if (value !== '') setAiTopicId(value) }}
                      />
                    </div>
                    <div className="modal-form-group">
                      <span className="modal-form-label">Trình độ CEFR <span className="cf-required">*</span></span>
                      <div className="ai-cefr" role="radiogroup" aria-label="Trình độ CEFR">
                        {AI_CEFR_LEVELS.map(level => (
                          <button key={level.value} type="button" role="radio" aria-checked={aiCefr === level.value} title={level.hint}
                            className={aiCefr === level.value ? 'ai-cefr--active' : undefined} disabled={isGeneratingAi}
                            onClick={() => setAiCefr(level.value)}>{level.value}</button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {isGeneratingAi ? (
                    <div className="ai-progress" role="status">
                      <strong><Sparkles size={16} className="ai-spin-icon" /> AI đang tạo từ vựng “{aiWord.trim()}”…</strong>
                      <i className="ai-progress-bar" aria-hidden="true" />
                      <span className="profile-form-hint">Thường mất 10–40 giây, vui lòng không đóng cửa sổ.</span>
                    </div>
                  ) : (
                    <div className="ai-outputs">
                      <span className="ai-outputs-title">AI sẽ tạo cho bạn</span>
                      <ul>
                        {AI_OUTPUTS.map(({ icon: Icon, label }) => <li key={label}><Icon size={14} />{label}</li>)}
                      </ul>
                    </div>
                  )}
                  {aiError && !isGeneratingAi && <div className="cc-modal-error" role="alert">{aiError}</div>}
                </div>

                <div className="modal-actions ai-actions">
                  <span className="ai-actions-note">Lưu thành bản nháp, học viên chưa thấy cho tới khi bạn xuất bản.</span>
                  <Button type="button" variant="secondary" onClick={closeAiModal} disabled={isGeneratingAi}>Đóng</Button>
                  <Button type="submit" variant="primary" loading={isGeneratingAi} loadingText="Đang tạo..." disabled={!aiWord.trim()} icon={<Sparkles size={15} />}>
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
        <div className="tm-overlay" role="dialog" aria-modal="true" aria-labelledby="vocab-form-title">
          <div className="tm-modal tm-modal-lg ai-vocab-modal vf-modal">
            <div className="tm-modal-header">
              <div className="tm-modal-title-row">
                <h2 id="vocab-form-title" className="tm-modal-title">{editingVocab ? 'Sửa từ vựng' : 'Thêm từ vựng mới'}</h2>
                {editingVocab && <span className="vf-word-chip">{editingVocab.word}</span>}
              </div>
              <button type="button" className="tm-icon-btn" aria-label="Đóng" onClick={() => setIsFormModalOpen(false)} disabled={saving}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveForm}>
              <div className="tm-modal-body ai-vocab-body vf-canvas">
                {editingVocab?.playable === false && (
                  <div className="vocab-playable-warning" role="status">
                    <AlertCircle size={16} />
                    <span>Mini-game chưa chơi được từ này: thiếu <strong>{missingForGamesText(editingVocab)}</strong>.</span>
                  </div>
                )}

                <section className="vf-section">
                  <h3><BookMarked size={15} /> Thông tin cơ bản</h3>
                  <div className="vf-basic">
                    <div className="vf-image">
                      <button type="button" className={`vf-image-box${imageLoadError ? ' vf-image-box--error' : ''}`}
                        disabled={!form.imageUrl || imageLoadError} title={form.imageUrl && !imageLoadError ? 'Bấm để xem ảnh lớn' : undefined}
                        onClick={() => form.imageUrl && setLightboxImageUrl(form.imageUrl)}>
                        {form.imageUrl && !imageLoadError
                          ? <img key={form.imageUrl} src={optimizedImageUrl(form.imageUrl, 'card')} alt="Ảnh minh họa" decoding="async" onError={() => setImageLoadError(true)} />
                          : imageLoadError ? <><AlertCircle size={22} /><small>Không tải được ảnh</small></>
                          : <><ImageIcon size={26} /><small>Chưa có ảnh</small></>}
                      </button>
                      <input ref={imageInput} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={event => void handleImagePicked(event)} />
                      <div className="vf-image-actions">
                        <Button type="button" variant="outline" size="sm" icon={<ImageUp size={14} />} loading={uploadingImage} loadingText="Đang tải…"
                          onClick={() => imageInput.current?.click()}>{form.imageUrl ? 'Đổi ảnh' : 'Tải ảnh'}</Button>
                        {form.imageUrl && !uploadingImage && (
                          <Button type="button" variant="ghost" size="icon" className="app-btn--sm cc-danger-button" aria-label="Bỏ ảnh" title="Bỏ ảnh"
                            onClick={() => { setForm(prev => ({ ...prev, imageUrl: '' })); setImageLoadError(false) }}><Trash2 size={14} /></Button>
                        )}
                      </div>
                    </div>

                    <div className="modal-form-grid">
                      <div className="modal-form-group">
                        <label className="modal-form-label" htmlFor="vf-word">Từ tiếng Anh <span className="cf-required">*</span></label>
                        <input id="vf-word" type="text" className="modal-form-input" placeholder="resilient" required
                          value={form.word} onChange={(e) => setForm(prev => ({ ...prev, word: e.target.value }))} />
                      </div>
                      <div className="modal-form-group">
                        <label className="modal-form-label" htmlFor="vf-ipa">Phiên âm IPA</label>
                        <input id="vf-ipa" type="text" className="modal-form-input" placeholder="/rɪˈzɪl.jənt/"
                          value={form.ipaTranscription || ''} onChange={(e) => setForm(prev => ({ ...prev, ipaTranscription: e.target.value }))} />
                      </div>
                      <div className="modal-form-group">
                        <span className="modal-form-label">Chủ đề <span className="cf-required">*</span></span>
                        <SelectMenu block label="Chủ đề" options={topics.map(t => ({ value: t.id, label: t.nameVi, hint: t.nameEn }))}
                          value={form.topicId} onChange={value => { if (value !== '') setForm(prev => ({ ...prev, topicId: value })) }} />
                      </div>
                      <div className="modal-form-group">
                        <span className="modal-form-label">Trình độ CEFR <span className="cf-required">*</span></span>
                        <div className="ai-cefr" role="radiogroup" aria-label="Trình độ CEFR">
                          {AI_CEFR_LEVELS.map(level => (
                            <button key={level.value} type="button" role="radio" aria-checked={form.cefrLevel === level.value} title={level.hint}
                              className={form.cefrLevel === level.value ? 'ai-cefr--active' : undefined}
                              onClick={() => setForm(prev => ({ ...prev, cefrLevel: level.value }))}>{level.value}</button>
                          ))}
                        </div>
                      </div>
                      <div className="modal-form-group full-width">
                        <span className="modal-form-label">Loại từ <span className="cf-required">*</span></span>
                        <PartOfSpeechPicker value={form.partsOfSpeech} onChange={partsOfSpeech => setForm(prev => ({ ...prev, partsOfSpeech }))} />
                      </div>
                      <div className="modal-form-group full-width">
                        <label className="modal-form-label" htmlFor="vf-definition">Nghĩa tiếng Việt <span className="cf-required">*</span></label>
                        <input id="vf-definition" type="text" className="modal-form-input" placeholder="Kiên cường, phục hồi nhanh…" required
                          value={form.definitionVi} onChange={(e) => setForm(prev => ({ ...prev, definitionVi: e.target.value }))} />
                      </div>
                      <div className="modal-form-group full-width">
                        <label className="modal-form-label" htmlFor="vf-nuance">Ghi chú cách dùng</label>
                        <textarea id="vf-nuance" rows={2} className="modal-form-input vf-textarea" placeholder="Văn phong, sắc thái, lỗi hay gặp…"
                          value={form.nuanceNote || ''} onChange={(e) => setForm(prev => ({ ...prev, nuanceNote: e.target.value }))} />
                      </div>
                    </div>
                  </div>
                </section>

                <section className="vf-section">
                  <h3><Volume2 size={15} /> Ảnh &amp; phát âm</h3>
                  <div className="modal-form-grid">
                    <div className="modal-form-group full-width">
                      <label className="modal-form-label" htmlFor="vf-image-url">Link ảnh minh họa</label>
                      <input id="vf-image-url" type="url" className="modal-form-input" placeholder="https://… (hoặc dùng nút Tải ảnh ở trên)"
                        value={form.imageUrl || ''} onChange={(e) => { setForm(prev => ({ ...prev, imageUrl: e.target.value })); setImageLoadError(false) }} />
                    </div>
                    {([['audioUsUrl', 'Audio Anh - Mỹ (US)'], ['audioUkUrl', 'Audio Anh - Anh (UK)']] as const).map(([key, label]) => (
                      <div className="modal-form-group" key={key}>
                        <label className="modal-form-label" htmlFor={`vf-${key}`}>{label}</label>
                        <div className="vf-audio-input">
                          <input id={`vf-${key}`} type="url" className="modal-form-input" placeholder="https://….mp3"
                            value={form[key] || ''} onChange={(e) => setForm(prev => ({ ...prev, [key]: e.target.value }))} />
                          <Button type="button" variant="outline" size="icon" aria-label={`Nghe thử ${label}`} title="Nghe thử"
                            disabled={!form[key]} onClick={() => playAudio(form[key])}><Volume2 size={15} /></Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                  <section className="vf-section">
                    <div className="vf-section-head">
                      <h3><Quote size={15} /> Câu ví dụ <span>{listRows('exampleSentencesJson').length}</span></h3>
                      <Button type="button" variant="ghost" size="sm" icon={<Plus size={14} />}
                        onClick={() => setListRows('exampleSentencesJson', [...listRows('exampleSentencesJson'), { speaker: '', text: '', vi: '' }])}>Thêm câu</Button>
                    </div>
                    {listRows('exampleSentencesJson').length === 0 ? <p className="vf-empty">Chưa có. Bấm "Thêm câu" để bổ sung.</p> : (
                      <ol className="vf-rows">
                        {listRows('exampleSentencesJson').map((row, index) => (
                          <li key={index}>
                            <input className="modal-form-input" value={row.text} placeholder="She stayed resilient after the setback." aria-label="Tiếng Anh"
                              onChange={(e) => patchListRow('exampleSentencesJson', index, { text: e.target.value })} />
                            <input className="modal-form-input" value={row.vi} placeholder="Nghĩa tiếng Việt" aria-label="Nghĩa tiếng Việt"
                              onChange={(e) => patchListRow('exampleSentencesJson', index, { vi: e.target.value })} />
                            <Button type="button" variant="ghost" size="icon" className="app-btn--sm cc-danger-button" aria-label="Xóa dòng" title="Xóa dòng"
                              onClick={() => setListRows('exampleSentencesJson', listRows('exampleSentencesJson').filter((_, at) => at !== index))}><Trash2 size={14} /></Button>
                          </li>
                        ))}
                      </ol>
                    )}
                  </section>
                  <section className="vf-section">
                    <div className="vf-section-head">
                      <h3><Link2 size={15} /> Cụm từ đi kèm <span>{listRows('collocationJson').length}</span></h3>
                      <Button type="button" variant="ghost" size="sm" icon={<Plus size={14} />}
                        onClick={() => setListRows('collocationJson', [...listRows('collocationJson'), { speaker: '', text: '', vi: '' }])}>Thêm cụm từ</Button>
                    </div>
                    {listRows('collocationJson').length === 0 ? <p className="vf-empty">Chưa có. Bấm "Thêm cụm từ" để bổ sung.</p> : (
                      <ol className="vf-rows">
                        {listRows('collocationJson').map((row, index) => (
                          <li key={index}>
                            <input className="modal-form-input" value={row.text} placeholder="resilient economy" aria-label="Tiếng Anh"
                              onChange={(e) => patchListRow('collocationJson', index, { text: e.target.value })} />
                            <input className="modal-form-input" value={row.vi} placeholder="nền kinh tế vững vàng" aria-label="Nghĩa tiếng Việt"
                              onChange={(e) => patchListRow('collocationJson', index, { vi: e.target.value })} />
                            <Button type="button" variant="ghost" size="icon" className="app-btn--sm cc-danger-button" aria-label="Xóa dòng" title="Xóa dòng"
                              onClick={() => setListRows('collocationJson', listRows('collocationJson').filter((_, at) => at !== index))}><Trash2 size={14} /></Button>
                          </li>
                        ))}
                      </ol>
                    )}
                  </section>
                  <section className="vf-section">
                    <div className="vf-section-head">
                      <h3><MessagesSquare size={15} /> Hội thoại mẫu <span>{listRows('dialogueJson').length}</span></h3>
                      <Button type="button" variant="ghost" size="sm" icon={<Plus size={14} />}
                        onClick={() => setListRows('dialogueJson', [...listRows('dialogueJson'), { speaker: listRows('dialogueJson').length % 2 === 0 ? 'A' : 'B', text: '', vi: '' }])}>Thêm lượt</Button>
                    </div>
                    {listRows('dialogueJson').length === 0 ? <p className="vf-empty">Chưa có. Bấm "Thêm lượt" để bổ sung.</p> : (
                      <ol className="vf-rows vf-rows--dialogue">
                        {listRows('dialogueJson').map((row, index) => (
                          <li key={index}>
                            <input className="modal-form-input vf-speaker" value={row.speaker} placeholder="A" aria-label="Người nói"
                              onChange={(e) => patchListRow('dialogueJson', index, { speaker: e.target.value })} />
                            <input className="modal-form-input" value={row.text} placeholder="How do you stay so calm?" aria-label="Tiếng Anh"
                              onChange={(e) => patchListRow('dialogueJson', index, { text: e.target.value })} />
                            <input className="modal-form-input" value={row.vi} placeholder="Nghĩa tiếng Việt" aria-label="Nghĩa tiếng Việt"
                              onChange={(e) => patchListRow('dialogueJson', index, { vi: e.target.value })} />
                            <Button type="button" variant="ghost" size="icon" className="app-btn--sm cc-danger-button" aria-label="Xóa dòng" title="Xóa dòng"
                              onClick={() => setListRows('dialogueJson', listRows('dialogueJson').filter((_, at) => at !== index))}><Trash2 size={14} /></Button>
                          </li>
                        ))}
                      </ol>
                    )}
                  </section>
              </div>

              <div className="modal-actions vf-actions">
                <div className="vf-status" role="radiogroup" aria-label="Trạng thái">
                  <span>Trạng thái</span>
                  {statusChoices.map(choice => (
                    <button key={choice.value} type="button" role="radio" aria-checked={form.status === choice.value}
                      className={`vf-status-btn vf-status-btn--${choice.value.toLowerCase()}${form.status === choice.value ? ' vf-status-btn--active' : ''}`}
                      onClick={() => setForm(prev => ({ ...prev, status: choice.value }))}>
                      <i aria-hidden="true" />{choice.label}
                    </button>
                  ))}
                </div>
                <Button type="button" variant="secondary" onClick={() => setIsFormModalOpen(false)} disabled={saving}>Hủy</Button>
                <Button type="submit" variant="primary" loading={saving} loadingText="Đang lưu..." disabled={uploadingImage}>Lưu từ vựng</Button>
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
