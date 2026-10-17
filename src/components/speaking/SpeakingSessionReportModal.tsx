import React, { useEffect, useState } from 'react'
import {
  AlertCircle,
  Award,
  CheckCircle,
  FileCheck,
  FileText,
  Flame,
  MessageSquare,
  Mic,
  RefreshCw,
  Volume2,
  X,
} from 'lucide-react'
import Button from '../common/Button'
import { speakingService } from '../../services/speakingService'
import type { SessionEvaluationResponse, SpeakingTurnResponse } from '../../types'

export interface SpeakingSessionReportModalProps {
  sessionId: number | null
  onClose: () => void
}

export const SpeakingSessionReportModal: React.FC<SpeakingSessionReportModalProps> = ({
  sessionId,
  onClose,
}) => {
  const [report, setReport] = useState<SessionEvaluationResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [playingTurnId, setPlayingTurnId] = useState<number | null>(null)

  useEffect(() => {
    if (!sessionId) {
      setReport(null)
      return
    }

    let isCancelled = false
    setLoading(true)
    setError('')

    speakingService
      .getReportDetail(sessionId)
      .then((res) => {
        if (!isCancelled) {
          setReport(res)
        }
      })
      .catch((err: any) => {
        if (!isCancelled) {
          setError(err?.message || 'Không thể tải chi tiết báo cáo phiên đàm thoại.')
        }
      })
      .finally(() => {
        if (!isCancelled) {
          setLoading(false)
        }
      })

    return () => {
      isCancelled = true
    }
  }, [sessionId])

  if (!sessionId) return null

  const handlePlayAudio = async (turn: SpeakingTurnResponse) => {
    if (turn.audioUrl) {
      const audio = new Audio(turn.audioUrl)
      setPlayingTurnId(turn.id)
      audio.onended = () => setPlayingTurnId(null)
      audio.onerror = () => setPlayingTurnId(null)
      audio.play().catch(() => setPlayingTurnId(null))
      return
    }

    try {
      setPlayingTurnId(turn.id)
      const blob = await speakingService.getTurnAudioBlob(sessionId, turn.id)
      const url = URL.createObjectURL(blob)
      const audio = new Audio(url)
      audio.onended = () => {
        setPlayingTurnId(null)
        URL.revokeObjectURL(url)
      }
      audio.onerror = () => {
        setPlayingTurnId(null)
        URL.revokeObjectURL(url)
      }
      audio.play().catch(() => setPlayingTurnId(null))
    } catch {
      setPlayingTurnId(null)
    }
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
        aria-labelledby="sm-report-title"
        style={{ maxWidth: '840px', width: '100%' }}
      >
        <header className="cf-modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <FileCheck size={20} style={{ color: 'var(--brand, #e03e00)' }} />
            <div>
              <h2 id="sm-report-title" style={{ fontSize: '18px', fontWeight: 800 }}>
                Chi tiết đánh giá phiên đàm thoại #{sessionId}
              </h2>
              <span style={{ fontSize: '12.5px', color: '#64748b' }}>
                Báo cáo tự động từ AI & Lịch sử hội thoại từng lượt
              </span>
            </div>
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
          {loading ? (
            <div style={{ textAlign: 'center', padding: '40px 16px', color: '#64748b' }}>
              <RefreshCw size={28} className="sp-spin" style={{ marginBottom: '10px' }} />
              <p style={{ margin: 0, fontSize: '14px', fontWeight: 600 }}>
                Đang tải dữ liệu đánh giá và băng ghi âm...
              </p>
            </div>
          ) : error ? (
            <div className="cc-modal-error" role="alert">
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          ) : report ? (
            <div>
              <div className="sm-report-kpi-grid">
                <div className="sm-report-kpi">
                  <span className="sm-report-kpi-label">Điểm lưu loát</span>
                  <span className="sm-report-kpi-val success">
                    {report.fluencyScore !== null && report.fluencyScore !== undefined
                      ? `${report.fluencyScore}/100`
                      : '—'}
                  </span>
                </div>
                <div className="sm-report-kpi">
                  <span className="sm-report-kpi-label">Hoàn thành nhiệm vụ</span>
                  <span className="sm-report-kpi-val success">
                    {report.taskCompletionScore !== null && report.taskCompletionScore !== undefined
                      ? `${report.taskCompletionScore}/100`
                      : '—'}
                  </span>
                </div>
                <div className="sm-report-kpi">
                  <span className="sm-report-kpi-label">Ngữ điệu & Phát âm</span>
                  <span className="sm-report-kpi-val">
                    {report.intonationScore !== null && report.intonationScore !== undefined
                      ? `${report.intonationScore}/100`
                      : '—'}
                  </span>
                </div>
                <div className="sm-report-kpi">
                  <span className="sm-report-kpi-label">XP thưởng</span>
                  <span className="sm-report-kpi-val" style={{ color: '#d97706' }}>
                    +{report.xpEarned || 0} XP
                  </span>
                </div>
              </div>

              {report.evaluation && (
                <div className="sm-preview-card" style={{ marginBottom: '16px' }}>
                  <span className="sm-preview-card-title">
                    <FileText size={15} style={{ color: 'var(--brand, #e03e00)' }} />
                    Đánh giá & Nhận xét tổng quan
                  </span>
                  <div style={{ fontSize: '13.5px', color: '#334155', lineHeight: 1.55 }}>
                    {typeof report.evaluation === 'string'
                      ? report.evaluation
                      : report.evaluation.feedback ||
                        report.evaluation.summary ||
                        report.evaluation.strengths ||
                        JSON.stringify(report.evaluation, null, 2)}
                  </div>
                </div>
              )}

              <div className="sm-preview-card">
                <span className="sm-preview-card-title">
                  <MessageSquare size={15} style={{ color: '#2563eb' }} />
                  Bản ghi hội thoại chi tiết ({report.turns?.length || 0} lượt thoại)
                </span>

                <div className="sm-report-transcript">
                  {report.turns && report.turns.length > 0 ? (
                    report.turns.map((turn) => {
                      const isAi = turn.speaker === 'AI'
                      const isPlaying = playingTurnId === turn.id

                      return (
                        <div
                          key={turn.id}
                          className={`sm-turn-bubble ${isAi ? 'ai' : 'user'}`}
                        >
                          <div className="sm-turn-bubble-avatar">
                            {isAi ? 'AI' : 'HV'}
                          </div>

                          <div className="sm-turn-content">
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                              <span className="sm-turn-speaker">
                                {isAi ? 'Trợ lý AI' : 'Học viên'} · Lượt #{turn.turnIndex + 1}
                              </span>

                              {(turn.audioUrl || !isAi) && (
                                <button
                                  type="button"
                                  className="sm-scenario-action-btn"
                                  style={{ width: '24px', height: '24px' }}
                                  title="Nghe lại âm thanh lượt thoại"
                                  onClick={() => handlePlayAudio(turn)}
                                >
                                  {isPlaying ? (
                                    <Volume2 size={13} style={{ color: 'var(--brand, #e03e00)' }} />
                                  ) : (
                                    <Mic size={13} />
                                  )}
                                </button>
                              )}
                            </div>

                            <p className="sm-turn-text" style={{ margin: 0 }}>
                              {turn.transcriptText || '—'}
                            </p>

                            {turn.grammarErrors && turn.grammarErrors.length > 0 && (
                              <div className="sm-turn-corrections">
                                <strong>Lỗi ngữ pháp cần lưu ý:</strong>
                                {turn.grammarErrors.map((err, errIdx) => (
                                  <span key={errIdx}>
                                    • &quot;{err.original}&quot; ➔ Nên dùng: &quot;{err.correction}&quot; ({err.explanation})
                                  </span>
                                ))}
                              </div>
                            )}

                            {turn.vocabularySuggestions && turn.vocabularySuggestions.length > 0 && (
                              <div className="sm-turn-corrections" style={{ color: '#15803d', borderColor: '#bbf7d0' }}>
                                <strong>Gợi ý từ vựng nâng cao:</strong>
                                {turn.vocabularySuggestions.map((sug, sugIdx) => (
                                  <span key={sugIdx}>
                                    • &quot;{sug.original}&quot; ➔ &quot;{sug.suggestion}&quot; ({sug.reason})
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      )
                    })
                  ) : (
                    <div style={{ textAlign: 'center', padding: '24px 0', color: '#94a3b8' }}>
                      Không có bản ghi lượt thoại nào trong phiên này
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : null}
        </div>

        <footer className="cc-modal-footer">
          <Button variant="secondary" onClick={onClose}>
            Đóng
          </Button>
        </footer>
      </section>
    </div>
  )
}
