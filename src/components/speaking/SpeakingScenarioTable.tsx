import React from 'react'
import {
  CheckCircle,
  Eye,
  MessageSquare,
  Pencil,
  Trash2,
  XCircle,
} from 'lucide-react'
import Button from '../common/Button'
import Pagination from '../common/Pagination'
import ScrollArea from '../common/ScrollArea'
import type { CefrLevel, SpeakingScenario, Topic } from '../../types'
import { ContentScopeBadge } from '../common/ContentScopeField'

interface SpeakingScenarioTableProps {
  scenarios: SpeakingScenario[]
  loading: boolean
  page: number
  size: number
  totalPages: number
  totalElements: number
  topics: Topic[]
  togglingId: number | null
  canManage?: boolean
  /** Whether the user may edit or toggle this scenario; defaults to canManage. */
  canChange?: (scenario: SpeakingScenario) => boolean
  isCustomTab?: boolean
  onPageChange: (newPage: number) => void
  onSizeChange: (newSize: number) => void
  onToggleActive: (scenario: SpeakingScenario) => void
  onPreview: (scenario: SpeakingScenario) => void
  onEdit: (scenario: SpeakingScenario) => void
  /** Whether the user may delete this scenario; the backend still refuses one already in use (409). */
  canDelete?: (scenario: SpeakingScenario) => boolean
  onDelete: (scenario: SpeakingScenario) => void
  /** Admins only: promote a learner-created scenario to a system one. */
  onApproveCustom?: (scenario: SpeakingScenario) => void
  /** Admins only: approve or reject a scenario a teacher submitted. */
  onReview?: (scenario: SpeakingScenario, decision: 'approve' | 'reject') => void
}

const REVIEW_LABELS = {
  PENDING: { label: 'Chờ duyệt', className: 'sm-status--pending' },
  REJECTED: { label: 'Bị từ chối', className: 'sm-status--rejected' },
} as const

function scenarioInitials(scenario: SpeakingScenario): string {
  const text = (scenario.titleVi || scenario.titleEn || '?').replace(/[^\p{L}\p{N}\s]/gu, ' ').trim()
  const words = text.split(/\s+/).filter(Boolean)
  const letters = words.length > 1 ? words[0][0] + words[1][0] : (words[0] ?? '?').slice(0, 2)
  return letters.toUpperCase()
}

function personaInitials(name?: string): string {
  const clean = (name || '?').replace(/[()[\]{}]/g, ' ').trim()
  const parts = clean.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase()
  }
  return (parts[0] ?? '?').slice(0, 2).toUpperCase()
}

