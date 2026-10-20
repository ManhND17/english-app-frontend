import { Headphones, X } from 'lucide-react'
import Button from '../common/Button'
import type { SkillExerciseDetail, SkillExerciseItem, SkillExerciseOption } from '../../skillExerciseTypes'
import ExerciseValidationPanel from './ExerciseValidationPanel'
import SkillExerciseStatusBadge, { skillLabels } from './SkillExerciseStatusBadge'

interface Props {
  exercise: SkillExerciseDetail
  onClose: () => void
  onEdit?: () => void
}

function promptText(item: SkillExerciseItem): string {
  const prompt = item.prompt
  return String(prompt.question ?? prompt.statement ?? prompt.sentence ?? 'Câu hỏi')
}

function ItemPreview({ item }: { item: SkillExerciseItem }) {
  const options = Array.isArray(item.options) ? item.options as SkillExerciseOption[] : []
  const tokens = Array.isArray(item.prompt.tokens) ? item.prompt.tokens as string[] : []
  const left = Array.isArray(item.prompt.left) ? item.prompt.left as SkillExerciseOption[] : []
  const right = Array.isArray(item.prompt.right) ? item.prompt.right as SkillExerciseOption[] : []
  return (
    <article className="se-preview-question">
      <div className="se-preview-question-heading"><strong>Câu {item.position}</strong><span>{item.itemType.replaceAll('_', ' ')}</span></div>
      {item.itemType === 'MATCHING' ? (
        <div className="se-match-preview"><ul>{left.map(entry => <li key={entry.key}>{entry.key}. {entry.text}</li>)}</ul><ul>{right.map(entry => <li key={entry.key}>{entry.key}. {entry.text}</li>)}</ul></div>
      ) : item.itemType === 'ORDERING' ? (
        <><p>Sắp xếp thành câu hoàn chỉnh:</p><div className="se-token-list">{tokens.map((token, index) => <span key={`${token}-${index}`}>{token}</span>)}</div></>
      ) : (
        <p>{promptText(item)}</p>
      )}
      {options.length > 0 && <div className="se-option-preview">{options.map(option => <div key={option.key}><b>{option.key}</b><span>{option.text}</span></div>)}</div>}
      <details className="se-answer-review"><summary>Đáp án và giải thích</summary><p><strong>Đáp án:</strong> {item.expectedAnswer}</p>{item.explanationVi && <p><strong>Giải thích:</strong> {item.explanationVi}</p>}</details>
    </article>
  )
}

export default function SkillExercisePreview({ exercise, onClose, onEdit }: Props) {
  return (
    <div className="se-modal-backdrop" role="presentation" onMouseDown={event => event.target === event.currentTarget && onClose()}>
      <section className="se-modal se-modal--wide" role="dialog" aria-modal="true" aria-labelledby="se-preview-title">
        <header className="se-modal-header">
          <div><p className="se-eyebrow">Xem trước bài luyện</p><h2 id="se-preview-title">{exercise.title}</h2></div>
          <Button size="icon" variant="ghost" aria-label="Đóng" onClick={onClose} icon={<X size={19} />} />
        </header>
        <div className="se-modal-body">
          <div className="se-preview-meta"><SkillExerciseStatusBadge status={exercise.status} /><span>{skillLabels[exercise.skill]}</span><span>{exercise.cefrLevel}</span><span>v{exercise.version}</span><span>{exercise.estimatedMinutes} phút</span></div>
          {exercise.passage && <section className="se-reading-passage"><h3>{exercise.skill === 'GRAMMAR' ? 'Tóm tắt quy tắc' : 'Đoạn đọc'}</h3><p>{exercise.passage}</p></section>}
          {exercise.skill === 'LISTENING' && (
            <section className="se-audio-preview">
              <h3><Headphones size={18} /> Audio bài nghe</h3>
              {exercise.audioUrl ? <audio controls preload="metadata" src={exercise.audioUrl}>Trình duyệt không hỗ trợ phát audio.</audio> : <p className="se-muted">Chưa có audio. Bản nháp chưa thể xuất bản.</p>}
              <details><summary>Xem transcript dành cho Admin</summary><pre>{exercise.transcript}</pre></details>
            </section>
          )}
          <div className="se-preview-list">{exercise.items.map(item => <ItemPreview item={item} key={item.id ?? item.position} />)}</div>
          <ExerciseValidationPanel validation={exercise.publishValidation} />
        </div>
        <footer className="se-modal-footer"><Button variant="secondary" onClick={onClose}>Đóng</Button>{onEdit && exercise.status !== 'ARCHIVED' && <Button onClick={onEdit}>{exercise.status === 'PUBLISHED' ? 'Tạo phiên bản mới' : 'Chỉnh sửa'}</Button>}</footer>
      </section>
    </div>
  )
}

