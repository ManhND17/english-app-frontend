import { ChangeEvent, useCallback, useEffect, useRef, useState } from 'react'
import { FileText, FileUp, RefreshCw, RotateCcw } from 'lucide-react'
import Button from '../components/common/Button'
import Pagination from '../components/common/Pagination'
import ScrollArea from '../components/common/ScrollArea'
import EmptyIllustration from '../components/common/EmptyIllustration'
import ContentSourceList from '../components/content/ContentSourceList'
import VocabularyImportItemsModal from '../components/vocabulary/VocabularyImportItemsModal'
import { contentSourceService } from '../services/contentSourceService'
import { vocabularyImportService } from '../services/vocabularyImportService'
import { toast } from '../lib/toast'
import { formatDateTime } from '../utils/format'
import type { ContentSource, VocabularyImportBatch } from '../types'

const PAGE_SIZE = 10
/** Milliseconds between progress refreshes while a batch is still generating audio. */
const POLL_INTERVAL_MS = 3000

const errorText = (err: unknown, fallback: string) => err instanceof Error ? err.message : fallback

function progressPercent(batch: VocabularyImportBatch) {
  if (batch.totalCount === 0) return 100
  return Math.round(((batch.totalCount - batch.pendingCount) / batch.totalCount) * 100)
}

