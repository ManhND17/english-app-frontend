import { useCallback, useEffect, useMemo, useState } from 'react'
import { CheckCircle2, ClipboardCheck, Eye, Play, RefreshCw, Search, XCircle } from 'lucide-react'
import Button from '../components/common/Button'
import Pagination from '../components/common/Pagination'
import ScrollArea from '../components/common/ScrollArea'
import ConfirmDeleteModal from '../components/common/ConfirmDeleteModal'
import EmptyIllustration from '../components/common/EmptyIllustration'
import QualityFlagChips from '../components/vocabulary/QualityFlagChips'
import VocabularyRejectModal from '../components/vocabulary/VocabularyRejectModal'
import VocabularyReviewDetailModal from '../components/vocabulary/VocabularyReviewDetailModal'
import AttributionSummary from '../components/vocabulary/AttributionSummary'
import { SOURCE_CODE_SHORT } from '../components/vocabulary/vocabularyReviewLabels'
import { vocabularyService } from '../services/vocabularyService'
import { contentSourceService } from '../services/contentSourceService'
import { vocabularyImportService } from '../services/vocabularyImportService'
import { topicService } from '../services/topicService'
import { useDebouncedSearch } from '../hooks/useDebouncedSearch'
import { usePagination } from '../hooks/usePagination'
import { toast } from '../lib/toast'
import { formatPartsOfSpeech } from '../components/vocabulary/partOfSpeechLabels'
import type { ContentSource, Topic, Vocabulary, VocabularyImportBatch, VocabularyReviewAction } from '../types'

type FlagFilter = 'ALL' | 'FLAGGED' | 'CLEAN'
/** Backend cap on ids per bulk-review request. */
const BULK_REVIEW_LIMIT = 200
const SELECT_ALL_PAGE_SIZE = 100
/** Either one word from a row or the current selection. */
type RejectTarget = { label: string; ids: number[] }

const errorText = (err: unknown, fallback: string) => err instanceof Error ? err.message : fallback

class BulkReviewError extends Error {
  constructor(message: string, readonly processed: number) {
    super(message)
  }
}

interface Props {
  onQueueChange?: () => void
}

