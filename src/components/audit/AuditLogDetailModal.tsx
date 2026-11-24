import { useEffect } from 'react'
import { ArrowUpRight, Bot, Clock, FileText, Hash, Layers, ShieldCheck, User, X } from 'lucide-react'
import Button from '../common/Button'
import type { AdminAuditLog } from '../../types'
import { formatDateTime } from '../../utils/format'
import {
  ACTION_LABEL,
  ACTION_TONE,
  TARGET_COLOR,
  TARGET_LABEL,
  actorDisplayName,
  actorInitials,
  formatTargetDisplay,
  getTargetRoute,
} from './auditLabels'

export interface AuditLogDetailModalProps {
  log: AdminAuditLog | null
  onClose: () => void
  onOpenTarget: (route: string) => void
}

/** Shows the full, unclipped record for a single admin audit log entry. */
export default function AuditLogDetailModal({ log, onClose, onOpenTarget }: AuditLogDetailModalProps) {
  useEffect(() => {
    if (!log) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [log, onClose])

  if (!log) return null

  const tone = ACTION_TONE[log.action]
  const route = getTargetRoute(log)
  const target = formatTargetDisplay(log)
  const actorName = actorDisplayName(log)
  const isSystemActor = log.actorId === null && !log.actorName

  return (
    <div
      className="cc-modal-backdrop"
      role="presentation"
      onMouseDown={event => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section className="cc-modal al-detail-modal" role="dialog" aria-modal="true" aria-labelledby="al-detail-title">
        <header className="cc-modal-header al-detail-header">
          <div className="al-detail-header-main">
            <p>NHẬT KÝ QUẢN TRỊ #{log.id}</p>
            <h2 id="al-detail-title">{ACTION_LABEL[log.action]}</h2>
            <div className="al-detail-badges">
              <span className={`al-action-badge al-action-badge--${tone}`}>{ACTION_LABEL[log.action]}</span>
              <span className={`al-target-pill al-target-pill--${TARGET_COLOR[log.targetType]}`}>
                {TARGET_LABEL[log.targetType]}
              </span>
            </div>
          </div>
          <Button variant="ghost" size="icon" aria-label="Đóng chi tiết" onClick={onClose}>
            <X size={18} />
          </Button>
        </header>

        <div className="cc-modal-content al-detail-body">
          <dl className="al-detail-grid">
            <div className="al-detail-item">
              <dt><Clock size={14} aria-hidden="true" /> Thời gian</dt>
              <dd className="al-tabular">{formatDateTime(log.createdAt)}</dd>
            </div>

            <div className="al-detail-item">
              <dt><User size={14} aria-hidden="true" /> Người thực hiện</dt>
              <dd>
                <span className="al-actor">
                  <span className={`al-avatar${isSystemActor ? ' al-avatar--system' : ''}`} aria-hidden="true">
                    {isSystemActor ? <Bot size={14} /> : actorInitials(actorName)}
                  </span>
                  <span className="al-actor-text">
                    <strong>{actorName}</strong>
                    {log.actorId !== null && <small>ID #{log.actorId}</small>}
                  </span>
                </span>
              </dd>
            </div>

            <div className="al-detail-item">
              <dt><Layers size={14} aria-hidden="true" /> Đối tượng</dt>
              <dd>
                <span className="al-detail-target">
                  <strong>{target.label}</strong>
                  {target.idText && <span className="al-id-chip">{target.idText}</span>}
                  {target.deleted && <span className="al-deleted-chip">Đã xóa</span>}
                </span>
              </dd>
            </div>

            <div className="al-detail-item">
              <dt><Hash size={14} aria-hidden="true" /> Mã thao tác</dt>
              <dd><code className="al-code">{log.action}</code></dd>
            </div>
          </dl>

          <div className="al-detail-section">
            <h3 className="al-detail-section-title">
              <FileText size={14} aria-hidden="true" />
              <span>Nội dung chi tiết</span>
            </h3>
            <div className={`al-detail-box${log.detail ? '' : ' al-detail-box--empty'}`}>
              {log.detail ?? 'Không có ghi chú chi tiết bổ sung cho thao tác này.'}
            </div>
          </div>

          <p className="al-detail-security-note">
            <ShieldCheck size={14} aria-hidden="true" />
            <span>Bản ghi nhật ký chỉ đọc và được hệ thống tự động lưu khi thao tác quản trị hoàn tất.</span>
          </p>
        </div>

        <footer className="cc-modal-footer">
          <Button variant="secondary" onClick={onClose}>Đóng</Button>
          {route && (
            <Button
              variant="primary"
              icon={<ArrowUpRight size={15} />}
              onClick={() => {
                onClose()
                onOpenTarget(route)
              }}
            >
              Mở {TARGET_LABEL[log.targetType].toLowerCase()}
            </Button>
          )}
        </footer>
      </section>
    </div>
  )
}
