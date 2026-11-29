import React, { FormEvent, useEffect, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  Plus,
  Save,
  Send,
  Trash2,
  X,
} from 'lucide-react'
import Button from '../common/Button'
import {
  formatHintPhrasesToJson,
  speakingService,
  validateScenarioForm,
} from '../../services/speakingService'
import type { CefrLevel, ContentScope, SpeakingScenario, SpeakingScenarioRequest, Topic } from '../../types'
import ContentScopeField from '../common/ContentScopeField'

export interface SpeakingScenarioFormModalProps {
  scenario: SpeakingScenario | null
  topics: Topic[]
  isOpen: boolean
  onClose: () => void
  onSaved: (saved: SpeakingScenario, isCreate: boolean) => void
  /** Teachers: saving sends the scenario to an admin for review before learners see it. */
  requiresReview?: boolean
}

const CEFR_LEVELS: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']
const DEFAULT_AVATAR = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&q=80'

interface FormState {
  titleVi: string
  titleEn: string
  cefrLevel: CefrLevel
  topicId: number | ''
  aiRoleName: string
  aiRoleAvatarUrl: string
  contextDescription: string
  goalDescription: string
  aiSystemPrompt: string
  hints: string[]
  isActive: boolean
  contentScope: ContentScope
}

function toForm(sc: SpeakingScenario | null): FormState {
  const defaultHints = sc?.hintPhrases && sc.hintPhrases.length > 0
    ? [...sc.hintPhrases]
    : ['', '', '']

  // Ensure between 3 and 5 hint slots
  while (defaultHints.length < 3) defaultHints.push('')

  return {
    titleVi: sc?.titleVi ?? '',
    titleEn: sc?.titleEn ?? '',
    cefrLevel: sc?.cefrLevel ?? 'B1',
    topicId: sc?.topicId ?? '',
    aiRoleName: sc?.aiRoleName ?? '',
    aiRoleAvatarUrl: sc?.aiRoleAvatarUrl ?? DEFAULT_AVATAR,
    contextDescription: sc?.contextDescription ?? '',
    goalDescription: sc?.goalDescription ?? '',
    aiSystemPrompt: sc?.aiSystemPrompt ?? '',
    hints: defaultHints.slice(0, 5),
    isActive: sc?.isActive ?? true,
    contentScope: sc?.contentScope ?? 'SYSTEM',
  }
}