export default function VocabularyReviewPage({ onQueueChange }: Props) {
  const [words, setWords] = useState<Vocabulary[]>([])
  const [loading, setLoading] = useState(true)
  const [reloadKey, setReloadKey] = useState(0)
  const [topics, setTopics] = useState<Topic[]>([])
  const [sources, setSources] = useState<ContentSource[]>([])
  const [batches, setBatches] = useState<VocabularyImportBatch[]>([])

  const [searchInput, setSearchInput] = useState('')
  const [wordSearch, setWordSearch] = useState('')
  const [batchId, setBatchId] = useState<number | undefined>(undefined)
  const [flagFilter, setFlagFilter] = useState<FlagFilter>('ALL')
  const [sourceCode, setSourceCode] = useState('')
  const { page, size, setPage, setSize } = usePagination({ defaultSize: 20 })
  const [totalPages, setTotalPages] = useState(1)
  const [totalElements, setTotalElements] = useState(0)

  const [selected, setSelected] = useState<Map<number, boolean>>(new Map())
  const [selectingAll, setSelectingAll] = useState(false)
  const [busy, setBusy] = useState(false)
  const [viewing, setViewing] = useState<Vocabulary | null>(null)
  const [viewLoading, setViewLoading] = useState(false)
  const [rejectTarget, setRejectTarget] = useState<RejectTarget | null>(null)
  const [bulkApproveOpen, setBulkApproveOpen] = useState(false)

  useDebouncedSearch(searchInput, value => { setPage(0); setSelected(new Map()); setWordSearch(value) })

  useEffect(() => {
    topicService.list({ size: 100 }).then(res => setTopics(res.content)).catch(() => setTopics([]))
    contentSourceService.list().then(setSources).catch(() => setSources([]))
  }, [])

  const loadBatches = useCallback(() => {
    vocabularyImportService.list(0, 50).then(res => setBatches(res.content)).catch(() => setBatches([]))
  }, [])
  useEffect(loadBatches, [loadBatches])

  const filterParams = useMemo(() => ({
    status: 'PENDING_REVIEW' as const,
    importBatchId: batchId,
    flagged: flagFilter === 'ALL' ? undefined : flagFilter === 'FLAGGED',
    sourceCode: sourceCode || undefined,
    wordSearch: wordSearch || undefined,
  }), [batchId, flagFilter, sourceCode, wordSearch])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    vocabularyService.list({ ...filterParams, page, size }).then(res => {
      if (cancelled) return
      setWords(res.content)
      setTotalPages(res.totalPages)
      setTotalElements(res.totalElements)
    }).catch(err => {
      if (!cancelled) toast.error(errorText(err, 'Không tải được danh sách chờ duyệt.'))
    }).finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [filterParams, page, size, reloadKey])

  const reload = () => { setSelected(new Map()); setReloadKey(key => key + 1); loadBatches(); onQueueChange?.() }
  const batch = batches.find(item => item.id === batchId)
  const selectedIds = [...selected.keys()]
  const selectedFlaggedCount = [...selected.values()].filter(Boolean).length
  const allSelected = words.length > 0 && words.every(word => selected.has(word.id))
  const everyMatchSelected = totalElements > 0 && selected.size >= totalElements
  const hasFlags = (word: Vocabulary) => (word.qualityFlags?.length ?? 0) > 0

  function toggle(word: Vocabulary) {
    setSelected(current => {
      const next = new Map(current)
      if (next.has(word.id)) next.delete(word.id)
      else next.set(word.id, hasFlags(word))
      return next
    })
  }

  function togglePage() {
    setSelected(current => {
      const next = new Map(current)
      words.forEach(word => { if (allSelected) next.delete(word.id); else next.set(word.id, hasFlags(word)) })
      return next
    })
  }

  async function selectEveryMatch() {
    setSelectingAll(true)
    try {
      const everything = new Map<number, boolean>()
      for (let pageIndex = 0, pages = 1; pageIndex < pages; pageIndex++) {
        const res = await vocabularyService.list({ ...filterParams, page: pageIndex, size: SELECT_ALL_PAGE_SIZE })
        pages = res.totalPages
        res.content.forEach(word => everything.set(word.id, hasFlags(word)))
      }
      setSelected(everything)
    } catch (err) {
      toast.error(errorText(err, 'Không chọn được toàn bộ danh sách.'))
    } finally {
      setSelectingAll(false)
    }
  }

  async function reviewInChunks(ids: number[], action: VocabularyReviewAction, reason?: string) {
    let done = 0
    try {
      for (let start = 0; start < ids.length; start += BULK_REVIEW_LIMIT) {
        const result = await vocabularyService.bulkReview(ids.slice(start, start + BULK_REVIEW_LIMIT), action, reason)
        done += result.count
      }
    } catch (err) {
      const progress = done > 0 ? ` Đã xử lý ${done}/${ids.length} từ trước khi dừng.` : ''
      throw new BulkReviewError(`${errorText(err, 'Thao tác hàng loạt thất bại.')}${progress}`, done)
    }
    return done
  }

  async function openDetail(word: Vocabulary) {
    setViewing(word)
    setViewLoading(true)
    try {
      const full = await vocabularyService.getById(word.id)
      setViewing(current => (current?.id === word.id ? { ...word, ...full } : current))
    } catch { /* the list row is enough to review */ } finally {
      setViewLoading(false)
    }
  }

  function playAudio(url?: string | null) {
    if (!url) { toast.info('Từ vựng này chưa có bản ghi âm.'); return }
    new Audio(url).play().catch(() => toast.error('Không phát được âm thanh từ nguồn này.'))
  }

  const viewingIndex = viewing ? words.findIndex(word => word.id === viewing.id) : -1

  function step(offset: number) {
    const target = words[viewingIndex + offset]
    if (target) void openDetail(target)
  }

  // Keeps the reviewer in the modal: the decided word leaves the list and the next one opens without a reload.
  function advanceFrom(decided: Vocabulary) {
    const index = words.findIndex(word => word.id === decided.id)
    const remaining = words.filter(word => word.id !== decided.id)
    const next = remaining[index] ?? remaining[index - 1]
    setWords(remaining)
    setSelected(current => { const next = new Map(current); next.delete(decided.id); return next })
    setTotalElements(count => Math.max(0, count - 1))
    loadBatches()
    onQueueChange?.()
    if (next) void openDetail(next)
    else { setViewing(null); setReloadKey(key => key + 1) }
  }

  async function approve(word: Vocabulary) {
    setBusy(true)
    try {
      await vocabularyService.approve(word.id)
      toast.success(`Đã duyệt và xuất bản "${word.word}".`)
      if (viewing?.id === word.id) advanceFrom(word)
      else reload()
    } catch (err) {
      toast.error(errorText(err, 'Không duyệt được từ vựng.'))
    } finally {
      setBusy(false)
    }
  }

  async function bulkApprove() {
    setBusy(true)
    try {
      const count = await reviewInChunks(selectedIds, 'APPROVE')
      toast.success(`Đã duyệt và xuất bản ${count} từ.`)
      reload()
    } catch (err) {
      toast.error(errorText(err, 'Không duyệt được các từ đã chọn.'))
      if (err instanceof BulkReviewError && err.processed > 0) reload()
    } finally {
      setBulkApproveOpen(false)
      setBusy(false)
    }
  }

  async function reject(reason: string) {
    if (!rejectTarget) return
    setBusy(true)
    try {
      if (rejectTarget.ids.length === 1) await vocabularyService.reject(rejectTarget.ids[0], reason)
      else await reviewInChunks(rejectTarget.ids, 'REJECT', reason)
      toast.success(`Đã từ chối ${rejectTarget.label}.`)
      const single = rejectTarget.ids.length === 1 && viewing?.id === rejectTarget.ids[0] ? viewing : null
      setRejectTarget(null)
      if (single) advanceFrom(single)
      else { setViewing(null); reload() }
    } catch (err) {
      toast.error(errorText(err, 'Không từ chối được.'))
      if (err instanceof BulkReviewError && err.processed > 0) reload()
    } finally {
      setBusy(false)
    }
  }

  const filtersActive = wordSearch !== '' || batchId !== undefined || flagFilter !== 'ALL' || sourceCode !== ''

  return (
    <div className="sm-page">
      {batch && (
        <section className={`vr-sample${batch.manualReviewedCount >= batch.requiredSampleCount ? ' vr-sample--done' : ''}`} aria-live="polite">
          <strong>{batch.fileName}</strong>
          <span>Đã duyệt tay {batch.manualReviewedCount}/{batch.requiredSampleCount} từ mẫu</span>
          <span>{batch.manualReviewedCount >= batch.requiredSampleCount ? 'Có thể duyệt hàng loạt các từ không cảnh báo.' : 'Duyệt hoặc từ chối từng từ để mở duyệt hàng loạt.'}</span>
        </section>
      )}

      <section className="sm-card sm-list-card">
        <div className="sm-list-toolbar vocab-toolbar">
          <div className="sm-toolbar-filters">
            <label className="sm-search-wrap">
              <Search size={15} />
              <input value={searchInput} onChange={event => setSearchInput(event.target.value)} placeholder="Tìm theo từ hoặc nghĩa..." aria-label="Tìm từ chờ duyệt" />
            </label>
            <select className="cm-select vocab-topic-select" value={batchId ?? ''} aria-label="Lọc theo đợt nhập" onChange={event => { setBatchId(event.target.value ? Number(event.target.value) : undefined); setPage(0); setSelected(new Map()) }}>
              <option value="">Mọi đợt nhập</option>
              {batches.map(item => <option key={item.id} value={item.id}>#{item.id} · {item.fileName}</option>)}
            </select>
            <select className="cm-select" value={sourceCode} aria-label="Lọc theo nguồn dữ liệu" onChange={event => { setSourceCode(event.target.value); setPage(0); setSelected(new Map()) }}>
              <option value="">Mọi nguồn dữ liệu</option>
              {Object.entries(SOURCE_CODE_SHORT).map(([code, label]) => <option key={code} value={code}>{label}</option>)}
            </select>
            <select className="cm-select" value={flagFilter} aria-label="Lọc theo cảnh báo" onChange={event => { setFlagFilter(event.target.value as FlagFilter); setPage(0); setSelected(new Map()) }}>
              <option value="ALL">Mọi mức cảnh báo</option>
              <option value="FLAGGED">Có cảnh báo</option>
              <option value="CLEAN">Không cảnh báo</option>
            </select>
          </div>
          <div className="sm-list-actions">
            <Button variant="primary" icon={<Play size={15} />} disabled={loading || words.length === 0} onClick={() => void openDetail(words[0])}>Bắt đầu duyệt</Button>
            <Button variant="outline" size="icon" title="Làm mới" aria-label="Làm mới danh sách chờ duyệt" disabled={loading} onClick={reload}>
              <RefreshCw size={15} className={loading ? 'cm-spin' : ''} />
            </Button>
          </div>
        </div>

        {(selected.size > 0 || selectingAll) && (
          <div className="vr-bulk-bar" role="region" aria-label="Thao tác hàng loạt">
            <span>{selectingAll ? 'Đang chọn tất cả từ khớp bộ lọc…' : everyMatchSelected ? `Đã chọn tất cả ${totalElements} từ` : `Đã chọn ${selected.size} từ trong ${totalElements}`}</span>
            {!everyMatchSelected && !selectingAll && allSelected && totalElements > words.length && (
              <Button variant="outline" disabled={busy} onClick={() => void selectEveryMatch()}>Chọn tất cả {totalElements} từ khớp bộ lọc</Button>
            )}
            <Button variant="ghost" disabled={busy} onClick={() => setSelected(new Map())}>Bỏ chọn</Button>
            {selectedFlaggedCount > 0 && <em>{selectedFlaggedCount} từ có cảnh báo; cảnh báo vẫn được giữ trên từ sau khi duyệt.</em>}
            <Button variant="danger" icon={<XCircle size={15} />} disabled={busy} onClick={() => setRejectTarget({ label: `${selected.size} từ`, ids: selectedIds })}>Từ chối</Button>
            <Button variant="primary" icon={<CheckCircle2 size={15} />} disabled={busy} onClick={() => setBulkApproveOpen(true)}>Duyệt {selected.size} từ</Button>
          </div>
        )}

        <ScrollArea direction="horizontal" className="sm-table-wrap">
          <table className="sm-table sm-student-table">
            <thead>
              <tr>
                <th className="vr-col-check">
                  <input type="checkbox" aria-label="Chọn tất cả trên trang" checked={allSelected} disabled={loading || selectingAll || words.length === 0}
                    onChange={togglePage} />
                </th>
                <th>Từ vựng</th>
                <th>Trình độ</th>
                <th>Nghĩa tiếng Việt</th>
                <th>Cảnh báo</th>
                <th>Nguồn dữ liệu</th>
                <th className="sm-col-actions">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? Array.from({ length: 5 }, (_, index) => (
                <tr key={index} className="cm-skeleton-row">
                  <td /><td><span className="cm-sk cm-sk-text" /></td><td><span className="cm-sk cm-sk-badge" /></td>
                  <td><span className="cm-sk cm-sk-text" /></td><td><span className="cm-sk cm-sk-badge" /></td>
                  <td><span className="cm-sk cm-sk-teacher" /></td><td><span className="cm-sk cm-sk-actions" /></td>
                </tr>
              )) : words.length === 0 ? (
                <tr><td colSpan={7}><div className="sm-empty"><EmptyIllustration />
                  <strong>{filtersActive ? 'Không có từ phù hợp' : 'Không còn từ nào chờ duyệt'}</strong>
                  <span>{filtersActive ? 'Thử đổi từ khóa hoặc bộ lọc.' : 'Từ được gửi duyệt hoặc nhập từ nguồn mở sẽ xuất hiện ở đây.'}</span>
                </div></td></tr>
              ) : words.map(word => (
                <tr key={word.id} className="sm-row">
                  <td className="vr-col-check">
                    <input type="checkbox" aria-label={`Chọn ${word.word}`} checked={selected.has(word.id)} onChange={() => toggle(word)} />
                  </td>
                  <td>
                    <div className="vocab-word-cell">
                      <button type="button" className="vocab-word-text vocab-word-link" onClick={() => void openDetail(word)}>{word.word}</button>
                      <span className="vocab-word-ipa">{word.ipaTranscription || '—'}{word.partsOfSpeech?.length ? ` · ${formatPartsOfSpeech(word.partsOfSpeech)}` : ''}</span>
                    </div>
                  </td>
                  <td>{word.cefrLevel ? <span className="cm-level">{word.cefrLevel}</span> : <span className="cm-level cm-level--none">—</span>}</td>
                  <td><span className="vocab-def-truncate" title={word.definitionVi}>{word.definitionVi}</span></td>
                  <td><QualityFlagChips flags={word.qualityFlags} /></td>
                  <td>
                    <AttributionSummary vocabulary={word} />
                  </td>
                  <td>
                    <div className="sm-actions-wrap">
                      <Button variant="ghost" size="icon" className="app-btn--sm" title="Xem và duyệt" aria-label={`Xem và duyệt ${word.word}`} onClick={() => void openDetail(word)}><Eye size={16} /></Button>
                      <Button variant="ghost" size="icon" className="app-btn--sm" title="Duyệt" aria-label={`Duyệt ${word.word}`} disabled={busy} onClick={() => void approve(word)}><CheckCircle2 size={16} /></Button>
                      <Button variant="ghost" size="icon" className="app-btn--sm cc-danger-button" title="Từ chối" aria-label={`Từ chối ${word.word}`} disabled={busy} onClick={() => setRejectTarget({ label: `"${word.word}"`, ids: [word.id] })}><XCircle size={16} /></Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollArea>

        {totalElements > 0 && (
          <Pagination page={page} size={size} totalPages={totalPages} totalElements={totalElements} itemName="từ" loading={loading} onPageChange={setPage} onSizeChange={setSize} />
        )}
      </section>

      <VocabularyReviewDetailModal vocabulary={viewing} loading={viewLoading} busy={busy} topics={topics} sources={sources}
        onPlay={playAudio} onApprove={word => void approve(word)} onClose={() => setViewing(null)}
        onReject={word => setRejectTarget({ label: `"${word.word}"`, ids: [word.id] })}
        position={viewingIndex >= 0 ? { index: viewingIndex, total: words.length } : undefined}
        onPrevious={viewingIndex > 0 ? () => step(-1) : undefined}
        onNext={viewingIndex >= 0 && viewingIndex < words.length - 1 ? () => step(1) : undefined}
        shortcutsEnabled={!rejectTarget && !bulkApproveOpen} />

      <VocabularyRejectModal target={rejectTarget?.label ?? null} busy={busy} onConfirm={reason => void reject(reason)} onCancel={() => setRejectTarget(null)} />

      <ConfirmDeleteModal
        isOpen={bulkApproveOpen}
        title="Duyệt hàng loạt"
        tone="warning"
        itemName={`${selected.size} từ`}
        message={<>Xuất bản <strong>{selected.size} từ</strong> đã chọn cho học viên?</>}
        note={selectedFlaggedCount > 0 ? `${selectedFlaggedCount} từ trong số này có cảnh báo (ví dụ nội dung do AI viết). Từ đã xuất bản vẫn có thể ẩn lại sau.` : 'Từ đã xuất bản vẫn có thể ẩn lại sau.'}
        isDeleting={busy}
        confirmLabel="Duyệt & xuất bản"
        loadingLabel="Đang duyệt..."
        confirmIcon={<ClipboardCheck size={16} />}
        onConfirm={() => void bulkApprove()}
        onCancel={() => setBulkApproveOpen(false)}
      />
    </div>
  )
}
