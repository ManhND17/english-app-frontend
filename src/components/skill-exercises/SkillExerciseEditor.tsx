import { FormEvent, useMemo, useState } from 'react'
import { AlertCircle, ArrowDown, ArrowLeft, ArrowUp, BookOpen, Check, ChevronDown, ChevronsDownUp, ChevronsUpDown, Headphones, Plus, Save, SpellCheck, Trash2 } from 'lucide-react'
import Button from '../common/Button'
import SelectMenu from '../common/SelectMenu'
import { ApiError } from '../../lib/api'
import type { CefrLevel, Topic } from '../../types'
import type {
  ExerciseContentValidation,
  ExerciseItemType,
  GrammarPoint,
  PracticeSkill,
  SkillExerciseDetail,
  SkillExerciseItemPayload,
  SkillExerciseMatchSide,
  SkillExerciseOption,
  SkillExerciseUpsertPayload,
} from '../../skillExerciseTypes'
import ExerciseValidationPanel from './ExerciseValidationPanel'
import SkillExerciseStatusBadge, { skillLabels } from './SkillExerciseStatusBadge'
import ContentScopeField from '../common/ContentScopeField'
import type { ContentScope } from '../../types'
import GrammarReferenceSummary from '../content/GrammarReferenceSummary'

interface Props {
  exercise?: SkillExerciseDetail | null
  topics: Topic[]
  grammarPoints: GrammarPoint[]
  onCancel: () => void
  onSave: (payload: SkillExerciseUpsertPayload) => Promise<void>
  onGenerateAudio: (id: number) => Promise<SkillExerciseDetail>
}

const CEFR_LEVELS: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1']
const OPTION_KEYS = ['A', 'B', 'C', 'D']
const TYPE_LABELS: Record<ExerciseItemType, string> = {
  MULTIPLE_CHOICE: 'Trắc nghiệm', TRUE_FALSE_NG: 'Đúng / Sai', FILL_BLANK: 'Điền từ', MATCHING: 'Nối cặp',
  ERROR_CORRECTION: 'Sửa lỗi', ORDERING: 'Sắp xếp từ',
}
const ALLOWED_TYPES: Record<PracticeSkill, ExerciseItemType[]> = {
  READING: ['MULTIPLE_CHOICE', 'TRUE_FALSE_NG', 'FILL_BLANK', 'MATCHING'],
  LISTENING: ['MULTIPLE_CHOICE', 'TRUE_FALSE_NG', 'FILL_BLANK'],
  GRAMMAR: ['MULTIPLE_CHOICE', 'FILL_BLANK', 'ERROR_CORRECTION', 'ORDERING'],
}

const SKILL_CARDS: { value: PracticeSkill; icon: typeof BookOpen }[] = [
  { value: 'READING', icon: BookOpen },
  { value: 'LISTENING', icon: Headphones },
  { value: 'GRAMMAR', icon: SpellCheck },
]
function SKILL_ICON_OF(skill: PracticeSkill) {
  const Icon = SKILL_CARDS.find(card => card.value === skill)?.icon ?? BookOpen
  return <Icon size={15} />
}
const TRUE_FALSE_LABELS: Record<string, string> = { TRUE: 'Đúng (True)', FALSE: 'Sai (False)', NOT_GIVEN: 'Không có thông tin (Not given)' }

function wordCount(text: string) {
  const trimmed = text.trim()
  return trimmed ? trimmed.split(/\s+/).length : 0
}

function Required() {
  return <span className="cf-required"> *</span>
}

/** One line that stands for a collapsed question. */
function itemSummary(item: SkillExerciseItemPayload): string {
  const prompt = item.prompt
  const text = item.itemType === 'MULTIPLE_CHOICE' ? prompt.question
    : item.itemType === 'TRUE_FALSE_NG' ? prompt.statement
    : item.itemType === 'ORDERING' ? (Array.isArray(prompt.tokens) ? (prompt.tokens as string[]).join(' / ') : '')
    : item.itemType === 'MATCHING' ? (Array.isArray(prompt.left) ? `${(prompt.left as unknown[]).length} cặp cần nối` : '')
    : prompt.sentence
  return String(text ?? '').trim() || 'Chưa nhập nội dung'
}

