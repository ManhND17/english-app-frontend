import React, { useState } from 'react'
import {
  AlertTriangle,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  Headphones,
  Mic,
  Play,
  RotateCcw,
  SpellCheck,
  Volume2,
  X,
  XCircle,
} from 'lucide-react'
import Button from '../common/Button'
import type { AdminPlacementQuestion, CefrLevel, QuestionSkill } from '../../types'

interface PlacementQuestionPreviewModalProps {
  question: AdminPlacementQuestion | null
  onClose: () => void
}

function parseContentJson(jsonStr: string): Record<string, any> {
  try {
    return JSON.parse(jsonStr) || {}
  } catch {
    return {}
  }
}

function getLevelBadgeClass(level: CefrLevel): string {
  const base = 'pq-badge pq-badge--cefr'
  switch (level) {
    case 'A1':
      return `${base} pq-badge--a1`
    case 'A2':
      return `${base} pq-badge--a2`
    case 'B1':
      return `${base} pq-badge--b1`
    case 'B2':
      return `${base} pq-badge--b2`
    case 'C1':
      return `${base} pq-badge--c1`
    case 'C2':
      return `${base} pq-badge--c2`
    default:
      return base
  }
}

function getSkillLabel(skill: QuestionSkill): string {
  switch (skill) {
    case 'VOCABULARY':
      return 'Từ vựng'
    case 'GRAMMAR':
      return 'Ngữ pháp'
    case 'READING':
      return 'Đọc hiểu'
    case 'LISTENING':
      return 'Nghe hiểu'
    case 'PRONUNCIATION':
      return 'Phát âm'
    default:
      return skill
  }
}