export const SpeakingScenarioTable: React.FC<SpeakingScenarioTableProps> = ({
  scenarios,
  loading,
  page,
  size,
  totalPages,
  totalElements,
  topics,
  togglingId,
  canManage = true,
  canChange = () => canManage,
  canDelete = () => false,
  isCustomTab = false,
  onPageChange,
  onSizeChange,
  onToggleActive,
  onPreview,
  onEdit,
  onDelete,
  onApproveCustom,
  onReview,
}) => {
  // Map topic id to topic name
  const topicMap = new Map<number, string>()
  topics.forEach((t) => topicMap.set(t.id, t.nameVi || t.nameEn || `Chủ đề #${t.id}`))

  return (
    <>
      <ScrollArea direction="horizontal" className="sm-table-wrap">
        <table className="sm-table sm-student-table sm-speaking-table" style={{ tableLayout: 'fixed', width: '100%' }}>
          <colgroup>
            <col style={{ width: '28%' }} />
            <col style={{ width: '17%' }} />
            <col style={{ width: '16%' }} />
            <col style={{ width: '24%' }} />
            <col style={{ width: '104px' }} />
            <col style={{ width: onReview ? '160px' : '104px' }} />
          </colgroup>
          <thead>
            <tr>
              <th>Kịch bản luyện nói</th>
              <th>Trình độ & Chủ đề</th>
              <th>Nhân vật giao tiếp</th>
              <th>Mục tiêu đàm thoại</th>
              <th className="sm-col-status">Trạng thái</th>
              <th className="sm-col-actions">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 4 }, (_, idx) => (
                <tr key={idx} className="cm-skeleton-row">
                  <td><span className="cm-sk cm-sk-text" /></td>
                  <td><span className="cm-sk cm-sk-badge" /></td>
                  <td><span className="cm-sk cm-sk-teacher" /></td>
                  <td><span className="cm-sk cm-sk-date" /></td>
                  <td><span className="cm-sk cm-sk-badge" /></td>
                  <td><span className="cm-sk cm-sk-actions" /></td>
                </tr>
              ))
            ) : scenarios.length === 0 ? (
              <tr>
                <td colSpan={6}>
                  <div className="sm-empty">
                    <MessageSquare size={32} />
                    <strong>
                      {isCustomTab
                        ? 'Chưa có kịch bản nào do học viên tự tạo'
                        : 'Không tìm thấy kịch bản nào phù hợp'}
                    </strong>
                    <span>
                      {isCustomTab
                        ? 'Khi học viên tạo tình huống mới trên app, danh sách sẽ hiển thị tại đây để bạn kiểm duyệt.'
                        : 'Thử thay đổi từ khóa hoặc điều chỉnh lại bộ lọc phía trên.'}
                    </span>
                  </div>
                </td>
              </tr>
            ) : (
              scenarios.map((sc) => {
                const topicName = sc.topicId ? topicMap.get(sc.topicId) : null
                const isToggling = togglingId === sc.id
                const review = !isCustomTab && sc.reviewStatus && sc.reviewStatus !== 'APPROVED'
                  ? REVIEW_LABELS[sc.reviewStatus]
                  : null

                return (
                  <tr key={sc.id} className={`sm-row${sc.isActive ? '' : ' sm-row--inactive'}`}>
                    <td>
                      <div className="sm-scenario-cell">
                        <span className="cm-course-tile" aria-hidden="true">
                          {scenarioInitials(sc)}
                        </span>
                        <div className="sm-scenario-meta">
                          <strong title={sc.titleVi}>{sc.titleVi}<ContentScopeBadge scope={sc.contentScope} /></strong>
                          <span title={sc.titleEn || sc.contextDescription}>
                            #SCN-{sc.id} · {sc.titleEn || sc.contextDescription}
                          </span>
                          {sc.createdByName && !isCustomTab && (
                            <span className="sm-scenario-author">Người tạo: {sc.createdByName}</span>
                          )}
                        </div>
                      </div>
                    </td>

                    <td>
                      <div className="sm-level-topic-cell">
                        <span className="cm-level">{sc.cefrLevel || 'A1'}</span>
                        <span className="cm-level cm-level--none sm-topic-pill" title={topicName || 'Chung'}>
                          {topicName || 'Chung'}
                        </span>
                      </div>
                    </td>

                    <td>
                      <div className="sm-persona-cell">
                        <span className="sm-avatar cm-teacher-avatar-sm" aria-hidden="true">
                          {personaInitials(sc.aiRoleName)}
                        </span>
                        <span
                          className="cm-teacher-name sm-persona-name"
                          title={sc.aiRoleName}
                        >
                          {sc.aiRoleName}
                        </span>
                      </div>
                    </td>

                    <td>
                      <div className="sm-goal-text" title={sc.goalDescription}>
                        {sc.goalDescription}
                      </div>
                    </td>

                    <td className="sm-col-status">
                      <button
                        type="button"
                        style={{
                          background: 'transparent',
                          border: 'none',
                          padding: 0,
                          cursor: canChange(sc) ? 'pointer' : 'default',
                        }}
                        onClick={() => canChange(sc) && !isToggling && onToggleActive(sc)}
                        title={
                          canChange(sc)
                            ? sc.isActive
                              ? 'Bấm để tạm ngưng kịch bản'
                              : 'Bấm để mở lại kịch bản'
                            : undefined
                        }
                      >
                        <span className={`sm-status ${sc.isActive ? 'sm-status--active' : 'sm-status--inactive'}`}>
                          <i aria-hidden="true" />
                          {sc.isActive ? 'Đang mở' : 'Tạm ngưng'}
                        </span>
                      </button>
                      {review && (
                        <span
                          className={`sm-status sm-review-status ${review.className}`}
                          title={sc.reviewStatus === 'REJECTED' && sc.reviewNote ? `Lý do: ${sc.reviewNote}` : undefined}
                        >
                          <i aria-hidden="true" />
                          {review.label}
                        </span>
                      )}
                    </td>

                    <td className="sm-col-actions">
                      <div className="sm-scenario-actions">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="sm-scenario-action-btn"
                          title="Xem trước kịch bản"
                          aria-label="Xem trước kịch bản"
                          onClick={() => onPreview(sc)}
                        >
                          <Eye size={15} />
                        </Button>
                        {canManage && (
                          <>
                            {!isCustomTab && onReview && sc.reviewStatus === 'PENDING' && (
                              <>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="sm-scenario-action-btn"
                                  style={{ color: '#16a34a' }}
                                  title="Duyệt và công bố kịch bản"
                                  aria-label="Duyệt và công bố kịch bản"
                                  onClick={() => onReview(sc, 'approve')}
                                >
                                  <CheckCircle size={14} />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="sm-scenario-action-btn sm-btn-danger"
                                  title="Từ chối kịch bản"
                                  aria-label="Từ chối kịch bản"
                                  onClick={() => onReview(sc, 'reject')}
                                >
                                  <XCircle size={14} />
                                </Button>
                              </>
                            )}
                            {isCustomTab && onApproveCustom && (
                              <Button
                                variant="ghost"
                                size="icon"
                                className="sm-scenario-action-btn"
                                style={{ color: '#16a34a' }}
                                title="Phê duyệt thành kịch bản hệ thống"
                                aria-label="Phê duyệt thành kịch bản hệ thống"
                                onClick={() => onApproveCustom(sc)}
                              >
                                <CheckCircle size={14} />
                              </Button>
                            )}
                            {canChange(sc) && (
                              <Button
                                variant="ghost"
                                size="icon"
                                className="sm-scenario-action-btn"
                                title="Chỉnh sửa"
                                aria-label="Chỉnh sửa"
                                onClick={() => onEdit(sc)}
                              >
                                <Pencil size={14} />
                              </Button>
                            )}
                            {canDelete(sc) && (
                              <Button
                                variant="ghost"
                                size="icon"
                                className="sm-scenario-action-btn sm-btn-danger"
                                title="Xóa kịch bản"
                                aria-label="Xóa kịch bản"
                                onClick={() => onDelete(sc)}
                              >
                                <Trash2 size={14} />
                              </Button>
                            )}
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </ScrollArea>

      {!loading && totalElements > 0 && (
        <Pagination
          page={page}
          totalPages={totalPages}
          totalElements={totalElements}
          itemName="kịch bản"
          loading={loading}
          size={size}
          onPageChange={onPageChange}
          onSizeChange={onSizeChange}
        />
      )}
    </>
  )
}