function emptyItem(position: number, type: ExerciseItemType = 'MULTIPLE_CHOICE'): SkillExerciseItemPayload {
  const common = { position, itemType: type, expectedAnswer: '', acceptedAnswers: [], explanationVi: '' }
  switch (type) {
    case 'MULTIPLE_CHOICE': return { ...common, prompt: { question: '' }, options: OPTION_KEYS.map(key => ({ key, text: '' })) }
    case 'TRUE_FALSE_NG': return { ...common, prompt: { statement: '' }, options: null, expectedAnswer: 'TRUE' }
    case 'FILL_BLANK': return { ...common, prompt: { sentence: '', hint: '' }, options: null }
    case 'MATCHING': return { ...common, prompt: { left: [], right: [] }, options: null }
    case 'ERROR_CORRECTION': return { ...common, prompt: { sentence: '' }, options: null }
    case 'ORDERING': return { ...common, prompt: { tokens: [] }, options: null }
  }
}

function initialItems(exercise?: SkillExerciseDetail | null): SkillExerciseItemPayload[] {
  if (!exercise) return Array.from({ length: 5 }, (_, index) => emptyItem(index + 1))
  return exercise.items.map((item, index) => ({
    position: index + 1, itemType: item.itemType, prompt: { ...item.prompt },
    options: item.options ? item.options.map(option => ({ ...option })) : null,
    expectedAnswer: item.expectedAnswer, acceptedAnswers: item.acceptedAnswers ? [...item.acceptedAnswers] : [],
    explanationVi: item.explanationVi ?? '',
  }))
}

function sideText(value: unknown): string {
  if (!Array.isArray(value)) return ''
  return (value as SkillExerciseMatchSide[]).map(item => `${item.key}|${item.text}`).join('\n')
}

function parseSide(value: string): SkillExerciseMatchSide[] {
  return value.split('\n').map(line => line.trim()).filter(Boolean).map(line => {
    const separator = line.indexOf('|')
    return separator < 0 ? { key: line, text: '' } : { key: line.slice(0, separator).trim(), text: line.slice(separator + 1).trim() }
  })
}

function errorValidation(data: unknown): ExerciseContentValidation | null {
  if (!data || typeof data !== 'object') return null
  const value = data as Partial<ExerciseContentValidation>
  return Array.isArray(value.errors) && Array.isArray(value.warnings)
    ? { valid: Boolean(value.valid), errors: value.errors, warnings: value.warnings }
    : null
}