export const SpeakingScenarioFormModal: React.FC<SpeakingScenarioFormModalProps> = ({
  scenario,
  topics,
  isOpen,
  onClose,
  onSaved,
  requiresReview = false,
}) => {
  const isEdit = scenario !== null
  const [form, setForm] = useState<FormState>(() => toForm(scenario))
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [globalError, setGlobalError] = useState('')

  const [showAiBar, setShowAiBar] = useState(false)
  const [aiIdea, setAiIdea] = useState('')
  const [isGeneratingAi, setIsGeneratingAi] = useState(false)
  const [aiSuccessMsg, setAiSuccessMsg] = useState('')

  useEffect(() => {
    if (isOpen) {
      setForm(toForm(scenario))
      setErrors({})
      setGlobalError('')
      setShowAiBar(false)
      setAiIdea('')
      setAiSuccessMsg('')
    }
  }, [scenario, isOpen])

  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isOpen, onClose, saving])

  if (!isOpen) return null

  const setField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((curr) => ({ ...curr, [key]: value }))
    setErrors((curr) => ({ ...curr, [key]: '' }))
  }

  const setHintAt = (index: number, val: string) => {
    setForm((curr) => {
      const next = [...curr.hints]
      next[index] = val
      return { ...curr, hints: next }
    })
    setErrors((curr) => ({ ...curr, hints: '' }))
  }

  const addHint = () => {
    if (form.hints.length >= 5) return
    setForm((curr) => ({ ...curr, hints: [...curr.hints, ''] }))
  }

  const removeHintAt = (index: number) => {
    if (form.hints.length <= 3) {
      setErrors((curr) => ({ ...curr, hints: 'Kịch bản cần tối thiểu 3 câu gợi ý' }))
      return
    }
    setForm((curr) => {
      const next = curr.hints.filter((_, idx) => idx !== index)
      return { ...curr, hints: next }
    })
  }

  const handleAiSuggest = async () => {
    if (!aiIdea.trim()) {
      setGlobalError('Vui lòng nhập ý tưởng tình huống bạn muốn AI tạo (ví dụ: Đặt phòng khách sạn tại London)')
      return
    }
    try {
      setIsGeneratingAi(true)
      setGlobalError('')
      setAiSuccessMsg('')

      const res = await speakingService.suggestScenario({
        situation: aiIdea.trim(),
        cefrLevel: form.cefrLevel,
      })

      if (res.rejected) {
        setGlobalError(`AI từ chối tạo kịch bản: ${res.rejectReason || 'Nội dung không phù hợp chuẩn đàm thoại'}`)
        return
      }

      if (res.suggestion) {
        const s = res.suggestion
        setForm((curr) => ({
          ...curr,
          titleVi: s.title || curr.titleVi,
          titleEn: s.title || curr.titleEn,
          contextDescription: s.situation || curr.contextDescription,
          aiRoleName: s.aiRole || curr.aiRoleName,
          goalDescription: Array.isArray(s.goals) ? s.goals.join('. ') : curr.goalDescription,
          aiSystemPrompt: s.aiBehavior || curr.aiSystemPrompt,
          hints: (s.hints && s.hints.length >= 3) ? s.hints.slice(0, 5) : curr.hints,
        }))
        setAiSuccessMsg('Đã điền tự động nội dung kịch bản mẫu. Bạn có thể kiểm tra và chỉnh sửa lại trước khi lưu.')
      }
    } catch (err: any) {
      setGlobalError(err?.message || 'Không thể gọi AI gợi ý kịch bản.')
    } finally {
      setIsGeneratingAi(false)
    }
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()

    const validation = validateScenarioForm({
      titleVi: form.titleVi,
      titleEn: form.titleEn,
      contextDescription: form.contextDescription,
      aiRoleName: form.aiRoleName,
      aiRoleAvatarUrl: form.aiRoleAvatarUrl,
      aiSystemPrompt: form.aiSystemPrompt,
      goalDescription: form.goalDescription,
      cefrLevel: form.cefrLevel,
      hints: form.hints,
    })

    if (!validation.isValid) {
      setErrors(validation.errors)
      return
    }

    try {
      setSaving(true)
      setGlobalError('')

      const payload: SpeakingScenarioRequest = {
        titleVi: form.titleVi.trim(),
        titleEn: form.titleEn.trim(),
        contextDescription: form.contextDescription.trim(),
        aiRoleName: form.aiRoleName.trim(),
        aiRoleAvatarUrl: form.aiRoleAvatarUrl.trim() || DEFAULT_AVATAR,
        aiSystemPrompt: form.aiSystemPrompt.trim(),
        goalDescription: form.goalDescription.trim(),
        hintPhrasesJson: formatHintPhrasesToJson(form.hints),
        cefrLevel: form.cefrLevel,
        topicId: form.topicId !== '' ? Number(form.topicId) : null,
        isActive: form.isActive,
        contentScope: form.contentScope,
      }

      let saved: SpeakingScenario
      if (isEdit && scenario) {
        saved = await speakingService.updateScenario(scenario.id, payload)
      } else {
        saved = await speakingService.createScenario(payload)
      }

      onSaved(saved, !isEdit)
      onClose()
    } catch (err: any) {
      setGlobalError(err?.message || 'Lỗi khi lưu kịch bản luyện nói.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      className="cc-modal-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !saving) onClose()
      }}
    >
      <section
        className="cc-modal cf-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sm-form-modal-title"
        style={{ maxWidth: '820px', width: '100%' }}
      >
        <header className="cf-modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h2 id="sm-form-modal-title">
              {isEdit ? 'Chỉnh sửa kịch bản luyện nói' : 'Thêm kịch bản luyện nói mới'}
            </h2>
            <Button
              type="button"
              variant="outline"
              size="sm"
              icon={<FileText size={14} />}
              onClick={() => setShowAiBar(!showAiBar)}
              title="Mở bảng hỗ trợ điền mẫu kịch bản tự động"
            >
              {showAiBar ? 'Ẩn tạo mẫu' : 'Tạo mẫu tự động'}
            </Button>
          </div>
          <button
            type="button"
            className="cc-modal-close"
            aria-label="Đóng"
            disabled={saving}
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </header>

        <form onSubmit={handleSubmit} noValidate>
          <div className="cf-modal-body cf-form scroll-area scroll-area--vertical">
            {/* Quick Template Generator Banner */}
            {showAiBar && (
              <div className="sm-ai-assist-box cf-span-2">
                <div className="sm-ai-assist-header">
                  <span className="sm-ai-assist-title">
                    <FileText size={15} style={{ color: '#9a3412' }} />
                    Tạo nội dung kịch bản theo đề tài
                  </span>
                  <span style={{ fontSize: '11.5px', color: '#7c2d12' }}>
                    Nhập tình huống để hệ thống đề xuất sẵn bối cảnh, nhân vật và câu gợi ý
                  </span>
                </div>
                <div className="sm-ai-assist-input-group">
                  <input
                    className="sm-ai-assist-input"
                    placeholder="Mô tả ý tưởng (ví dụ: Gọi món tại quán cà phê, Phỏng vấn xin việc, Đổi trả hàng hóa...)"
                    value={aiIdea}
                    onChange={(e) => setAiIdea(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        handleAiSuggest()
                      }
                    }}
                    disabled={isGeneratingAi}
                  />
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    loading={isGeneratingAi}
                    loadingText="Đang xử lý..."
                    icon={<Send size={14} />}
                    onClick={handleAiSuggest}
                  >
                    Tạo nội dung
                  </Button>
                </div>
                {aiSuccessMsg && (
                  <div style={{ color: '#15803d', fontSize: '12.5px', fontWeight: 600 }}>
                    {aiSuccessMsg}
                  </div>
                )}
              </div>
            )}

            <div className="cf-field">
              <label htmlFor="sm-title-vi">
                Tiêu đề tiếng Việt <span className="cf-required">*</span>
              </label>
              <input
                id="sm-title-vi"
                className={`cf-input${errors.titleVi ? ' cf-input--error' : ''}`}
                value={form.titleVi}
                maxLength={200}
                placeholder="Ví dụ: Gọi đồ uống tại quán Cà phê"
                disabled={saving}
                onChange={(e) => setField('titleVi', e.target.value)}
              />
              {errors.titleVi && <span className="cf-error">{errors.titleVi}</span>}
            </div>

            <div className="cf-field">
              <label htmlFor="sm-title-en">
                Tiêu đề tiếng Anh <span className="cf-required">*</span>
              </label>
              <input
                id="sm-title-en"
                className={`cf-input${errors.titleEn ? ' cf-input--error' : ''}`}
                value={form.titleEn}
                maxLength={200}
                placeholder="Ví dụ: Ordering Coffee at a Cafe"
                disabled={saving}
                onChange={(e) => setField('titleEn', e.target.value)}
              />
              {errors.titleEn && <span className="cf-error">{errors.titleEn}</span>}
            </div>

            <div className="cf-field">
              <span className="cf-label" id="sm-cefr-label">
                Trình độ CEFR <span className="cf-required">*</span>
              </span>
              <div className="cf-segmented" role="radiogroup" aria-labelledby="sm-cefr-label">
                {CEFR_LEVELS.map((level) => {
                  const selected = form.cefrLevel === level
                  return (
                    <label
                      key={level}
                      className={`cf-segment${selected ? ' cf-segment--selected' : ''}`}
                    >
                      <input
                        type="radio"
                        name="cefrLevel"
                        value={level}
                        checked={selected}
                        disabled={saving}
                        onChange={() => setField('cefrLevel', level)}
                      />
                      {level}
                    </label>
                  )
                })}
              </div>
              {errors.cefrLevel && <span className="cf-error">{errors.cefrLevel}</span>}
            </div>

            <div className="cf-field">
              <label htmlFor="sm-topic">Chủ đề bài học (Topic)</label>
              <select
                id="sm-topic"
                className="cf-input"
                value={form.topicId}
                disabled={saving}
                onChange={(e) => setField('topicId', e.target.value ? Number(e.target.value) : '')}
              >
                <option value="">Chung (Không gán chủ đề)</option>
                {topics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nameVi || t.nameEn || `Chủ đề #${t.id}`}
                  </option>
                ))}
              </select>
            </div>

            <div className="cf-field">
              <label htmlFor="sm-ai-role">
                Nhân vật giao tiếp <span className="cf-required">*</span>
              </label>
              <input
                id="sm-ai-role"
                className={`cf-input${errors.aiRoleName ? ' cf-input--error' : ''}`}
                value={form.aiRoleName}
                maxLength={100}
                placeholder="Ví dụ: Barista Alex / Dr. Green / HR Manager David"
                disabled={saving}
                onChange={(e) => setField('aiRoleName', e.target.value)}
              />
              {errors.aiRoleName && <span className="cf-error">{errors.aiRoleName}</span>}
            </div>

            <div className="cf-field">
              <label htmlFor="sm-ai-avatar">
                URL ảnh đại diện nhân vật
              </label>
              <input
                id="sm-ai-avatar"
                className={`cf-input${errors.aiRoleAvatarUrl ? ' cf-input--error' : ''}`}
                value={form.aiRoleAvatarUrl}
                maxLength={500}
                placeholder="https://..."
                disabled={saving}
                onChange={(e) => setField('aiRoleAvatarUrl', e.target.value)}
              />
              {errors.aiRoleAvatarUrl && <span className="cf-error">{errors.aiRoleAvatarUrl}</span>}
            </div>

            <div className="cf-field cf-span-2">
              <label htmlFor="sm-context">
                Bối cảnh tình huống (Context Description) <span className="cf-required">*</span>
              </label>
              <textarea
                id="sm-context"
                className={`cf-input cf-textarea${errors.contextDescription ? ' cf-input--error' : ''}`}
                style={{ minHeight: '80px' }}
                value={form.contextDescription}
                maxLength={2000}
                placeholder="Mô tả hoàn cảnh diễn ra cuộc trò chuyện, ví dụ: Bạn đang ở một quán cà phê tại trung tâm New York và muốn gọi một món đồ uống đặc biệt cho bữa sáng..."
                disabled={saving}
                onChange={(e) => setField('contextDescription', e.target.value)}
              />
              <span className="cf-counter">{form.contextDescription.length}/2000</span>
              {errors.contextDescription && <span className="cf-error">{errors.contextDescription}</span>}
            </div>

            <div className="cf-field cf-span-2">
              <label htmlFor="sm-goal">
                Mục tiêu học viên cần đạt được (Goals) <span className="cf-required">*</span>
              </label>
              <textarea
                id="sm-goal"
                className={`cf-input cf-textarea${errors.goalDescription ? ' cf-input--error' : ''}`}
                style={{ minHeight: '80px' }}
                value={form.goalDescription}
                maxLength={2000}
                placeholder="Ví dụ: Gọi thành công 1 đồ uống nóng và 1 món bánh; Hỏi về phương thức thanh toán và xin mật khẩu WiFi..."
                disabled={saving}
                onChange={(e) => setField('goalDescription', e.target.value)}
              />
              <span className="cf-counter">{form.goalDescription.length}/2000</span>
              {errors.goalDescription && <span className="cf-error">{errors.goalDescription}</span>}
            </div>

            <div className="cf-field cf-span-2">
              <label htmlFor="sm-prompt">
                Chỉ dẫn phong cách hội thoại (System Prompt) <span className="cf-required">*</span>
              </label>
              <textarea
                id="sm-prompt"
                className={`cf-input cf-textarea${errors.aiSystemPrompt ? ' cf-input--error' : ''}`}
                style={{ minHeight: '100px', fontFamily: 'monospace', fontSize: '13px' }}
                value={form.aiSystemPrompt}
                maxLength={8000}
                placeholder="Chỉ dẫn phong cách phản hồi của AI, ví dụ: You are Barista Alex at a coffee shop. Speak friendly and concisely (max 2 sentences per turn). Ask clarifying questions if the customer's order is incomplete."
                disabled={saving}
                onChange={(e) => setField('aiSystemPrompt', e.target.value)}
              />
              <span className="cf-counter">{form.aiSystemPrompt.length}/8000</span>
              {errors.aiSystemPrompt && <span className="cf-error">{errors.aiSystemPrompt}</span>}
            </div>

            <div className="cf-field cf-span-2">
              <label>
                Các câu gợi ý đàm thoại (3 đến 5 câu) <span className="cf-required">*</span>
              </label>
              <div className="sm-hints-editor">
                {form.hints.map((hint, idx) => (
                  <div key={idx} className="sm-hint-row">
                    <span className="sm-hint-index">{idx + 1}</span>
                    <input
                      className="cf-input"
                      value={hint}
                      maxLength={250}
                      placeholder={`Câu gợi ý #${idx + 1} (ví dụ: Can I get an iced latte with oat milk, please?)`}
                      disabled={saving}
                      onChange={(e) => setHintAt(idx, e.target.value)}
                    />
                    <button
                      type="button"
                      className="sm-hint-remove-btn"
                      title="Xóa câu gợi ý"
                      aria-label="Xóa câu gợi ý"
                      disabled={saving || form.hints.length <= 3}
                      onClick={() => removeHintAt(idx)}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>

              {form.hints.length < 5 && (
                <button
                  type="button"
                  className="sm-hint-add-btn"
                  onClick={addHint}
                  disabled={saving}
                >
                  <Plus size={14} /> Thêm câu gợi ý ({form.hints.length}/5)
                </button>
              )}
              {errors.hints && <span className="cf-error">{errors.hints}</span>}
            </div>

            <ContentScopeField className="cf-field cf-span-2" value={form.contentScope} disabled={saving}
              onChange={scope => setField('contentScope', scope)} />

            <label className="cm-switch cf-switch cf-span-2">
              <input
                type="checkbox"
                checked={form.isActive}
                disabled={saving}
                onChange={(e) => setField('isActive', e.target.checked)}
              />
              <span className="cm-switch-track" aria-hidden="true"><i /></span>
              <span className="cm-switch-text">
                <strong>{form.isActive ? 'Đang mở (Học viên có thể nhìn thấy và luyện nói)' : 'Tạm ngưng (Ẩn khỏi ứng dụng học viên)'}</strong>
              </span>
            </label>

            {requiresReview && (
              <p className="sm-review-hint cf-span-2">
                Sau khi lưu, kịch bản chuyển sang trạng thái <strong>Chờ duyệt</strong>; học viên chỉ thấy kịch bản khi
                quản trị viên đã duyệt.
              </p>
            )}

            {globalError && (
              <div className="cc-modal-error cf-span-2" role="alert">
                <AlertTriangle size={15} style={{ flexShrink: 0 }} />
                <span>{globalError}</span>
              </div>
            )}
          </div>

          <footer className="cc-modal-footer">
            <Button variant="secondary" disabled={saving} onClick={onClose}>
              Hủy
            </Button>
            <Button
              type="submit"
              variant="primary"
              icon={<Save size={16} />}
              loading={saving}
              loadingText="Đang lưu..."
            >
              {isEdit ? 'Lưu thay đổi' : 'Tạo kịch bản'}
            </Button>
          </footer>
        </form>
      </section>
    </div>
  )
}
