import { useEffect } from 'react'
import { CheckCircle2, ChevronLeft, ChevronRight, ExternalLink, X, XCircle } from 'lucide-react'
import Button from '../common/Button'
import VocabularyDetailView from './VocabularyDetailView'
import QualityFlagChips from './QualityFlagChips'
import { SOURCE_LABEL } from './vocabularyReviewLabels'
import { formatPartsOfSpeech } from './partOfSpeechLabels'
import type { ContentSource, Topic, Vocabulary } from '../../types'
import { formatDateTime } from '../../utils/format'

const ATTRIBUTION_FIELD_LABEL: Record<string, string> = {
  word: 'Từ & trình độ',
  cefrLevel: 'Trình độ CEFR',
  ipaTranscription: 'Phiên âm IPA',
  definitionVi: 'Nghĩa tiếng Việt',
  partOfSpeech: 'Loại từ',
  exampleSentences: 'Câu ví dụ',
  exampleTranslations: 'Bản dịch câu ví dụ',
  collocations: 'Cụm từ đi kèm',
  topicId: 'Chủ đề',
  audio: 'Phát âm',
  imageUrl: 'Ảnh minh hoạ',
  cefrLevelVerified: 'Trình độ CEFR (đã đối chiếu)',
  ipaTranscriptionVerified: 'Phiên âm IPA (đã đối chiếu)',
}

interface Props {
  vocabulary: Vocabulary | null
  loading: boolean
  busy: boolean
  topics: Topic[]
  sources: ContentSource[]
  onPlay: (url?: string | null) => void
  onApprove: (vocabulary: Vocabulary) => void
  onReject: (vocabulary: Vocabulary) => void
  onClose: () => void
  position?: { index: number; total: number }
  onPrevious?: () => void
  onNext?: () => void
  shortcutsEnabled?: boolean
}

const isTypingTarget = (target: EventTarget | null) =>
  target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))

export default function VocabularyReviewDetailModal({ vocabulary, loading, busy, topics, sources, onPlay, onApprove, onReject, onClose, position, onPrevious, onNext, shortcutsEnabled = true }: Props) {
  const pending = vocabulary?.status === 'PENDING_REVIEW'
  // Approving before the full record has loaded would skip the review, so every approve path waits for it.
  const canDecide = Boolean(vocabulary) && pending && !loading && !busy

  useEffect(() => {
    if (!vocabulary || busy) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (!shortcutsEnabled) return
      if (event.key === 'Escape') { onClose(); return }
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || isTypingTarget(event.target)) return
      const key = event.key.toLowerCase()
      if (key === 'a' && canDecide) onApprove(vocabulary)
      else if (key === 'r' && canDecide) onReject(vocabulary)
      else if (key === 'arrowright') onNext?.()
      else if (key === 'arrowleft') onPrevious?.()
      else if (key === '1') onPlay(vocabulary.audioUsUrl)
      else if (key === '2') onPlay(vocabulary.audioUkUrl)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [vocabulary, busy, canDecide, shortcutsEnabled, onApprove, onReject, onClose, onNext, onPrevious, onPlay])

  if (!vocabulary) return null
  const attribution = Object.entries(vocabulary.attribution ?? {})
  const lastEditor = vocabulary.updatedBy ?? vocabulary.createdBy

  return (
    <div className="tm-overlay" role="dialog" aria-modal="true" aria-labelledby="vr-detail-title"
      onMouseDown={event => { if (event.target === event.currentTarget && !busy) onClose() }}>
      <div className="tm-modal tm-modal-lg ai-vocab-modal">
        <div className="tm-modal-header">
          <div className="tm-modal-title-row">
            <h2 id="vr-detail-title" className="tm-modal-title">Duyệt từ vựng</h2>
            {position && <span className="vr-position">Từ {position.index + 1}/{position.total}</span>}
          </div>
          <button type="button" className="tm-icon-btn" aria-label="Đóng" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="tm-modal-body ai-vocab-body vf-canvas">
          {loading && <p className="ai-vr-missing">Đang tải đầy đủ thông tin…</p>}
          <section className="vr-flagbar" aria-label="Cảnh báo">
            <QualityFlagChips flags={vocabulary.qualityFlags} detailed />
            {vocabulary.reviewNote && <p className="vr-review-note">Ghi chú duyệt: {vocabulary.reviewNote}</p>}
          </section>
          <VocabularyDetailView vocabulary={vocabulary} topics={topics} onPlay={onPlay} />
          <details className="vr-provenance">
            <summary>
              Nguồn gốc dữ liệu · {vocabulary.source ? SOURCE_LABEL[vocabulary.source] : '—'} · sửa cuối bởi {lastEditor?.fullName || '—'}
            </summary>
            <dl className="vr-provenance-grid">
              <div><dt>Nguồn tạo</dt><dd>{vocabulary.source ? SOURCE_LABEL[vocabulary.source] : '—'}</dd></div>
              <div><dt>Loại từ</dt><dd>{formatPartsOfSpeech(vocabulary.partsOfSpeech)}</dd></div>
              <div><dt>Người sửa cuối</dt><dd>{lastEditor?.fullName || '—'}</dd></div>
              <div><dt>Tạo lúc</dt><dd>{formatDateTime(vocabulary.createdAt)}</dd></div>
            </dl>
            {attribution.length > 0 && (
              <ul className="vr-attribution">
                {attribution.map(([field, code]) => {
                  const source = sources.find(item => item.code === code)
                  return (
                    <li key={field}>
                      <span>{ATTRIBUTION_FIELD_LABEL[field] ?? field}</span>
                      {source?.url ? (
                        <a href={source.url} target="_blank" rel="noreferrer">{source.name}<ExternalLink size={11} /></a>
                      ) : <strong>{source?.name ?? code}</strong>}
                      {source?.license && <em>{source.license}</em>}
                    </li>
                  )
                })}
              </ul>
            )}
          </details>
        </div>
        <div className="modal-actions vr-actions">
          <p className="vr-shortcuts" aria-label="Phím tắt">
            <kbd>A</kbd> duyệt · <kbd>R</kbd> từ chối · <kbd>←</kbd><kbd>→</kbd> chuyển · <kbd>1</kbd><kbd>2</kbd> nghe
          </p>
          {(onPrevious || onNext) && (
            <>
              <Button type="button" variant="outline" size="icon" aria-label="Từ trước" title="Từ trước (←)" disabled={busy || !onPrevious} onClick={onPrevious}><ChevronLeft size={16} /></Button>
              <Button type="button" variant="outline" size="icon" aria-label="Từ sau" title="Từ sau (→)" disabled={busy || !onNext} onClick={onNext}><ChevronRight size={16} /></Button>
            </>
          )}
          {pending && (
            <>
              <Button type="button" variant="danger" icon={<XCircle size={15} />} disabled={!canDecide} onClick={() => onReject(vocabulary)}>Từ chối</Button>
              <Button type="button" variant="primary" icon={<CheckCircle2 size={15} />} loading={busy} loadingText="Đang duyệt…" disabled={loading} onClick={() => onApprove(vocabulary)}>Duyệt & xuất bản</Button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
