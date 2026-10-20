import { FormEvent, useMemo, useState } from 'react'
import { ArrowDown, ArrowLeft, ArrowUp, Headphones, Plus, Save, Trash2 } from 'lucide-react'
import Button from '../common/Button'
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
import { skillLabels } from './SkillExerciseStatusBadge'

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
  const [items, setItems] = useState<SkillExerciseItemPayload[]>(() => initialItems(exercise))
  const [saving, setSaving] = useState(false)
  const [audioBusy, setAudioBusy] = useState(false)
  const [audio, setAudio] = useState({ url: exercise?.audioUrl ?? null, duration: exercise?.audioDurationSeconds ?? null })
  // Validation is only authoritative for the payload most recently sent to the server.
  // Do not display the saved exercise validation while the editor can already contain local changes.
  const [validation, setValidation] = useState<ExerciseContentValidation | null>(null)
  const [error, setError] = useState('')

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
  }

  function removeItem(index: number) {
    if (items.length <= 5) { setError('Bài luyện phải có ít nhất 5 câu hỏi.'); return }
    setItems(current => current.filter((_, at) => at !== index).map((item, at) => ({ ...item, position: at + 1 })))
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
      skill, cefrLevel, title: title.trim(), estimatedMinutes,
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

  return (
    <form className="se-editor" onSubmit={submit}>
      <header className="se-editor-header">
        <div><button type="button" className="se-back-link" onClick={onCancel}><ArrowLeft size={16} /> Quay lại danh sách</button><h2>{exercise ? (exercise.status === 'PUBLISHED' ? 'Tạo phiên bản mới' : 'Chỉnh sửa bản nháp') : 'Tạo bài luyện thủ công'}</h2>{exercise && <p>#{exercise.id} · phiên bản {exercise.version} · {exercise.status}</p>}</div>
        <div className="se-editor-actions"><Button variant="secondary" disabled={saving} onClick={onCancel}>Hủy</Button><Button type="submit" loading={saving} loadingText="Đang lưu…" icon={<Save size={16} />}>{exercise?.status === 'PUBLISHED' ? 'Tạo bản nháp mới' : 'Lưu bản nháp'}</Button></div>
      </header>

      {error && <div className="se-inline-error" role="alert">{error}</div>}
      <ExerciseValidationPanel validation={validation} />

      <section className="se-card"><h3>Thông tin bài luyện</h3><div className="se-form-grid">
        <label className="se-field"><span>Kỹ năng</span><select value={skill} disabled={exercise?.status === 'PUBLISHED'} onChange={event => changeSkill(event.target.value as PracticeSkill)}>{(Object.keys(skillLabels) as PracticeSkill[]).map(value => <option key={value} value={value}>{skillLabels[value]}</option>)}</select></label>
        <label className="se-field"><span>CEFR</span><select value={cefrLevel} onChange={event => { setCefrLevel(event.target.value as CefrLevel); setGrammarPointId('') }}>{CEFR_LEVELS.map(level => <option key={level} value={level} disabled={skill === 'GRAMMAR' && !grammarPoints.some(point => point.cefrLevel === level)}>{level}</option>)}</select></label>
        <label className="se-field"><span>Thời gian dự kiến</span><input type="number" min={1} max={30} value={estimatedMinutes} onChange={event => setEstimatedMinutes(Number(event.target.value))} /></label>
        {skill === 'GRAMMAR' ? <label className="se-field se-field--wide"><span>Chủ điểm ngữ pháp</span><select value={grammarPointId} required onChange={event => changeGrammarPoint(event.target.value ? Number(event.target.value) : '')}><option value="">Chọn chủ điểm</option>{grammarOptions.map(point => <option key={point.id} value={point.id}>{point.nameVi} ({point.code})</option>)}</select></label> : <label className="se-field se-field--wide"><span>Chủ đề</span><select value={topicId} required onChange={event => setTopicId(event.target.value ? Number(event.target.value) : '')}><option value="">Chọn chủ đề</option>{topics.map(topic => <option key={topic.id} value={topic.id}>{topic.nameVi}</option>)}</select></label>}
        <label className="se-field se-field--full"><span>Tiêu đề</span><input value={title} maxLength={200} onChange={event => setTitle(event.target.value)} /></label>
        {skill === 'LISTENING' ? <label className="se-field se-field--full"><span>Transcript</span><textarea rows={9} value={transcript} onChange={event => setTranscript(event.target.value)} placeholder={'Độc thoại viết bình thường, hoặc hội thoại:\nA: Good morning.\nB: Good morning.'} /><small>75–300 từ. Nếu dùng A:/B:, tất cả dòng hội thoại phải có nhãn.</small></label> : <label className="se-field se-field--full"><span>{skill === 'GRAMMAR' ? 'Tóm tắt quy tắc' : 'Đoạn đọc'}</span><textarea rows={9} value={passage} onChange={event => setPassage(event.target.value)} /></label>}
      </div></section>

      {skill === 'LISTENING' && exercise && exercise.status === 'DRAFT' && <section className="se-card se-audio-editor"><div><h3>Audio bài nghe</h3><p>{audio.url ? `${audio.duration ?? '—'} giây · audio do server quản lý` : 'Chưa có audio. Hãy lưu transcript hợp lệ trước khi sinh.'}</p>{transcriptChanged && <p className="se-result-warning">Transcript đã thay đổi. Khi lưu, audio hiện tại sẽ bị hủy liên kết.</p>}</div><div>{audio.url && !transcriptChanged && <audio controls preload="metadata" src={audio.url}>Trình duyệt không hỗ trợ audio.</audio>}<Button type="button" loading={audioBusy} disabled={transcriptChanged} onClick={generateAudio} icon={<Headphones size={16} />}>{audio.url ? 'Sinh lại audio' : 'Sinh audio'}</Button></div></section>}

      <section className="se-card"><div className="se-section-heading"><div><h3>Câu hỏi</h3><p>Yêu cầu 5–8 câu. Đáp án và giải thích chỉ hiển thị cho học viên sau khi nộp.</p></div><Button type="button" variant="secondary" disabled={items.length >= 8} onClick={() => setItems(current => [...current, emptyItem(current.length + 1, ALLOWED_TYPES[skill][0])])} icon={<Plus size={16} />}>Thêm câu</Button></div>
        <div className="se-item-list">{items.map((item, index) => (
          <article className="se-item-editor" key={`${item.position}-${index}`}>
            <header><strong>Câu {index + 1}</strong><select value={item.itemType} onChange={event => replaceItem(index, emptyItem(index + 1, event.target.value as ExerciseItemType))}>{ALLOWED_TYPES[skill].map(type => <option key={type} value={type}>{TYPE_LABELS[type]}</option>)}</select><div className="se-item-actions"><Button type="button" size="icon" variant="ghost" disabled={index === 0} onClick={() => moveItem(index, -1)} icon={<ArrowUp size={15} />} aria-label="Đưa câu lên" /><Button type="button" size="icon" variant="ghost" disabled={index === items.length - 1} onClick={() => moveItem(index, 1)} icon={<ArrowDown size={15} />} aria-label="Đưa câu xuống" /><Button type="button" size="icon" variant="ghost" disabled={items.length <= 5} onClick={() => removeItem(index)} icon={<Trash2 size={15} />} aria-label="Xóa câu" /></div></header>
            <div className="se-form-grid">
              {item.itemType === 'MULTIPLE_CHOICE' && <><label className="se-field se-field--full"><span>Câu hỏi</span><textarea rows={2} value={String(item.prompt.question ?? '')} onChange={event => patchPrompt(index, 'question', event.target.value)} /></label><div className="se-options-editor">{OPTION_KEYS.map((key, optionIndex) => { const options = (item.options ?? []) as SkillExerciseOption[]; return <label className="se-option-field" key={key}><span>{key}</span><input value={options[optionIndex]?.text ?? ''} onChange={event => patchItem(index, { options: OPTION_KEYS.map((optionKey, at) => ({ key: optionKey, text: at === optionIndex ? event.target.value : options[at]?.text ?? '' })) })} /></label> })}</div><label className="se-field"><span>Đáp án đúng</span><select value={item.expectedAnswer} onChange={event => patchItem(index, { expectedAnswer: event.target.value })}><option value="">Chọn đáp án</option>{OPTION_KEYS.map(key => <option key={key}>{key}</option>)}</select></label></>}
              {item.itemType === 'TRUE_FALSE_NG' && <><label className="se-field se-field--full"><span>Mệnh đề</span><textarea rows={2} value={String(item.prompt.statement ?? '')} onChange={event => patchPrompt(index, 'statement', event.target.value)} /></label><label className="se-field"><span>Đáp án</span><select value={item.expectedAnswer} onChange={event => patchItem(index, { expectedAnswer: event.target.value })}><option value="TRUE">TRUE</option><option value="FALSE">FALSE</option>{skill === 'READING' && <option value="NOT_GIVEN">NOT GIVEN</option>}</select></label></>}
              {item.itemType === 'FILL_BLANK' && <><label className="se-field se-field--full"><span>Câu có đúng một chỗ trống ___</span><textarea rows={2} value={String(item.prompt.sentence ?? '')} onChange={event => patchPrompt(index, 'sentence', event.target.value)} /></label><label className="se-field"><span>Gợi ý (không bắt buộc)</span><input value={String(item.prompt.hint ?? '')} onChange={event => patchPrompt(index, 'hint', event.target.value)} /></label><label className="se-field"><span>Đáp án chuẩn</span><input value={item.expectedAnswer} onChange={event => patchItem(index, { expectedAnswer: event.target.value })} /></label><label className="se-field se-field--wide"><span>Đáp án thay thế, cách nhau bằng dấu phẩy</span><input value={(item.acceptedAnswers ?? []).join(', ')} onChange={event => patchItem(index, { acceptedAnswers: event.target.value.split(',') })} /></label></>}
              {item.itemType === 'MATCHING' && <><label className="se-field"><span>Vế trái, mỗi dòng key|nội dung</span><textarea rows={5} value={sideText(item.prompt.left)} onChange={event => patchPrompt(index, 'left', parseSide(event.target.value))} /></label><label className="se-field"><span>Vế phải, mỗi dòng key|nội dung</span><textarea rows={5} value={sideText(item.prompt.right)} onChange={event => patchPrompt(index, 'right', parseSide(event.target.value))} /></label><label className="se-field se-field--wide"><span>Mapping đáp án, ví dụ 1-c,2-a,3-b</span><input value={item.expectedAnswer} onChange={event => patchItem(index, { expectedAnswer: event.target.value })} /></label></>}
              {item.itemType === 'ERROR_CORRECTION' && <><label className="se-field se-field--full"><span>Câu có lỗi</span><textarea rows={2} value={String(item.prompt.sentence ?? '')} onChange={event => patchPrompt(index, 'sentence', event.target.value)} /></label><label className="se-field se-field--wide"><span>Từ/cụm từ đúng thay cho chỗ sai</span><input value={item.expectedAnswer} onChange={event => patchItem(index, { expectedAnswer: event.target.value })} /></label></>}
              {item.itemType === 'ORDERING' && <><label className="se-field se-field--full"><span>Các token, mỗi dòng một token</span><textarea rows={4} value={Array.isArray(item.prompt.tokens) ? (item.prompt.tokens as string[]).join('\n') : ''} onChange={event => patchPrompt(index, 'tokens', event.target.value.split('\n').map(value => value.trim()).filter(Boolean))} /></label><label className="se-field se-field--wide"><span>Câu hoàn chỉnh</span><input value={item.expectedAnswer} onChange={event => patchItem(index, { expectedAnswer: event.target.value })} /></label></>}
              <label className="se-field se-field--full"><span>Giải thích tiếng Việt</span><textarea rows={2} value={item.explanationVi ?? ''} onChange={event => patchItem(index, { explanationVi: event.target.value })} /><small>Có thể lưu draft khi thiếu, nhưng bắt buộc trước khi publish.</small></label>
            </div>
          </article>
        ))}</div>
      </section>

      <footer className="se-editor-footer"><Button variant="secondary" disabled={saving} onClick={onCancel}>Hủy</Button><Button type="submit" loading={saving} loadingText="Đang lưu…" icon={<Save size={16} />}>Lưu bản nháp</Button></footer>
    </form>
  )
}
