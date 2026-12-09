import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import Button from '../common/Button'
import Pagination from '../common/Pagination'
import ScrollArea from '../common/ScrollArea'
import EmptyIllustration from '../common/EmptyIllustration'
import { IMPORT_ITEM_STATUS_LABEL } from './vocabularyReviewLabels'
import { vocabularyImportService } from '../../services/vocabularyImportService'
import { toast } from '../../lib/toast'
import type { VocabularyImportBatch, VocabularyImportItem, VocabularyImportItemStatus } from '../../types'

const STATUS_FILTERS: VocabularyImportItemStatus[] = ['FAILED', 'INVALID', 'SKIPPED', 'CREATED', 'PENDING']
const PAGE_SIZE = 50

interface Props {
  batch: VocabularyImportBatch | null
  onClose: () => void
}

export default function VocabularyImportItemsModal({ batch, onClose }: Props) {
  const [status, setStatus] = useState<VocabularyImportItemStatus | ''>('')
  const [page, setPage] = useState(0)
  const [items, setItems] = useState<VocabularyImportItem[]>([])
  const [totalPages, setTotalPages] = useState(1)
  const [totalElements, setTotalElements] = useState(0)
  const [loading, setLoading] = useState(false)
  const batchId = batch?.id

  useEffect(() => { setStatus(''); setPage(0) }, [batchId])

  useEffect(() => {
    if (batchId === undefined) return
    let cancelled = false
    setLoading(true)
    vocabularyImportService.items(batchId, { status: status || undefined, page, size: PAGE_SIZE })
      .then(res => {
        if (cancelled) return
        setItems(res.content)
        setTotalPages(res.totalPages)
        setTotalElements(res.totalElements)
      })
      .catch(err => { if (!cancelled) toast.error(err instanceof Error ? err.message : 'Không tải được báo cáo đợt nhập.') })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [batchId, status, page])

  useEffect(() => {
    if (!batch) return
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [batch, onClose])

  if (!batch) return null

  return (
    <div className="tm-overlay" role="dialog" aria-modal="true" aria-labelledby="vi-items-title"
      onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}>
      <div className="tm-modal tm-modal-lg">
        <div className="tm-modal-header">
          <div className="tm-modal-title-row">
            <h2 id="vi-items-title" className="tm-modal-title">Báo cáo đợt nhập #{batch.id} · {batch.fileName}</h2>
          </div>
          <button type="button" className="tm-icon-btn" aria-label="Đóng" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="tm-modal-body">
          <div className="vi-item-filters" role="radiogroup" aria-label="Lọc theo kết quả">
            <button type="button" role="radio" aria-checked={status === ''} className={`vi-chip${status === '' ? ' vi-chip--active' : ''}`}
              onClick={() => { setStatus(''); setPage(0) }}>Tất cả</button>
            {STATUS_FILTERS.map(value => (
              <button key={value} type="button" role="radio" aria-checked={status === value}
                className={`vi-chip vi-chip--${value.toLowerCase()}${status === value ? ' vi-chip--active' : ''}`}
                onClick={() => { setStatus(value); setPage(0) }}>
                {IMPORT_ITEM_STATUS_LABEL[value]}
              </button>
            ))}
          </div>
          <ScrollArea direction="horizontal" className="sm-table-wrap">
            <table className="sm-table">
              <thead>
                <tr><th>Dòng</th><th>Từ</th><th>Kết quả</th><th>Chi tiết</th></tr>
              </thead>
              <tbody>
                {loading ? Array.from({ length: 4 }, (_, index) => (
                  <tr key={index} className="cm-skeleton-row">
                    <td><span className="cm-sk cm-sk-badge" /></td><td><span className="cm-sk cm-sk-text" /></td>
                    <td><span className="cm-sk cm-sk-badge" /></td><td><span className="cm-sk cm-sk-text" /></td>
                  </tr>
                )) : items.length === 0 ? (
                  <tr><td colSpan={4}><div className="sm-empty"><EmptyIllustration /><strong>Không có dòng nào</strong><span>Thử chọn kết quả khác.</span></div></td></tr>
                ) : items.map(item => (
                  <tr key={item.id}>
                    <td>{item.lineNo}</td>
                    <td><strong>{item.word}</strong></td>
                    <td><span className={`vi-chip vi-chip--${item.status.toLowerCase()}`}>{IMPORT_ITEM_STATUS_LABEL[item.status]}</span></td>
                    <td className="vi-item-error">{item.error || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </ScrollArea>
          {totalElements > PAGE_SIZE && (
            <Pagination page={page} size={PAGE_SIZE} totalPages={totalPages} totalElements={totalElements} itemName="dòng" loading={loading} onPageChange={setPage} />
          )}
        </div>
        <div className="modal-actions">
          <Button type="button" variant="secondary" onClick={onClose}>Đóng</Button>
        </div>
      </div>
    </div>
  )
}
