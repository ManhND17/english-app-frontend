import React, { useState } from 'react'
import {
  BookOpen,
  Calendar,
  Check,
  Copy,
  FileText,
  Lightbulb,
  MessageSquare,
  Pencil,
  Play,
  Target,
  User,
  X,
} from 'lucide-react'
import Button from '../common/Button'
import type { SpeakingScenario } from '../../types'

export interface SpeakingScenarioPreviewModalProps {
  scenario: SpeakingScenario | null
  topicName?: string
  canManage?: boolean
  /** Whether the user may edit this scenario; defaults to canManage. */
  canEdit?: boolean
  onClose: () => void
  onEdit?: (scenario: SpeakingScenario) => void
  onAssign?: (scenario: SpeakingScenario) => void
  onSimulate?: (scenario: SpeakingScenario) => void
}

function personaInitials(name?: string): string {
  const clean = (name || '?').replace(/[()[\]{}]/g, ' ').trim()
  const parts = clean.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase()
  }
  return (parts[0] ?? '?').slice(0, 2).toUpperCase()
}

export const SpeakingScenarioPreviewModal: React.FC<SpeakingScenarioPreviewModalProps> = ({
  scenario,
  topicName,
  canManage = true,
  canEdit = canManage,
  onClose,
  onEdit,
  onAssign,
  onSimulate,
}) => {
  const [copiedPrompt, setCopiedPrompt] = useState(false)

  if (!scenario) return null

  const handleCopyPrompt = () => {
    if (!scenario.aiSystemPrompt) return
    navigator.clipboard.writeText(scenario.aiSystemPrompt)
    setCopiedPrompt(true)
    setTimeout(() => setCopiedPrompt(false), 2000)
  }

  return (
    <div
      className="cc-modal-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <section
        className="cc-modal cf-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sm-preview-title"
        style={{ maxWidth: '780px', width: '100%' }}
      >
        <header className="cf-modal-header">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span className="cm-level">{scenario.cefrLevel || 'A1'}</span>
              <span className="cm-level cm-level--none">{topicName || 'Chung'}</span>
              <span className={`sm-status ${scenario.isActive ? 'sm-status--active' : 'sm-status--inactive'}`}>
                <i aria-hidden="true" />
                {scenario.isActive ? 'Đang mở' : 'Tạm ngưng'}
              </span>
              <span style={{ fontSize: '12px', color: '#94a3b8' }}>
                #SCN-{scenario.id}
              </span>
            </div>
            <h2 id="sm-preview-title" style={{ fontSize: '18px', fontWeight: 800 }}>
              {scenario.titleVi}
            </h2>
            {scenario.titleEn && (
              <span style={{ fontSize: '13px', color: '#64748b' }}>
                {scenario.titleEn}
              </span>
            )}
          </div>
          <button
            type="button"
            className="cc-modal-close"
            aria-label="Đóng"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </header>

        <div className="cf-modal-body scroll-area scroll-area--vertical">
          <div className="sm-preview-container">
            <div className="sm-preview-card">
              <span className="sm-preview-card-title">
                <User size={15} style={{ color: 'var(--brand, #e03e00)' }} />
                Nhân vật giao tiếp
              </span>
              <div className="sm-preview-persona-wrap">
                <div className="sm-preview-persona-avatar" aria-hidden="true">
                  {personaInitials(scenario.aiRoleName)}
                </div>
                <div className="sm-preview-persona-info">
                  <strong>{scenario.aiRoleName || 'AI Assistant'}</strong>
                  <span>Đóng vai trò người đối thoại trực tiếp với học viên trong kịch bản này</span>
                </div>
              </div>
            </div>

            <div className="sm-preview-card">
              <span className="sm-preview-card-title">
                <FileText size={15} style={{ color: '#2563eb' }} />
                Bối cảnh tình huống
              </span>
              <p style={{ margin: 0, fontSize: '13.5px', color: '#334155', lineHeight: 1.55 }}>
                {scenario.contextDescription || 'Chưa có mô tả bối cảnh'}
              </p>
            </div>

            <div className="sm-preview-card">
              <span className="sm-preview-card-title">
                <Target size={15} style={{ color: '#16a34a' }} />
                Mục tiêu học viên cần đạt được
              </span>
              <p style={{ margin: 0, fontSize: '13.5px', color: '#334155', lineHeight: 1.55 }}>
                {scenario.goalDescription || 'Chưa có mô tả mục tiêu'}
              </p>
            </div>

            <div className="sm-preview-card">
              <span className="sm-preview-card-title">
                <Lightbulb size={15} style={{ color: '#d97706' }} />
                Gợi ý đàm thoại ({scenario.hintPhrases?.length || 0} câu)
              </span>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {scenario.hintPhrases && scenario.hintPhrases.length > 0 ? (
                  scenario.hintPhrases.map((hint, idx) => (
                    <div key={idx} className="sm-preview-hint-chip">
                      <i>#{idx + 1}</i>
                      <span>{hint}</span>
                    </div>
                  ))
                ) : (
                  <span style={{ fontSize: '13px', color: '#94a3b8' }}>
                    Chưa có câu thoại gợi ý
                  </span>
                )}
              </div>
            </div>

            <div className="sm-preview-card">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span className="sm-preview-card-title">
                  <MessageSquare size={15} style={{ color: '#7c3aed' }} />
                  AI System Prompt (Chỉ dẫn AI)
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  icon={copiedPrompt ? <Check size={14} style={{ color: '#16a34a' }} /> : <Copy size={14} />}
                  onClick={handleCopyPrompt}
                >
                  {copiedPrompt ? 'Đã sao chép' : 'Sao chép prompt'}
                </Button>
              </div>
              <div className="sm-preview-prompt-box">
                {scenario.aiSystemPrompt || '// Chưa có system prompt'}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', fontSize: '12px', color: '#94a3b8' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <Calendar size={13} />
                Ngày tạo: {scenario.createdAt ? new Date(scenario.createdAt).toLocaleDateString('vi-VN') : '—'}
              </span>
              {scenario.updatedAt && (
                <span>
                  Cập nhật: {new Date(scenario.updatedAt).toLocaleDateString('vi-VN')}
                </span>
              )}
            </div>
          </div>
        </div>

        <footer className="cc-modal-footer" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {onSimulate && (
              <Button
                variant="outline"
                icon={<Play size={14} />}
                onClick={() => {
                  onSimulate(scenario)
                }}
              >
                Luyện thử đàm thoại
              </Button>
            )}
            {canManage && onAssign && (
              <Button
                variant="outline"
                icon={<BookOpen size={14} />}
                onClick={() => {
                  onAssign(scenario)
                }}
              >
                Giao bài tập
              </Button>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Button variant="secondary" onClick={onClose}>
              Đóng
            </Button>
            {canEdit && onEdit && (
              <Button
                variant="primary"
                icon={<Pencil size={15} />}
                onClick={() => {
                  onClose()
                  onEdit(scenario)
                }}
              >
                Chỉnh sửa kịch bản
              </Button>
            )}
          </div>
        </footer>
      </section>
    </div>
  )
}
