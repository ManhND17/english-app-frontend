import React, { FormEvent, useEffect, useState } from 'react'
import { Check, X } from 'lucide-react'
import Button from '../common/Button'
import type {
  AdminPlacementQuestion,
  AdminQuestionRequestPayload,
  CefrLevel,
  PlacementQuestionType,
  QuestionSkill,
} from '../../types'

interface PlacementQuestionFormModalProps {
  isOpen: boolean
  editingQuestion: AdminPlacementQuestion | null
  isSaving: boolean
  onClose: () => void
  onSave: (payload: AdminQuestionRequestPayload) => Promise<void>
}

const CEFR_LEVELS: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']

const SKILLS: { key: QuestionSkill; label: string }[] = [
  { key: 'VOCABULARY', label: 'Từ vựng' },
  { key: 'GRAMMAR', label: 'Ngữ pháp' },
  { key: 'READING', label: 'Đọc hiểu' },
  { key: 'LISTENING', label: 'Nghe hiểu' },
  { key: 'PRONUNCIATION', label: 'Phát âm' },
]

function parseContentJson(jsonStr: string): Record<string, any> {
  try {
    return JSON.parse(jsonStr) || {}
  } catch {
    return {}
  }
}

export const PlacementQuestionFormModal: React.FC<PlacementQuestionFormModalProps> = ({
  isOpen,
  editingQuestion,
  isSaving,
  onClose,
  onSave,
}) => {
  // Form fields
  const [formLevel, setFormLevel] = useState<CefrLevel>('A1')
  const [formSkill, setFormSkill] = useState<QuestionSkill>('VOCABULARY')
  const [formType, setFormType] = useState<PlacementQuestionType>('MULTIPLE_CHOICE')
  const [formTimeout, setFormTimeout] = useState<number>(30)
  const [formDifficulty, setFormDifficulty] = useState<string>('0.5')
  const [formIsActive, setFormIsActive] = useState<boolean>(true)

  // Specific content fields
  const [formQuestion, setFormQuestion] = useState('')
  const [formOptions, setFormOptions] = useState<string[]>(['', '', '', ''])
  const [formCorrectAnswer, setFormCorrectAnswer] = useState('')
  const [formExplanation, setFormExplanation] = useState('')
  const [formPassage, setFormPassage] = useState('')
  const [formTranscript, setFormTranscript] = useState('')
  const [formAudioUrl, setFormAudioUrl] = useState('')
  const [formWord, setFormWord] = useState('')
  const [formIpa, setFormIpa] = useState('')
  const [formAssessmentFocus, setFormAssessmentFocus] = useState('')
  const [formInstruction, setFormInstruction] = useState('')

  // Raw JSON mode toggle
  const [useRawJsonMode, setUseRawJsonMode] = useState(false)
  const [rawJsonContent, setRawJsonContent] = useState('')

  useEffect(() => {
    if (editingQuestion) {
      setFormLevel(editingQuestion.cefrLevel)
      setFormSkill(editingQuestion.skill)
      setFormType(editingQuestion.questionType)
      setFormTimeout(editingQuestion.timeoutSeconds || 30)
      setFormDifficulty(
        editingQuestion.difficultyIndex != null ? String(editingQuestion.difficultyIndex) : '0.5'
      )
      setFormIsActive(editingQuestion.isActive)
      setFormCorrectAnswer(editingQuestion.correctAnswer || '')

      const content = parseContentJson(editingQuestion.contentJson)
      setFormQuestion(content.question || '')
      setFormExplanation(content.explanation || '')
      setFormPassage(content.passage || '')
      setFormTranscript(content.transcript || '')
      setFormAudioUrl(editingQuestion.placementAudioUrl || content.audioUrl || '')
      setFormWord(content.word || editingQuestion.correctAnswer || '')
      setFormIpa(content.ipaTranscription || '')
      setFormAssessmentFocus(content.assessmentFocus || '')
      setFormInstruction(content.instruction || '')

      if (Array.isArray(content.options) && content.options.length > 0) {
        const padded = [...content.options]
        while (padded.length < 4) padded.push('')
        setFormOptions(padded.slice(0, 4))
      } else {
        setFormOptions(['', '', '', ''])
      }

      setRawJsonContent(editingQuestion.contentJson || '')
      setUseRawJsonMode(false)
    } else {
      // Default reset for creation
      setFormLevel('A1')
      setFormSkill('VOCABULARY')
      setFormType('MULTIPLE_CHOICE')
      setFormTimeout(30)
      setFormDifficulty('0.5')
      setFormIsActive(true)
      setFormQuestion('')
      setFormOptions(['', '', '', ''])
      setFormCorrectAnswer('')
      setFormExplanation('')
      setFormPassage('')
      setFormTranscript('')
      setFormAudioUrl('')
      setFormWord('')
      setFormIpa('')
      setFormAssessmentFocus('')
      setFormInstruction('')
      setRawJsonContent('')
      setUseRawJsonMode(false)
    }
  }, [editingQuestion, isOpen])

  const handleSkillChange = (newSkill: QuestionSkill) => {
    setFormSkill(newSkill)
    if (newSkill === 'READING') {
      setFormType('READING_COMPREHENSION')
    } else if (newSkill === 'LISTENING') {
      setFormType('LISTENING')
    } else if (newSkill === 'PRONUNCIATION') {
      setFormType('PRONUNCIATION')
      setFormTimeout(60)
    } else {
      setFormType('MULTIPLE_CHOICE')
      setFormTimeout(30)
    }
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()

    let finalContentJson = ''
    let finalCorrectAnswer = formCorrectAnswer.trim()

    if (useRawJsonMode) {
      try {
        JSON.parse(rawJsonContent)
        finalContentJson = rawJsonContent
      } catch {
        alert('Nội dung rawJsonContent không phải JSON hợp lệ!')
        return
      }
    } else {
      let contentObj: Record<string, any> = {}

      if (formType === 'MULTIPLE_CHOICE') {
        const cleanedOpts = formOptions.map((o) => o.trim()).filter(Boolean)
        if (cleanedOpts.length < 2) {
          alert('Câu trắc nghiệm cần ít nhất 2 phương án lựa chọn!')
          return
        }
        if (!finalCorrectAnswer || !cleanedOpts.includes(finalCorrectAnswer)) {
          alert('Đáp án đúng phải nằm trong danh sách các phương án lựa chọn!')
          return
        }
        contentObj = {
          question: formQuestion.trim(),
          options: cleanedOpts,
          explanation: formExplanation.trim() || undefined,
        }
      } else if (formType === 'FILL_BLANK') {
        if (!finalCorrectAnswer) {
          alert('Vui lòng nhập đáp án đúng cho câu điền từ!')
          return
        }
        contentObj = {
          question: formQuestion.trim(),
          explanation: formExplanation.trim() || undefined,
        }
      } else if (formType === 'READING_COMPREHENSION') {
        const cleanedOpts = formOptions.map((o) => o.trim()).filter(Boolean)
        if (cleanedOpts.length < 2) {
          alert('Đọc hiểu cần ít nhất 2 phương án lựa chọn!')
          return
        }
        contentObj = {
          passage: formPassage.trim(),
          question: formQuestion.trim(),
          options: cleanedOpts,
          explanation: formExplanation.trim() || undefined,
        }
      } else if (formType === 'LISTENING') {
        const cleanedOpts = formOptions.map((o) => o.trim()).filter(Boolean)
        if (cleanedOpts.length < 2) {
          alert('Nghe hiểu cần ít nhất 2 phương án lựa chọn!')
          return
        }
        contentObj = {
          transcript: formTranscript.trim(),
          audioUrl: formAudioUrl.trim() || undefined,
          question: formQuestion.trim(),
          options: cleanedOpts,
          explanation: formExplanation.trim() || undefined,
        }
      } else if (formType === 'PRONUNCIATION') {
        if (!formWord.trim()) {
          alert('Vui lòng nhập từ hoặc câu cần phát âm!')
          return
        }
        finalCorrectAnswer = formWord.trim()
        contentObj = {
          word: formWord.trim(),
          referenceText: formWord.trim(),
          ipaTranscription: formIpa.trim(),
          assessmentFocus: formAssessmentFocus.trim(),
          instruction: formInstruction.trim() || 'Read the text clearly at a natural pace.',
        }
      }

      finalContentJson = JSON.stringify(contentObj)
    }

    const payload: AdminQuestionRequestPayload = {
      cefrLevel: formLevel,
      skill: formSkill,
      questionType: formType,
      contentJson: finalContentJson,
      correctAnswer: finalCorrectAnswer,
      timeoutSeconds: Number(formTimeout) || 30,
      difficultyIndex: formDifficulty !== '' ? Number(formDifficulty) : null,
      isActive: formIsActive,
    }

    await onSave(payload)
  }

  if (!isOpen) return null

  return (
    <div
      className="tm-overlay"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSaving) onClose()
      }}
    >
      <div className="tm-modal tm-modal-lg" style={{ maxWidth: '820px', width: '90%' }}>
        <div className="tm-modal-header">
          <h2 className="tm-modal-title">
            {editingQuestion
              ? `Chỉnh sửa câu hỏi #${editingQuestion.id}`
              : 'Thêm câu hỏi Placement Test mới'}
          </h2>
          <button
            type="button"
            className="tm-icon-btn tm-modal-close-top"
            onClick={onClose}
            disabled={isSaving}
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="pq-modal-body">
            {/* Mode Selector */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '-0.5rem' }}>
              <button
                type="button"
                onClick={() => {
                  if (!useRawJsonMode) {
                    const json = {
                      question: formQuestion,
                      options: formOptions.filter(Boolean),
                      explanation: formExplanation,
                      passage: formType === 'READING_COMPREHENSION' ? formPassage : undefined,
                      transcript: formType === 'LISTENING' ? formTranscript : undefined,
                      audioUrl: formType === 'LISTENING' ? formAudioUrl : undefined,
                      word: formType === 'PRONUNCIATION' ? formWord : undefined,
                      ipaTranscription: formType === 'PRONUNCIATION' ? formIpa : undefined,
                      assessmentFocus: formType === 'PRONUNCIATION' ? formAssessmentFocus : undefined,
                      instruction: formType === 'PRONUNCIATION' ? formInstruction : undefined,
                    }
                    setRawJsonContent(JSON.stringify(json, null, 2))
                  }
                  setUseRawJsonMode(!useRawJsonMode)
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--brand)',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  textDecoration: 'underline',
                }}
              >
                {useRawJsonMode ? '← Quay lại Form Trực Quan' : 'Soạn bằng Raw JSON (Nâng cao) →'}
              </button>
            </div>

            {/* Classification Row */}
            <div className="pq-form-grid">
              <div className="pq-form-field">
                <label className="pq-form-label">
                  Trình độ CEFR <span className="req">*</span>
                </label>
                <select
                  className="pq-form-select"
                  value={formLevel}
                  onChange={(e) => setFormLevel(e.target.value as CefrLevel)}
                  required
                >
                  {CEFR_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      Bậc {lvl}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pq-form-field">
                <label className="pq-form-label">
                  Kỹ năng kiểm tra <span className="req">*</span>
                </label>
                <select
                  className="pq-form-select"
                  value={formSkill}
                  onChange={(e) => handleSkillChange(e.target.value as QuestionSkill)}
                  required
                >
                  {SKILLS.map((sk) => (
                    <option key={sk.key} value={sk.key}>
                      {sk.label} ({sk.key})
                    </option>
                  ))}
                </select>
              </div>

              <div className="pq-form-field">
                <label className="pq-form-label">
                  Loại câu hỏi <span className="req">*</span>
                </label>
                <select
                  className="pq-form-select"
                  value={formType}
                  onChange={(e) => setFormType(e.target.value as PlacementQuestionType)}
                  required
                >
                  {formSkill === 'VOCABULARY' || formSkill === 'GRAMMAR' ? (
                    <>
                      <option value="MULTIPLE_CHOICE">Trắc nghiệm (4 lựa chọn)</option>
                      <option value="FILL_BLANK">Điền từ vào chỗ trống</option>
                    </>
                  ) : formSkill === 'READING' ? (
                    <option value="READING_COMPREHENSION">Đọc hiểu đoạn văn</option>
                  ) : formSkill === 'LISTENING' ? (
                    <option value="LISTENING">Nghe hiểu hội thoại</option>
                  ) : (
                    <option value="PRONUNCIATION">Đọc phát âm chuẩn</option>
                  )}
                </select>
              </div>
            </div>

            {/* Content Builder or Raw JSON */}
            {useRawJsonMode ? (
              <div className="pq-form-field">
                <label className="pq-form-label">
                  Nội dung contentJson <span className="req">*</span>
                </label>
                <textarea
                  className="pq-form-textarea"
                  style={{ minHeight: '220px', fontFamily: 'monospace', fontSize: '0.85rem' }}
                  value={rawJsonContent}
                  onChange={(e) => setRawJsonContent(e.target.value)}
                  required
                />
                <div className="pq-form-field" style={{ marginTop: '0.75rem' }}>
                  <label className="pq-form-label">
                    Đáp án đúng (correctAnswer) <span className="req">*</span>
                  </label>
                  <input
                    type="text"
                    className="pq-form-input"
                    value={formCorrectAnswer}
                    onChange={(e) => setFormCorrectAnswer(e.target.value)}
                    placeholder="Nhập giá trị đáp án chính xác..."
                    required
                  />
                </div>
              </div>
            ) : (
              <>
                {/* READING PASSAGE */}
                {formType === 'READING_COMPREHENSION' && (
                  <div className="pq-form-field">
                    <label className="pq-form-label">
                      Đoạn văn đọc hiểu (Passage) <span className="req">*</span>
                    </label>
                    <textarea
                      className="pq-form-textarea"
                      style={{ minHeight: '110px' }}
                      value={formPassage}
                      onChange={(e) => setFormPassage(e.target.value)}
                      placeholder="Nhập nội dung bài đọc bằng tiếng Anh..."
                      required
                    />
                  </div>
                )}

                {/* LISTENING TRANSCRIPT & AUDIO */}
                {formType === 'LISTENING' && (
                  <>
                    <div className="pq-form-field">
                      <label className="pq-form-label">
                        Bản ghi nội dung nghe (Transcript) <span className="req">*</span>
                      </label>
                      <textarea
                        className="pq-form-textarea"
                        value={formTranscript}
                        onChange={(e) => setFormTranscript(e.target.value)}
                        placeholder="Nhập đoạn hội thoại hoặc độc thoại để hệ thống sinh âm thanh..."
                        required
                      />
                    </div>

                    <div className="pq-form-field">
                      <label className="pq-form-label">
                        Đường dẫn file Audio (URL MP3 - Tùy chọn)
                      </label>
                      <input
                        type="url"
                        className="pq-form-input"
                        value={formAudioUrl}
                        onChange={(e) => setFormAudioUrl(e.target.value)}
                        placeholder="https://storage.azure.com/.../audio.mp3 (để trống nếu muốn AI tự sinh)"
                      />
                    </div>
                  </>
                )}

                {/* PRONUNCIATION FIELDS */}
                {formType === 'PRONUNCIATION' ? (
                  <div className="pq-form-grid">
                    <div className="pq-form-field">
                      <label className="pq-form-label">
                        Từ hoặc câu cần phát âm <span className="req">*</span>
                      </label>
                      <input
                        type="text"
                        className="pq-form-input"
                        value={formWord}
                        onChange={(e) => {
                          setFormWord(e.target.value)
                          setFormCorrectAnswer(e.target.value)
                        }}
                        placeholder="Ví dụ: comfortable, The weather is warmer today"
                        required
                      />
                    </div>

                    <div className="pq-form-field">
                      <label className="pq-form-label">
                        Phiên âm IPA chuẩn <span className="req">*</span>
                      </label>
                      <input
                        type="text"
                        className="pq-form-input"
                        value={formIpa}
                        onChange={(e) => setFormIpa(e.target.value)}
                        placeholder="Ví dụ: /ˈkʌm.fər.tə.bəl/"
                        required
                      />
                    </div>

                    <div className="pq-form-field">
                      <label className="pq-form-label">
                        Trọng tâm đánh giá (Focus) <span className="req">*</span>
                      </label>
                      <input
                        type="text"
                        className="pq-form-input"
                        value={formAssessmentFocus}
                        onChange={(e) => setFormAssessmentFocus(e.target.value)}
                        placeholder="Ví dụ: ending sound /t/, stress on 1st syllable"
                        required
                      />
                    </div>

                    <div className="pq-form-field">
                      <label className="pq-form-label">Hướng dẫn đọc</label>
                      <input
                        type="text"
                        className="pq-form-input"
                        value={formInstruction}
                        onChange={(e) => setFormInstruction(e.target.value)}
                        placeholder="Ví dụ: Hãy đọc to và rõ ràng..."
                      />
                    </div>
                  </div>
                ) : (
                  /* QUESTION TEXT FOR OTHER TYPES */
                  <div className="pq-form-field">
                    <label className="pq-form-label">
                      Nội dung câu hỏi <span className="req">*</span>
                    </label>
                    <input
                      type="text"
                      className="pq-form-input"
                      value={formQuestion}
                      onChange={(e) => setFormQuestion(e.target.value)}
                      placeholder="Ví dụ: What is the past tense of 'go'?"
                      required
                    />
                  </div>
                )}

                {/* OPTIONS BUILDER FOR MULTIPLE CHOICE / READING / LISTENING */}
                {(formType === 'MULTIPLE_CHOICE' ||
                  formType === 'READING_COMPREHENSION' ||
                  formType === 'LISTENING') && (
                  <div className="pq-form-field">
                    <label className="pq-form-label">
                      Các lựa chọn & Đánh dấu đáp án đúng <span className="req">*</span>
                    </label>
                    <div className="pq-options-builder">
                      {formOptions.map((opt, index) => {
                        const isSelectedCorrect =
                          opt.trim() !== '' &&
                          opt.trim().toLowerCase() === formCorrectAnswer.trim().toLowerCase()
                        return (
                          <div key={index} className="pq-option-row">
                            <input
                              type="radio"
                              name="correctOptionRadio"
                              className="pq-radio-correct"
                              title="Chọn làm đáp án đúng"
                              checked={isSelectedCorrect}
                              onChange={() => setFormCorrectAnswer(opt)}
                            />
                            <span
                              style={{
                                fontWeight: 700,
                                minWidth: '22px',
                                color: 'var(--muted)',
                              }}
                            >
                              {String.fromCharCode(65 + index)}.
                            </span>
                            <input
                              type="text"
                              className="pq-form-input"
                              value={opt}
                              onChange={(e) => {
                                const nextOpts = [...formOptions]
                                const prevVal = nextOpts[index]
                                nextOpts[index] = e.target.value
                                setFormOptions(nextOpts)
                                if (formCorrectAnswer === prevVal) {
                                  setFormCorrectAnswer(e.target.value)
                                }
                              }}
                              placeholder={`Lựa chọn ${String.fromCharCode(65 + index)}...`}
                              required={index < 2}
                            />
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}

                {/* FILL BLANK CORRECT ANSWER */}
                {formType === 'FILL_BLANK' && (
                  <div className="pq-form-field">
                    <label className="pq-form-label">
                      Đáp án đúng cần điền <span className="req">*</span>
                    </label>
                    <input
                      type="text"
                      className="pq-form-input"
                      value={formCorrectAnswer}
                      onChange={(e) => setFormCorrectAnswer(e.target.value)}
                      placeholder="Ví dụ: went"
                      required
                    />
                  </div>
                )}

                {/* EXPLANATION */}
                {formType !== 'PRONUNCIATION' && (
                  <div className="pq-form-field">
                    <label className="pq-form-label">Giải thích chi tiết (Tùy chọn)</label>
                    <textarea
                      className="pq-form-textarea"
                      value={formExplanation}
                      onChange={(e) => setFormExplanation(e.target.value)}
                      placeholder="Giải thích vì sao đáp án này đúng để hỗ trợ học viên xem lại kết quả..."
                    />
                  </div>
                )}
              </>
            )}

            {/* Additional Settings */}
            <div className="pq-form-grid" style={{ paddingTop: '0.5rem', borderTop: '1px solid var(--border)' }}>
              <div className="pq-form-field">
                <label className="pq-form-label">Thời gian trả lời (giây)</label>
                <input
                  type="number"
                  min={10}
                  max={180}
                  className="pq-form-input"
                  value={formTimeout}
                  onChange={(e) => setFormTimeout(Number(e.target.value))}
                />
              </div>

              <div className="pq-form-field">
                <label className="pq-form-label">Chỉ số độ khó IRT (0.0 - 1.0)</label>
                <input
                  type="number"
                  step="0.05"
                  min="0.0"
                  max="1.0"
                  className="pq-form-input"
                  value={formDifficulty}
                  onChange={(e) => setFormDifficulty(e.target.value)}
                />
              </div>

              <div className="pq-form-field" style={{ justifyContent: 'center' }}>
                <label className="pq-form-label">Kích hoạt làm bài</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginTop: '0.25rem' }}>
                  <label className="pq-switch">
                    <input
                      type="checkbox"
                      checked={formIsActive}
                      onChange={(e) => setFormIsActive(e.target.checked)}
                    />
                    <span className="pq-slider" />
                  </label>
                  <span style={{ fontSize: '0.85rem', color: 'var(--text)' }}>
                    {formIsActive ? 'Đang kích hoạt' : 'Tạm tắt'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="tm-modal-footer">
            <Button variant="secondary" onClick={onClose} disabled={isSaving}>
              Hủy
            </Button>
            <Button
              variant="primary"
              type="submit"
              disabled={isSaving}
            >
              <Check size={16} />
              <span>{isSaving ? 'Đang lưu...' : editingQuestion ? 'Lưu thay đổi' : 'Thêm câu hỏi'}</span>
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