export default function SkillExerciseEditor({ exercise, topics, grammarPoints, onCancel, onSave, onGenerateAudio }: Props) {
  const [skill, setSkill] = useState<PracticeSkill>(exercise?.skill ?? 'READING')
  const [cefrLevel, setCefrLevel] = useState<CefrLevel>(exercise?.cefrLevel ?? 'A1')
  const [topicId, setTopicId] = useState<number | ''>(exercise?.topicId ?? '')
  const [grammarPointId, setGrammarPointId] = useState<number | ''>(exercise?.grammarPointId ?? '')
  const [title, setTitle] = useState(exercise?.title ?? '')
  const [passage, setPassage] = useState(exercise?.passage ?? '')
  const [transcript, setTranscript] = useState(exercise?.transcript ?? '')
  const [estimatedMinutes, setEstimatedMinutes] = useState(exercise?.estimatedMinutes ?? 5)
  const [contentScope, setContentScope] = useState<ContentScope>(exercise?.contentScope ?? 'SYSTEM')
  const [items, setItems] = useState<SkillExerciseItemPayload[]>(() => initialItems(exercise))
  const [saving, setSaving] = useState(false)
  const [audioBusy, setAudioBusy] = useState(false)
  const [audio, setAudio] = useState({ url: exercise?.audioUrl ?? null, duration: exercise?.audioDurationSeconds ?? null })
  // Validation is only authoritative for the payload most recently sent to the server.
  // Do not display the saved exercise validation while the editor can already contain local changes.
  const [validation, setValidation] = useState<ExerciseContentValidation | null>(null)
  const [error, setError] = useState('')
  // Positions (0-based) of the questions folded down to their one-line summary.
  const [collapsed, setCollapsed] = useState<Set<number>>(() => new Set())

  function toggleCollapsed(index: number) {
    setCollapsed(current => {
      const next = new Set(current)
      if (!next.delete(index)) next.add(index)
      return next
    })
  }

  const selectedGrammarPoint = grammarPoints.find(point => point.id === grammarPointId)
  const grammarOptions = useMemo(() => grammarPoints.filter(point => point.cefrLevel === cefrLevel), [grammarPoints, cefrLevel])
  const transcriptChanged = Boolean(exercise?.audioUrl && transcript.trim() !== (exercise.transcript ?? '').trim())

  function replaceItem(index: number, next: SkillExerciseItemPayload) {
    setItems(current => current.map((item, at) => at === index ? next : item))
  }

  function patchItem(index: number, patch: Partial<SkillExerciseItemPayload>) {
    replaceItem(index, { ...items[index], ...patch })
  }

  function patchPrompt(index: number, key: string, value: unknown) {
    replaceItem(index, { ...items[index], prompt: { ...items[index].prompt, [key]: value } })
  }

  function changeSkill(next: PracticeSkill) {
    if (next === skill) return
    setSkill(next)
    if (next === 'GRAMMAR' && !grammarPoints.some(point => point.cefrLevel === cefrLevel)) {
      setCefrLevel(grammarPoints[0]?.cefrLevel ?? 'A1')
    }
    setTopicId('')
    setGrammarPointId('')
    setPassage('')
    setTranscript('')
    setAudio({ url: null, duration: null })
    setItems(Array.from({ length: 5 }, (_, index) => emptyItem(index + 1, ALLOWED_TYPES[next][0])))
    setValidation(null)
  }

  function changeGrammarPoint(value: number | '') {
    setGrammarPointId(value)
    const point = grammarPoints.find(candidate => candidate.id === value)
    if (point?.summaryVi) setPassage(point.summaryVi)
  }

  function moveItem(index: number, direction: -1 | 1) {
    const target = index + direction
    if (target < 0 || target >= items.length) return
    setItems(current => {
      const copy = [...current]
      ;[copy[index], copy[target]] = [copy[target], copy[index]]
      return copy.map((item, at) => ({ ...item, position: at + 1 }))
    })
    setCollapsed(current => {
      const next = new Set([...current].filter(at => at !== index && at !== target))
      if (current.has(index)) next.add(target)
      if (current.has(target)) next.add(index)
      return next
    })
  }

  function removeItem(index: number) {
    if (items.length <= 5) { setError('Bài luyện phải có ít nhất 5 câu hỏi.'); return }
    setItems(current => current.filter((_, at) => at !== index).map((item, at) => ({ ...item, position: at + 1 })))
    setCollapsed(current => new Set([...current].filter(at => at !== index).map(at => at > index ? at - 1 : at)))
  }

  function localError(): string | null {
    if (!title.trim()) return 'Vui lòng nhập tiêu đề bài luyện.'
    if (skill === 'GRAMMAR' ? !grammarPointId : !topicId) return skill === 'GRAMMAR' ? 'Vui lòng chọn chủ điểm ngữ pháp.' : 'Vui lòng chọn chủ đề.'
    if (skill === 'LISTENING' ? !transcript.trim() : !passage.trim()) return skill === 'LISTENING' ? 'Vui lòng nhập transcript.' : 'Vui lòng nhập nội dung bài.'
    if (items.length < 5 || items.length > 8) return 'Bài luyện phải có từ 5 đến 8 câu hỏi.'
    if (items.some(item => !item.expectedAnswer.trim())) return 'Mỗi câu hỏi phải có đáp án chuẩn.'
    return null
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    const issue = localError()
    if (issue) { setError(issue); return }
    setSaving(true)
    setError('')
    setValidation(null)
    const payload: SkillExerciseUpsertPayload = {
      skill, cefrLevel, title: title.trim(), estimatedMinutes, contentScope,
      topicId: skill === 'GRAMMAR' ? null : Number(topicId),
      grammarPointId: skill === 'GRAMMAR' ? Number(grammarPointId) : null,
      passage: skill === 'LISTENING' ? null : passage.trim(),
      transcript: skill === 'LISTENING' ? transcript.trim() : null,
      lockVersion: exercise?.lockVersion ?? null,
      items: items.map((item, index) => ({
        ...item, position: index + 1, expectedAnswer: item.expectedAnswer.trim(),
        explanationVi: item.explanationVi?.trim() || null,
        acceptedAnswers: item.acceptedAnswers?.map(answer => answer.trim()).filter(Boolean) ?? [],
      })),
    }
    try {
      await onSave(payload)
    } catch (err) {
      if (err instanceof ApiError) {
        const structured = errorValidation(err.data)
        if (structured) setValidation(structured)
      }
      setError(err instanceof Error ? err.message : 'Không thể lưu bài luyện.')
    } finally {
      setSaving(false)
    }
  }

  async function generateAudio() {
    if (!exercise) return
    setAudioBusy(true)
    setError('')
    try {
      const updated = await onGenerateAudio(exercise.id)
      setAudio({ url: updated.audioUrl ?? null, duration: updated.audioDurationSeconds ?? null })
      setValidation(updated.publishValidation)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể sinh audio.')
    } finally {
      setAudioBusy(false)
    }
  }

  const isPublished = exercise?.status === 'PUBLISHED'
  const saveLabel = isPublished ? 'Tạo bản nháp mới' : 'Lưu bản nháp'
  const answeredCount = items.filter(item => item.expectedAnswer.trim()).length
  const bodyText = skill === 'LISTENING' ? transcript : passage
  const bodyWords = wordCount(bodyText)

  return (
    <form className="se-editor" onSubmit={submit}>
      <header className="se-editor-header">
        <div className="se-editor-title">
          <button type="button" className="se-back-icon" aria-label="Quay lại danh sách" title="Quay lại danh sách" onClick={onCancel}><ArrowLeft size={18} /></button>
          <h2>{exercise ? 'Chỉnh sửa bài luyện' : 'Tạo bài luyện'}</h2>
          {exercise && <>
            <SkillExerciseStatusBadge status={exercise.status} />
            <span className="se-version-chip" title={isPublished ? 'Bài đã xuất bản: khi lưu sẽ tạo bản nháp mới' : undefined}>Phiên bản {exercise.version}</span>
          </>}
        </div>
        <div className="se-editor-actions">
          <span className="se-footer-summary">{items.length} câu · {answeredCount}/{items.length} có đáp án</span>
          <Button variant="secondary" disabled={saving} onClick={onCancel}>Hủy</Button>
          <Button type="submit" loading={saving} loadingText="Đang lưu…" icon={<Save size={16} />}>{saveLabel}</Button>
        </div>
      </header>

      {error && <div className="se-inline-error" role="alert">{error}</div>}
      <ExerciseValidationPanel validation={validation} />

      <section className="se-card">
        <h3>Thông tin bài luyện</h3>

        <div className="se-form-grid se-meta-grid">
          <label className="se-field se-field--full">
            <span>Tiêu đề<Required /></span>
            <input value={title} maxLength={200} placeholder="Ví dụ: A day at the farmers' market" onChange={event => setTitle(event.target.value)} />
          </label>

          <div className="se-field">
            <span>Kỹ năng<Required /></span>
            {exercise ? (
              <span className="se-skill-fixed">{SKILL_ICON_OF(skill)}{skillLabels[skill]}</span>
            ) : (
              <div className="se-segmented" role="radiogroup" aria-label="Kỹ năng">
                {SKILL_CARDS.map(({ value, icon: Icon }) => (
                  <button key={value} type="button" role="radio" aria-checked={skill === value}
                    className={skill === value ? 'se-segmented--active' : undefined}
                    onClick={() => changeSkill(value)}><Icon size={15} />{skillLabels[value]}</button>
                ))}
              </div>
            )}
          </div>

          <div className="se-field">
            <span>Trình độ CEFR<Required /></span>
            <div className="se-segmented" role="radiogroup" aria-label="Trình độ CEFR">
              {CEFR_LEVELS.map(level => (
                <button
                  key={level}
                  type="button"
                  role="radio"
                  aria-checked={cefrLevel === level}
                  className={cefrLevel === level ? 'se-segmented--active' : undefined}
                  disabled={skill === 'GRAMMAR' && !grammarPoints.some(point => point.cefrLevel === level)}
                  onClick={() => { setCefrLevel(level); setGrammarPointId('') }}
                >{level}</button>
              ))}
            </div>
          </div>

          {skill === 'GRAMMAR' ? (
            <div className="se-field">
              <span>Chủ điểm ngữ pháp<Required /></span>
              <SelectMenu
                block
                label="Chủ điểm ngữ pháp"
                placeholder="Chọn chủ điểm"
                options={grammarOptions.map(point => ({ value: point.id, label: point.nameVi, badge: point.code }))}
                value={grammarPointId}
                noOptionsText={`Chưa có chủ điểm cho bậc ${cefrLevel}`}
                onChange={value => changeGrammarPoint(value)}
              />
              {selectedGrammarPoint && (
                <small><GrammarReferenceSummary reference={selectedGrammarPoint.reference} /></small>
              )}
            </div>
          ) : (
            <div className="se-field">
              <span>Chủ đề<Required /></span>
              <SelectMenu
                block
                label="Chủ đề"
                placeholder="Chọn chủ đề"
                options={topics.map(topic => ({ value: topic.id, label: topic.nameVi }))}
                value={topicId}
                onChange={value => setTopicId(value)}
              />
            </div>
          )}

          <ContentScopeField className="se-field" value={contentScope} onChange={setContentScope} />

          <label className="se-field">
            <span>Thời gian dự kiến</span>
            <div className="se-input-suffix">
              <input type="number" min={1} max={30} value={estimatedMinutes} onChange={event => setEstimatedMinutes(Number(event.target.value))} />
              <em>phút</em>
            </div>
          </label>

          <label className="se-field se-field--full">
            <span>{skill === 'LISTENING' ? 'Transcript' : skill === 'GRAMMAR' ? 'Tóm tắt quy tắc' : 'Đoạn đọc'}<Required /></span>
            {skill === 'LISTENING' ? (
              <textarea rows={9} value={transcript} onChange={event => setTranscript(event.target.value)}
                placeholder={'Độc thoại viết bình thường, hoặc hội thoại:\nA: Good morning.\nB: Good morning.'} />
            ) : (
              <textarea rows={9} value={passage} onChange={event => setPassage(event.target.value)}
                placeholder={skill === 'GRAMMAR' ? 'Chọn chủ điểm để điền sẵn tóm tắt, hoặc tự viết.' : 'Dán hoặc viết đoạn văn tiếng Anh.'} />
            )}
            <span className="se-field-foot">
              <small>{skill === 'LISTENING' ? '75–300 từ. Nếu dùng A:/B:, tất cả dòng hội thoại phải có nhãn.' : ''}</small>
              <small className={skill === 'LISTENING' && bodyWords > 0 && (bodyWords < 75 || bodyWords > 300) ? 'se-count--warn' : undefined}>{bodyWords} từ</small>
            </span>
          </label>
        </div>
      </section>

      {skill === 'LISTENING' && exercise && exercise.status === 'DRAFT' && (
        <section className="se-card se-audio-editor">
          <div>
            <h3>Audio bài nghe</h3>
            <p>{audio.url ? `${audio.duration ?? '—'} giây · audio do server quản lý` : 'Chưa có audio. Hãy lưu transcript hợp lệ trước khi sinh.'}</p>
            {transcriptChanged && <p className="se-result-warning">Transcript đã thay đổi. Khi lưu, audio hiện tại sẽ bị hủy liên kết.</p>}
          </div>
          <div>
            {audio.url && !transcriptChanged && <audio controls preload="metadata" src={audio.url}>Trình duyệt không hỗ trợ audio.</audio>}
            <Button type="button" loading={audioBusy} disabled={transcriptChanged} onClick={generateAudio} icon={<Headphones size={16} />}>{audio.url ? 'Sinh lại audio' : 'Sinh audio'}</Button>
          </div>
        </section>
      )}

      <section className="se-card">
        <div className="se-section-heading">
          <div>
            <h3>Câu hỏi</h3>
          </div>
          <div className="se-section-actions">
            <Button type="button" variant="ghost" icon={collapsed.size === items.length ? <ChevronsUpDown size={16} /> : <ChevronsDownUp size={16} />}
              onClick={() => setCollapsed(collapsed.size === items.length ? new Set() : new Set(items.map((_, at) => at)))}>
              {collapsed.size === items.length ? 'Mở tất cả' : 'Thu gọn tất cả'}</Button>
            <Button type="button" variant="secondary" disabled={items.length >= 8}
            onClick={() => setItems(current => [...current, emptyItem(current.length + 1, ALLOWED_TYPES[skill][0])])} icon={<Plus size={16} />}>Thêm câu</Button>
          </div>
        </div>

        <div className="se-item-list">{items.map((item, index) => {
          const missingAnswer = !item.expectedAnswer.trim()
          const folded = collapsed.has(index)
          return (
            <article className={`se-item-editor${missingAnswer ? ' se-item-editor--incomplete' : ''}${folded ? ' se-item-editor--collapsed' : ''}`} key={`${item.position}-${index}`}>
              <header>
                <span className="se-item-number">{index + 1}</span>
                <div className="se-item-type">
                  <SelectMenu
                    block
                    label={`Loại câu hỏi câu ${index + 1}`}
                    options={ALLOWED_TYPES[skill].map(type => ({ value: type, label: TYPE_LABELS[type] }))}
                    value={item.itemType}
                    onChange={value => { if (value && value !== item.itemType) replaceItem(index, emptyItem(index + 1, value)) }}
                  />
                </div>
                {missingAnswer && <span className="se-item-missing"><AlertCircle size={13} /> Thiếu đáp án</span>}
                <div className="se-item-actions">
                  <Button type="button" size="icon" variant="ghost" disabled={index === 0} onClick={() => moveItem(index, -1)} icon={<ArrowUp size={15} />} aria-label="Đưa câu lên" title="Đưa lên" />
                  <Button type="button" size="icon" variant="ghost" disabled={index === items.length - 1} onClick={() => moveItem(index, 1)} icon={<ArrowDown size={15} />} aria-label="Đưa câu xuống" title="Đưa xuống" />
                  <Button type="button" size="icon" variant="ghost" className="cc-danger-button" disabled={items.length <= 5} onClick={() => removeItem(index)} icon={<Trash2 size={15} />} aria-label="Xóa câu" title={items.length <= 5 ? 'Cần ít nhất 5 câu' : 'Xóa câu'} />
                  <Button type="button" size="icon" variant="ghost" className="se-collapse-toggle" aria-expanded={!folded}
                    onClick={() => toggleCollapsed(index)} icon={<ChevronDown size={16} />}
                    aria-label={folded ? 'Mở rộng câu hỏi' : 'Thu gọn câu hỏi'} title={folded ? 'Mở rộng' : 'Thu gọn'} />
                </div>
              </header>

              {folded ? (
                <button type="button" className="se-item-summary" onClick={() => toggleCollapsed(index)}>{itemSummary(item)}</button>
              ) : <div className="se-form-grid">
                {item.itemType === 'MULTIPLE_CHOICE' && <>
                  <label className="se-field se-field--full"><span>Câu hỏi<Required /></span>
                    <textarea rows={2} value={String(item.prompt.question ?? '')} onChange={event => patchPrompt(index, 'question', event.target.value)} /></label>
                  <div className="se-field se-field--full">
                    <span>Các lựa chọn <small>· bấm vào chữ cái để chọn đáp án đúng</small></span>
                    <div className="se-options-editor">{OPTION_KEYS.map((key, optionIndex) => {
                      const options = (item.options ?? []) as SkillExerciseOption[]
                      const correct = item.expectedAnswer === key
                      return (
                        <div className={`se-option-field${correct ? ' se-option-field--correct' : ''}`} key={key}>
                          <button type="button" className="se-option-key" aria-pressed={correct} title={correct ? 'Đáp án đúng' : `Chọn ${key} là đáp án đúng`}
                            onClick={() => patchItem(index, { expectedAnswer: key })}>{correct ? <Check size={15} /> : key}</button>
                          <input value={options[optionIndex]?.text ?? ''} aria-label={`Lựa chọn ${key}`} placeholder={`Lựa chọn ${key}`}
                            onChange={event => patchItem(index, { options: OPTION_KEYS.map((optionKey, at) => ({ key: optionKey, text: at === optionIndex ? event.target.value : options[at]?.text ?? '' })) })} />
                        </div>
                      )
                    })}</div>
                  </div>
                </>}

                {item.itemType === 'TRUE_FALSE_NG' && <>
                  <label className="se-field se-field--full"><span>Mệnh đề<Required /></span>
                    <textarea rows={2} value={String(item.prompt.statement ?? '')} onChange={event => patchPrompt(index, 'statement', event.target.value)} /></label>
                  <div className="se-field se-field--full">
                    <span>Đáp án<Required /></span>
                    <div className="se-segmented se-segmented--answer" role="radiogroup" aria-label="Đáp án">
                      {(skill === 'READING' ? ['TRUE', 'FALSE', 'NOT_GIVEN'] : ['TRUE', 'FALSE']).map(value => (
                        <button key={value} type="button" role="radio" aria-checked={item.expectedAnswer === value}
                          className={item.expectedAnswer === value ? 'se-segmented--active' : undefined}
                          onClick={() => patchItem(index, { expectedAnswer: value })}>{TRUE_FALSE_LABELS[value]}</button>
                      ))}
                    </div>
                  </div>
                </>}

                {item.itemType === 'FILL_BLANK' && <>
                  <label className="se-field se-field--full"><span>Câu có đúng một chỗ trống ___<Required /></span>
                    <textarea rows={2} value={String(item.prompt.sentence ?? '')} placeholder="She ___ to school every day." onChange={event => patchPrompt(index, 'sentence', event.target.value)} /></label>
                  <label className="se-field"><span>Đáp án chuẩn<Required /></span>
                    <input value={item.expectedAnswer} placeholder="goes" onChange={event => patchItem(index, { expectedAnswer: event.target.value })} /></label>
                  <label className="se-field"><span>Đáp án thay thế</span>
                    <input value={(item.acceptedAnswers ?? []).join(', ')} placeholder="Cách nhau bằng dấu phẩy" onChange={event => patchItem(index, { acceptedAnswers: event.target.value.split(',') })} /></label>
                  <label className="se-field"><span>Gợi ý</span>
                    <input value={String(item.prompt.hint ?? '')} placeholder="Không bắt buộc, ví dụ: (go)" onChange={event => patchPrompt(index, 'hint', event.target.value)} /></label>
                </>}

                {item.itemType === 'MATCHING' && <>
                  <label className="se-field"><span>Vế trái<Required /> <small>· mỗi dòng key|nội dung</small></span>
                    <textarea rows={5} value={sideText(item.prompt.left)} placeholder={'1|apple\n2|book'} onChange={event => patchPrompt(index, 'left', parseSide(event.target.value))} /></label>
                  <label className="se-field"><span>Vế phải<Required /> <small>· mỗi dòng key|nội dung</small></span>
                    <textarea rows={5} value={sideText(item.prompt.right)} placeholder={'a|quyển sách\nb|quả táo'} onChange={event => patchPrompt(index, 'right', parseSide(event.target.value))} /></label>
                  <label className="se-field"><span>Đáp án nối<Required /></span>
                    <input value={item.expectedAnswer} placeholder="1-b,2-a" onChange={event => patchItem(index, { expectedAnswer: event.target.value })} /></label>
                </>}

                {item.itemType === 'ERROR_CORRECTION' && <>
                  <label className="se-field se-field--full"><span>Câu có lỗi<Required /></span>
                    <textarea rows={2} value={String(item.prompt.sentence ?? '')} placeholder="He go to school yesterday." onChange={event => patchPrompt(index, 'sentence', event.target.value)} /></label>
                  <label className="se-field se-field--wide"><span>Từ/cụm từ đúng thay cho chỗ sai<Required /></span>
                    <input value={item.expectedAnswer} placeholder="went" onChange={event => patchItem(index, { expectedAnswer: event.target.value })} /></label>
                </>}

                {item.itemType === 'ORDERING' && <>
                  <label className="se-field"><span>Các từ cần sắp xếp<Required /> <small>· mỗi dòng một từ</small></span>
                    <textarea rows={4} value={Array.isArray(item.prompt.tokens) ? (item.prompt.tokens as string[]).join('\n') : ''} placeholder={'school\nto\nI\ngo'}
                      onChange={event => patchPrompt(index, 'tokens', event.target.value.split('\n').map(value => value.trim()).filter(Boolean))} /></label>
                  <label className="se-field se-field--wide"><span>Câu hoàn chỉnh<Required /></span>
                    <input value={item.expectedAnswer} placeholder="I go to school" onChange={event => patchItem(index, { expectedAnswer: event.target.value })} /></label>
                </>}

                <label className="se-field se-field--full"><span>Giải thích tiếng Việt</span>
                  <textarea rows={2} value={item.explanationVi ?? ''} onChange={event => patchItem(index, { explanationVi: event.target.value })} />
                  <small>Có thể lưu nháp khi còn thiếu, nhưng bắt buộc trước khi xuất bản.</small></label>
              </div>}
            </article>
          )
        })}</div>
      </section>
    </form>
  )
}
