import { CircleCheck, CircleX } from 'lucide-react'
import type { ExerciseItemType, SkillExerciseItemResult, SkillExerciseOption, SkillExerciseResult } from '../../skillExerciseTypes'

export interface SkillExerciseResultViewProps {
  result: SkillExerciseResult
}

const TYPE_LABELS: Record<ExerciseItemType, string> = {
  MULTIPLE_CHOICE: 'Trắc nghiệm',
  TRUE_FALSE_NG: 'Đúng / Sai',
  FILL_BLANK: 'Điền từ',
  MATCHING: 'Nối cặp',
  ERROR_CORRECTION: 'Sửa lỗi',
  ORDERING: 'Sắp xếp từ',
}

const TRUE_FALSE_LABELS: Record<string, string> = { TRUE: 'Đúng', FALSE: 'Sai', NOT_GIVEN: 'Không có thông tin' }

const list = (value: unknown) => Array.isArray(value) ? value as SkillExerciseOption[] : []

/** What the question asks, from its prompt JSON (shape per item type, docs/LRG/skill_practice_design.md §3.1). */
function promptText(item: SkillExerciseItemResult): string {
  const prompt = item.prompt
  if (item.itemType === 'ORDERING' && Array.isArray(prompt.tokens)) return (prompt.tokens as string[]).join(' / ')
  if (item.itemType === 'MATCHING') return 'Nối mỗi mục bên trái với một mục bên phải'
  const text = String(prompt.question ?? prompt.statement ?? prompt.sentence ?? '')
  return prompt.hint ? `${text} ${String(prompt.hint)}` : text
}

/** An answer as the student saw it: the option text for a choice, Đúng / Sai for a statement. */
function answerText(item: SkillExerciseItemResult, raw?: string | null): string {
  if (raw == null || raw === '') return 'Bỏ trống'
  if (item.itemType === 'MULTIPLE_CHOICE') {
    const option = (item.options ?? []).find(entry => entry.key === raw.trim().toUpperCase())
    return option ? `${option.key}. ${option.text}` : raw
  }
  if (item.itemType === 'TRUE_FALSE_NG') return TRUE_FALSE_LABELS[raw.trim().toUpperCase()] ?? raw
  return raw
}

function Item({ item }: { item: SkillExerciseItemResult }) {
  const left = list(item.prompt.left)
  const right = list(item.prompt.right)
  return (
    <li className={`sr-item sr-item--${item.correct ? 'correct' : 'wrong'}`}>
      <div className="sr-item-head">
        {item.correct ? <CircleCheck size={16} aria-label="Đúng" /> : <CircleX size={16} aria-label="Sai" />}
        <strong>Câu {item.position}</strong>
        <span>{TYPE_LABELS[item.itemType]}</span>
      </div>
      <p className="sr-item-prompt">{promptText(item)}</p>
      {left.length > 0 && (
        <div className="sr-match">
          <ul>{left.map(entry => <li key={entry.key}><b>{entry.key}</b> {entry.text}</li>)}</ul>
          <ul>{right.map(entry => <li key={entry.key}><b>{entry.key}</b> {entry.text}</li>)}</ul>
        </div>
      )}
      <dl className="sr-item-answers">
        <div><dt>Học viên</dt><dd className={item.answer ? undefined : 'sr-blank'}>{answerText(item, item.answer)}</dd></div>
        {!item.correct && <div><dt>Đáp án</dt><dd>{answerText(item, item.expectedAnswer)}</dd></div>}
      </dl>
      {item.explanationVi && <p className="sr-item-explanation">{item.explanationVi}</p>}
    </li>
  )
}

/** A graded reading, listening or grammar attempt: the text or script, then every question right or wrong. */
export default function SkillExerciseResultView({ result }: SkillExerciseResultViewProps) {
  const listening = result.skill === 'LISTENING'
  const text = listening ? result.transcript : result.passage
  return (
    <div className="sr-result">
      {listening && result.audioUrl && <audio className="sr-audio" controls preload="none" src={result.audioUrl} />}
      {text && (
        <details className="sr-text">
          <summary>{listening ? 'Kịch bản bài nghe' : result.skill === 'GRAMMAR' ? 'Tóm tắt quy tắc' : 'Đoạn văn'}</summary>
          <p>{text}</p>
        </details>
      )}
      <ol className="sr-items">
        {result.items.map(item => <Item key={item.id} item={item} />)}
      </ol>
    </div>
  )
}