export const PlacementQuestionPreviewModal: React.FC<PlacementQuestionPreviewModalProps> = ({
  question,
  onClose,
}) => {
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null)
  const [showExplanation, setShowExplanation] = useState<boolean>(true)
  const [isRecording, setIsRecording] = useState<boolean>(false)

  if (!question) return null

  const content = parseContentJson(question.contentJson)
  const isListening = question.questionType === 'LISTENING'
  const isReading = question.questionType === 'READING_COMPREHENSION'
  const isPronunciation = question.questionType === 'PRONUNCIATION'
  const isFillBlank = question.questionType === 'FILL_BLANK'
  const audioUrl = question.placementAudioUrl || content.audioUrl

  const handleOptionClick = (opt: string) => {
    setSelectedAnswer(opt)
  }

  const handleReset = () => {
    setSelectedAnswer(null)
    setIsRecording(false)
  }

  return (
    <div
      className="tm-overlay"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="tm-modal" style={{ maxWidth: '680px', width: '92%' }}>
        <div className="tm-modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <Eye size={18} style={{ color: 'var(--brand)' }} />
            <h2 className="tm-modal-title">Xem trước câu hỏi Onboarding #{question.id}</h2>
          </div>
          <button
            type="button"
            className="tm-icon-btn tm-modal-close-top"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>

        <div className="pq-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div className="pq-preview-card">
            {/* Header bar: CEFR, Skill, Timer */}
            <div className="pq-preview-timer">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <span className={getLevelBadgeClass(question.cefrLevel)}>
                  {question.cefrLevel}
                </span>
                <span className="pq-skill-badge">
                  <span>{getSkillLabel(question.skill)}</span>
                </span>
                <span className="pq-type-tag">{question.questionType}</span>
              </div>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  color: '#2563eb',
                  fontWeight: 700,
                  fontSize: '0.9rem',
                }}
              >
                <Clock size={16} />
                <span>{question.timeoutSeconds || 30}s</span>
              </div>
            </div>

            {/* Reading Passage */}
            {isReading && content.passage && (
              <div
                style={{
                  background: 'var(--bg, #f8fafc)',
                  padding: '1.15rem',
                  borderRadius: '8px',
                  borderLeft: '4px solid var(--brand, #2563eb)',
                  lineHeight: '1.65',
                  fontSize: '0.92rem',
                  color: 'var(--text)',
                }}
              >
                <strong style={{ display: 'block', marginBottom: '0.35rem', color: 'var(--brand)' }}>
                  📖 Đọc đoạn văn sau:
                </strong>
                {content.passage}
              </div>
            )}

            {/* Listening Audio Player */}
            {isListening && (
              <div
                style={{
                  background: '#f0f9ff',
                  padding: '1.25rem',
                  borderRadius: '10px',
                  border: '1px solid #bae6fd',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.75rem',
                  alignItems: 'center',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#0369a1', fontWeight: 700 }}>
                  <Headphones size={20} />
                  <span>Audio bài thi phân loại (Listening Prompt)</span>
                </div>
                {audioUrl ? (
                  <audio controls src={audioUrl} style={{ width: '100%', maxWidth: '420px' }} />
                ) : (
                  <div style={{ color: '#b45309', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <AlertTriangle size={15} />
                    <span>Chưa có file audio MP3. Nhấn nút "Tạo audio Listening" để sinh file tự động.</span>
                  </div>
                )}
                {content.transcript && (
                  <details style={{ width: '100%', fontSize: '0.82rem', color: '#0369a1' }}>
                    <summary style={{ cursor: 'pointer', fontWeight: 600 }}>Xem transcript (Chỉ Admin thấy)</summary>
                    <p style={{ margin: '0.5rem 0 0', padding: '0.5rem', background: '#e0f2fe', borderRadius: '6px' }}>
                      {content.transcript}
                    </p>
                  </details>
                )}
              </div>
            )}

            {/* Pronunciation Card */}
            {isPronunciation ? (
              <div
                style={{
                  background: '#fef3c7',
                  padding: '1.5rem',
                  borderRadius: '10px',
                  border: '1px solid #fde68a',
                  textAlign: 'center',
                }}
              >
                <p style={{ margin: '0 0 0.5rem', fontSize: '0.85rem', color: '#92400e', fontWeight: 600 }}>
                  {content.instruction || 'Hãy đọc to và chuẩn xác từ/câu sau:'}
                </p>
                <h3 style={{ margin: '0 0 0.5rem', fontSize: '1.6rem', color: '#b45309', fontWeight: 800 }}>
                  {content.word || question.correctAnswer}
                </h3>
                {content.ipaTranscription && (
                  <p style={{ margin: '0 0 0.5rem', fontSize: '1.1rem', color: '#78350f', fontFamily: 'monospace' }}>
                    {content.ipaTranscription}
                  </p>
                )}
                {content.assessmentFocus && (
                  <span
                    style={{
                      display: 'inline-block',
                      padding: '0.2rem 0.6rem',
                      borderRadius: '9999px',
                      background: '#fffbeb',
                      border: '1px solid #fde68a',
                      fontSize: '0.78rem',
                      color: '#92400e',
                    }}
                  >
                    Trọng tâm: {content.assessmentFocus}
                  </span>
                )}

                <div style={{ marginTop: '1.25rem' }}>
                  <Button
                    variant={isRecording ? 'danger' : 'primary'}
                    onClick={() => setIsRecording(!isRecording)}
                  >
                    <Mic size={16} />
                    <span>{isRecording ? 'Đang ghi âm mô phỏng... (Click để dừng)' : 'Bấm để ghi âm thử'}</span>
                  </Button>
                </div>
              </div>
            ) : (
              /* Question text */
              <div style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text)', lineHeight: '1.5' }}>
                {content.question || 'Nội dung câu hỏi'}
              </div>
            )}

            {/* Options list for Multiple Choice / Reading / Listening */}
            {Array.isArray(content.options) && content.options.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                {content.options.map((opt: string, idx: number) => {
                  const letter = String.fromCharCode(65 + idx)
                  const isChosen = selectedAnswer === opt
                  const isCorrect = opt.trim().toLowerCase() === question.correctAnswer.trim().toLowerCase()

                  let btnStyle = {
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.85rem 1.15rem',
                    borderRadius: '8px',
                    border: '1.5px solid var(--border)',
                    background: 'var(--surface)',
                    cursor: 'pointer',
                    textAlign: 'left' as const,
                    fontSize: '0.95rem',
                    transition: 'all 0.15s ease',
                  }

                  if (isChosen) {
                    if (isCorrect) {
                      btnStyle = {
                        ...btnStyle,
                        border: '1.5px solid #10b981',
                        background: '#ecfdf5',
                      }
                    } else {
                      btnStyle = {
                        ...btnStyle,
                        border: '1.5px solid #ef4444',
                        background: '#fef2f2',
                      }
                    }
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      style={btnStyle}
                      onClick={() => handleOptionClick(opt)}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <span
                          style={{
                            fontWeight: 700,
                            minWidth: '24px',
                            color: isChosen && isCorrect ? '#059669' : isChosen && !isCorrect ? '#dc2626' : 'var(--muted)',
                          }}
                        >
                          {letter}.
                        </span>
                        <span style={{ fontWeight: isChosen ? 700 : 500 }}>{opt}</span>
                      </div>

                      {isChosen && (
                        <span>
                          {isCorrect ? (
                            <CheckCircle2 size={18} style={{ color: '#10b981' }} />
                          ) : (
                            <XCircle size={18} style={{ color: '#ef4444' }} />
                          )}
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            )}

            {/* Fill blank preview */}
            {isFillBlank && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <input
                    type="text"
                    className="pq-form-input"
                    placeholder="Nhập câu trả lời của bạn..."
                    value={selectedAnswer || ''}
                    onChange={(e) => setSelectedAnswer(e.target.value)}
                  />
                  <Button
                    variant="secondary"
                    onClick={() => {
                      if (!selectedAnswer) {
                        setSelectedAnswer(question.correctAnswer)
                      }
                    }}
                  >
                    Xem đáp án
                  </Button>
                </div>
                {selectedAnswer && (
                  <p style={{ margin: 0, fontSize: '0.85rem' }}>
                    {selectedAnswer.trim().toLowerCase() === question.correctAnswer.trim().toLowerCase() ? (
                      <span style={{ color: '#059669', fontWeight: 700 }}>✓ Chính xác!</span>
                    ) : (
                      <span style={{ color: '#dc2626', fontWeight: 700 }}>
                        ✗ Chưa chính xác. Đáp án đúng là: <u>{question.correctAnswer}</u>
                      </span>
                    )}
                  </p>
                )}
              </div>
            )}

            {/* Explanation box */}
            {showExplanation && (
              <div
                style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  padding: '1rem',
                  fontSize: '0.85rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
                  <strong style={{ color: 'var(--text)' }}>🎯 Đáp án chính thức:</strong>
                  <span
                    style={{
                      background: '#ecfdf5',
                      color: '#065f46',
                      padding: '0.2rem 0.6rem',
                      borderRadius: '6px',
                      fontWeight: 700,
                    }}
                  >
                    {question.correctAnswer}
                  </span>
                </div>
                {content.explanation ? (
                  <p style={{ margin: '0.5rem 0 0', color: 'var(--muted)', lineHeight: '1.5' }}>
                    <strong>Giải thích:</strong> {content.explanation}
                  </p>
                ) : (
                  <p style={{ margin: '0.5rem 0 0', color: 'var(--muted)', fontStyle: 'italic' }}>
                    Chưa có giải thích chi tiết cho câu hỏi này.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="tm-modal-footer" style={{ justifyContent: 'space-between' }}>
          <Button variant="secondary" onClick={handleReset}>
            <RotateCcw size={15} />
            <span>Thử lại câu hỏi</span>
          </Button>
          <Button variant="primary" onClick={onClose}>
            <span>Đóng xem trước</span>
          </Button>
        </div>
      </div>
    </div>
  )
}