export default function VocabularyImportPage() {
  const [batches, setBatches] = useState<VocabularyImportBatch[]>([])
  const [sources, setSources] = useState<ContentSource[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [totalElements, setTotalElements] = useState(0)
  const [uploading, setUploading] = useState(false)
  const [retryingId, setRetryingId] = useState<number | null>(null)
  const [viewing, setViewing] = useState<VocabularyImportBatch | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const requestSeq = useRef(0)

  const load = useCallback(async (quiet = false) => {
    const seq = ++requestSeq.current
    if (!quiet) setLoading(true)
    try {
      const res = await vocabularyImportService.list(page, PAGE_SIZE)
      if (seq !== requestSeq.current) return
      setBatches(res.content)
      setTotalPages(res.totalPages)
      setTotalElements(res.totalElements)
    } catch (err) {
      if (seq === requestSeq.current && !quiet) toast.error(errorText(err, 'Không tải được danh sách đợt nhập.'))
    } finally {
      if (seq === requestSeq.current) setLoading(false)
    }
  }, [page])

  useEffect(() => { void load() }, [load])

  useEffect(() => {
    contentSourceService.list().then(setSources).catch(() => setSources([]))
  }, [])

  const anyProcessing = batches.some(batch => batch.processing)
  useEffect(() => {
    if (!anyProcessing) return
    const timer = window.setInterval(() => void load(true), POLL_INTERVAL_MS)
    return () => window.clearInterval(timer)
  }, [anyProcessing, load])

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!file.name.toLowerCase().endsWith('.jsonl')) { toast.error('Chỉ nhận tệp .jsonl xuất từ công cụ vocab-pipeline.'); return }
    setUploading(true)
    try {
      const batch = await vocabularyImportService.upload(file)
      toast.success(`Đã nhận ${batch.totalCount} dòng; ${batch.invalidCount + batch.skippedCount} dòng bị loại ngay. Đang tạo phát âm trong nền.`)
      setPage(0)
      void load()
    } catch (err) {
      toast.error(errorText(err, 'Không tải lên được tệp.'))
    } finally {
      setUploading(false)
    }
  }

  async function retry(batch: VocabularyImportBatch) {
    setRetryingId(batch.id)
    try {
      await vocabularyImportService.retry(batch.id)
      toast.success(`Đang chạy lại các dòng lỗi của đợt #${batch.id}.`)
      void load(true)
    } catch (err) {
      toast.error(errorText(err, 'Không chạy lại được đợt nhập.'))
    } finally {
      setRetryingId(null)
    }
  }

  return (
    <div className="sm-page">
      <section className="sm-card vi-upload">
        <div className="vi-upload-text">
          <h2>Nhập từ vựng từ nguồn dữ liệu mở</h2>
          <p>
            Tải lên tệp <code>bundle.jsonl</code> do công cụ <code>tools/vocab-pipeline</code> tạo ra. Mỗi dòng hợp lệ được tạo
            phát âm US/UK rồi lưu ở trạng thái <strong>Chờ duyệt</strong>; không từ nào đến tay học viên trước khi được duyệt.
          </p>
        </div>
        <input ref={fileInput} type="file" accept=".jsonl" className="vi-file-input" onChange={event => void handleFile(event)} aria-label="Chọn tệp .jsonl" />
        <Button variant="primary" icon={<FileUp size={16} />} loading={uploading} loadingText="Đang tải lên..." onClick={() => fileInput.current?.click()}>
          Tải tệp .jsonl
        </Button>
      </section>

      <section className="sm-card sm-list-card">
        <div className="sm-list-toolbar">
          <h3 className="vi-section-title">Các đợt nhập</h3>
          <div className="sm-list-actions">
            <Button variant="outline" size="icon" title="Làm mới" aria-label="Làm mới danh sách đợt nhập" disabled={loading} onClick={() => void load()}>
              <RefreshCw size={15} className={loading ? 'cm-spin' : ''} />
            </Button>
          </div>
        </div>
        <ScrollArea direction="horizontal" className="sm-table-wrap">
          <table className="sm-table">
            <thead>
              <tr>
                <th>Đợt</th>
                <th>Tiến độ</th>
                <th>Kết quả</th>
                <th>Mẫu duyệt tay</th>
                <th>Người nhập</th>
                <th className="sm-col-actions">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? Array.from({ length: 3 }, (_, index) => (
                <tr key={index} className="cm-skeleton-row">
                  <td><span className="cm-sk cm-sk-text" /></td><td><span className="cm-sk cm-sk-text" /></td>
                  <td><span className="cm-sk cm-sk-text" /></td><td><span className="cm-sk cm-sk-badge" /></td>
                  <td><span className="cm-sk cm-sk-teacher" /></td><td><span className="cm-sk cm-sk-actions" /></td>
                </tr>
              )) : batches.length === 0 ? (
                <tr><td colSpan={6}><div className="sm-empty"><EmptyIllustration />
                  <strong>Chưa có đợt nhập nào</strong>
                  <span>Chạy vocab-pipeline rồi tải tệp bundle.jsonl lên để bắt đầu.</span>
                </div></td></tr>
              ) : batches.map(batch => {
                const percent = progressPercent(batch)
                const canRetry = !batch.processing && (batch.failedCount > 0 || batch.pendingCount > 0)
                return (
                  <tr key={batch.id} className="sm-row">
                    <td>
                      <div className="vr-origin">
                        <span>#{batch.id} · {batch.fileName}</span>
                        <small>{formatDateTime(batch.createdAt)}</small>
                      </div>
                    </td>
                    <td>
                      <div className="vi-progress" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label={`Tiến độ đợt ${batch.id}`}>
                        <div className="vi-progress-track"><div className={`vi-progress-fill${batch.processing ? ' vi-progress-fill--running' : ''}`} style={{ width: `${percent}%` }} /></div>
                        <small>{batch.processing ? `Đang xử lý ${percent}%` : batch.pendingCount > 0 ? `Tạm dừng ${percent}%` : 'Hoàn tất'}</small>
                      </div>
                    </td>
                    <td>
                      <div className="vi-counts">
                        <span className="vi-chip vi-chip--created">{batch.createdCount} tạo</span>
                        {batch.skippedCount > 0 && <span className="vi-chip vi-chip--skipped">{batch.skippedCount} bỏ qua</span>}
                        {batch.failedCount > 0 && <span className="vi-chip vi-chip--failed">{batch.failedCount} lỗi dịch vụ</span>}
                        {batch.invalidCount > 0 && <span className="vi-chip vi-chip--invalid">{batch.invalidCount} sai dữ liệu</span>}
                      </div>
                    </td>
                    <td>
                      <span className={`vi-chip${batch.manualReviewedCount >= batch.requiredSampleCount ? ' vi-chip--created' : ''}`}>
                        {batch.manualReviewedCount}/{batch.requiredSampleCount}
                      </span>
                    </td>
                    <td>{batch.createdByName || '—'}</td>
                    <td>
                      <div className="sm-actions-wrap">
                        <Button variant="ghost" size="icon" className="app-btn--sm" title="Xem báo cáo từng dòng" aria-label={`Xem báo cáo đợt ${batch.id}`} onClick={() => setViewing(batch)}><FileText size={16} /></Button>
                        {canRetry && (
                          <Button variant="ghost" size="icon" className="app-btn--sm" title="Chạy lại dòng lỗi" aria-label={`Chạy lại đợt ${batch.id}`}
                            disabled={retryingId === batch.id} onClick={() => void retry(batch)}><RotateCcw size={16} /></Button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </ScrollArea>
        {totalElements > PAGE_SIZE && (
          <Pagination page={page} size={PAGE_SIZE} totalPages={totalPages} totalElements={totalElements} itemName="đợt" loading={loading} onPageChange={setPage} />
        )}
      </section>

      <section className="sm-card vi-sources" aria-labelledby="vi-sources-title">
        <h3 id="vi-sources-title" className="vi-section-title">Nguồn dữ liệu & giấy phép</h3>
        <ContentSourceList sources={sources} />
      </section>

      <VocabularyImportItemsModal batch={viewing} onClose={() => setViewing(null)} />
    </div>
  )
}
