import { useEffect } from 'react'
import { CheckCircle2, ExternalLink, X, XCircle } from 'lucide-react'
import Button from '../common/Button'
import VocabularyDetailView from './VocabularyDetailView'
import QualityFlagChips from './QualityFlagChips'
import { SOURCE_LABEL } from './vocabularyReviewLabels'
import type { ContentSource, Topic, Vocabulary } from '../../types'
import { formatDateTime } from '../../utils/format'

const ATTRIBUTION_FIELD_LABEL: Record<string, string> = {
  word: 'Từ & trình độ',
  cefrLevel: 'Trình độ CEFR',
  ipaTranscription: 'Phiên âm IPA',
  definitionVi: 'Nghĩa tiếng Việt',
  partOfSpeech: 'Từ loại',
  exampleSentences: 'Câu ví dụ',
  exampleTranslations: 'Bản dịch câu ví dụ',
  collocations: 'Cụm từ đi kèm',
  topicId: 'Chủ đề',
  audio: 'Phát âm',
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
}

export default function VocabularyReviewDetailModal({ vocabulary, loading, busy, topics, sources, onPlay, onApprove, onReject, onClose }: Props) {
  useEffect(() => {
    if (!vocabulary || busy) return
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [vocabulary, busy, onClose])

  if (!vocabulary) return null
  const attribution = Object.entries(vocabulary.attribution ?? {})
  const lastEditor = vocabulary.updatedBy ?? vocabulary.createdBy
  const pending = vocabulary.status === 'PENDING_REVIEW'

  return (
    <div className="tm-overlay" role="dialog" aria-modal="true" aria-labelledby="vr-detail-title"
      onMouseDown={event => { if (event.target === event.currentTarget && !busy) onClose() }}>
      <div className="tm-modal tm-modal-lg ai-vocab-modal">
        <div className="tm-modal-header">
          <div className="tm-modal-title-row">
            <h2 id="vr-detail-title" className="tm-modal-title">Duyệt từ vựng</h2>
          </div>
          <button type="button" className="tm-icon-btn" aria-label="Đóng" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="tm-modal-body ai-vocab-body vf-canvas">
          {loading && <p className="ai-vr-missing">Đang tải đầy đủ thông tin…</p>}
          <section className="vr-provenance" aria-label="Nguồn gốc dữ liệu">
            <dl className="vr-provenance-grid">
              <div><dt>Nguồn tạo</dt><dd>{vocabulary.source ? SOURCE_LABEL[vocabulary.source] : '—'}</dd></div>
              <div><dt>Từ loại</dt><dd>{vocabulary.partOfSpeech || '—'}</dd></div>
              <div><dt>Người sửa cuối</dt><dd>{lastEditor?.fullName || '—'}</dd></div>
              <div><dt>Tạo lúc</dt><dd>{formatDateTime(vocabulary.createdAt)}</dd></div>
            </dl>
            <QualityFlagChips flags={vocabulary.qualityFlags} detailed />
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
            {vocabulary.reviewNote && <p className="vr-review-note">Ghi chú duyệt: {vocabulary.reviewNote}</p>}
          </section>
          <VocabularyDetailView vocabulary={vocabulary} topics={topics} onPlay={onPlay} />
        </div>
        <div className="modal-actions">
          <Button type="button" variant="secondary" disabled={busy} onClick={onClose}>Đóng</Button>
          {pending && (
            <>
              <Button type="button" variant="danger" icon={<XCircle size={15} />} disabled={busy} onClick={() => onReject(vocabulary)}>Từ chối</Button>
              <Button type="button" variant="primary" icon={<CheckCircle2 size={15} />} loading={busy} loadingText="Đang duyệt…" onClick={() => onApprove(vocabulary)}>Duyệt & xuất bản</Button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
