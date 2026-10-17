import React from 'react'
import { Eye, FileCheck, RefreshCw } from 'lucide-react'
import Button from '../common/Button'
import Pagination from '../common/Pagination'
import ScrollArea from '../common/ScrollArea'
import type { SpeakingReportSummary } from '../../types'

interface SpeakingSessionReportsTableProps {
  reports: SpeakingReportSummary[]
  loading: boolean
  page: number
  size: number
  totalPages: number
  totalElements: number
  onPageChange: (newPage: number) => void
  onSizeChange: (newSize: number) => void
  onViewReport: (sessionId: number) => void
}

function formatSessionDate(dateStr?: string | null): string {
  if (!dateStr) return '—'
  try {
    const d = new Date(dateStr)
    return d.toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return dateStr
  }
}

export const SpeakingSessionReportsTable: React.FC<SpeakingSessionReportsTableProps> = ({
  reports,
  loading,
  page,
  size,
  totalPages,
  totalElements,
  onPageChange,
  onSizeChange,
  onViewReport,
}) => {
  return (
    <>
      <ScrollArea direction="horizontal" className="sm-table-wrap">
        <table className="sm-table sm-student-table sm-speaking-table" style={{ tableLayout: 'fixed', width: '100%' }}>
          <colgroup>
            <col style={{ width: '28%' }} />
            <col style={{ width: '18%' }} />
            <col style={{ width: '11%' }} />
            <col style={{ width: '11%' }} />
            <col style={{ width: '11%' }} />
            <col style={{ width: '13%' }} />
            <col style={{ width: '60px' }} />
          </colgroup>
          <thead>
            <tr>
              <th>Mã phiên & Kịch bản</th>
              <th>Thời gian hoàn thành</th>
              <th style={{ textAlign: 'center' }}>Lưu loát</th>
              <th style={{ textAlign: 'center' }}>Nhiệm vụ</th>
              <th style={{ textAlign: 'center' }}>Ngữ điệu</th>
              <th style={{ textAlign: 'center' }}>XP / Gợi ý</th>
              <th className="sm-col-actions">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 4 }, (_, idx) => (
                <tr key={idx} className="cm-skeleton-row">
                  <td><span className="cm-sk cm-sk-text" /></td>
                  <td><span className="cm-sk cm-sk-date" /></td>
                  <td><span className="cm-sk cm-sk-badge" /></td>
                  <td><span className="cm-sk cm-sk-badge" /></td>
                  <td><span className="cm-sk cm-sk-badge" /></td>
                  <td><span className="cm-sk cm-sk-badge" /></td>
                  <td><span className="cm-sk cm-sk-actions" /></td>
                </tr>
              ))
            ) : reports.length === 0 ? (
              <tr>
                <td colSpan={7}>
                  <div className="sm-empty">
                    <FileCheck size={32} />
                    <strong>Chưa có phiên luyện nói nào hoàn thành</strong>
                    <span>
                      Khi học viên hoàn thành các buổi đàm thoại, dữ liệu điểm số và file ghi âm sẽ hiển thị tại đây để bạn chấm và đánh giá.
                    </span>
                  </div>
                </td>
              </tr>
            ) : (
              reports.map((rp) => (
                <tr key={rp.sessionId} className="sm-row">
                  <td>
                    <div className="sm-scenario-cell">
                      <span className="cm-course-tile" style={{ background: '#f1f5f9', color: '#475569', boxShadow: 'none' }}>
                        #{rp.sessionId}
                      </span>
                      <div className="sm-scenario-meta">
                        <strong title={rp.scenarioTitleVi || 'Kịch bản'}>
                          {rp.scenarioTitleVi || `Kịch bản #${rp.scenarioId}`}
                        </strong>
                        <span title={rp.scenarioTitleEn || ''}>
                          {rp.cefrLevel ? `CEFR ${rp.cefrLevel}` : ''} {rp.scenarioTitleEn ? `· ${rp.scenarioTitleEn}` : ''}
                        </span>
                      </div>
                    </div>
                  </td>

                  <td>
                    <span style={{ fontSize: '13px', color: '#475569' }}>
                      {formatSessionDate(rp.endedAt || rp.startedAt)}
                    </span>
                  </td>

                  <td style={{ textAlign: 'center' }}>
                    <span className="sm-score-num" style={{ color: rp.fluencyScore && rp.fluencyScore >= 80 ? 'var(--ok)' : undefined }}>
                      {rp.fluencyScore !== null && rp.fluencyScore !== undefined ? `${rp.fluencyScore}/100` : '—'}
                    </span>
                  </td>

                  <td style={{ textAlign: 'center' }}>
                    <span className="sm-score-num" style={{ color: rp.taskCompletionScore && rp.taskCompletionScore >= 80 ? 'var(--ok)' : undefined }}>
                      {rp.taskCompletionScore !== null && rp.taskCompletionScore !== undefined ? `${rp.taskCompletionScore}/100` : '—'}
                    </span>
                  </td>

                  <td style={{ textAlign: 'center' }}>
                    <span className="sm-score-num" style={{ color: rp.intonationScore && rp.intonationScore >= 80 ? 'var(--ok)' : undefined }}>
                      {rp.intonationScore !== null && rp.intonationScore !== undefined ? `${rp.intonationScore}/100` : '—'}
                    </span>
                  </td>

                  <td style={{ textAlign: 'center' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', fontSize: '12px', color: '#64748b' }}>
                      <strong style={{ color: 'var(--brand)' }}>+{rp.xpEarned ?? 0} XP</strong>
                      <span>{rp.hintUsedCount ?? 0} gợi ý</span>
                    </div>
                  </td>

                  <td className="sm-col-actions">
                    <div className="sm-scenario-actions">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="sm-scenario-action-btn"
                        title="Xem chi tiết báo cáo & nghe âm thanh"
                        aria-label="Xem chi tiết báo cáo"
                        onClick={() => onViewReport(rp.sessionId)}
                      >
                        <Eye size={15} />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </ScrollArea>

      {!loading && totalElements > 0 && (
        <Pagination
          page={page}
          totalPages={totalPages}
          totalElements={totalElements}
          itemName="phiên"
          loading={loading}
          size={size}
          onPageChange={onPageChange}
          onSizeChange={onSizeChange}
        />
      )}
    </>
  )
}
