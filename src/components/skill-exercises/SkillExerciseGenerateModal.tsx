import { FormEvent, useMemo, useState } from 'react'
import { Sparkles, X } from 'lucide-react'
import Button from '../common/Button'
import type { CefrLevel, Topic } from '../../types'
import type { GrammarPoint, PracticeSkill, SkillExerciseGenerationResponse } from '../../skillExerciseTypes'
import { skillExerciseService } from '../../services/skillExerciseService'
import { skillLabels } from './SkillExerciseStatusBadge'

interface Props {
  topics: Topic[]
  grammarPoints: GrammarPoint[]
  onClose: () => void
  onGenerated: (response: SkillExerciseGenerationResponse) => void
}

const CEFR_LEVELS: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1']

export default function SkillExerciseGenerateModal({ topics, grammarPoints, onClose, onGenerated }: Props) {
  const [skill, setSkill] = useState<PracticeSkill>('READING')
  const [cefr, setCefr] = useState<CefrLevel>('A1')
  const [topicId, setTopicId] = useState<number | ''>('')
  const [grammarPointId, setGrammarPointId] = useState<number | ''>('')
  const [count, setCount] = useState(1)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<SkillExerciseGenerationResponse | null>(null)

  const matchingGrammarPoints = useMemo(
    () => grammarPoints.filter(point => point.cefrLevel === cefr),
    [grammarPoints, cefr]
  )

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (skill === 'GRAMMAR' ? !grammarPointId : !topicId) {
      setError(skill === 'GRAMMAR' ? 'Vui lòng chọn chủ điểm ngữ pháp.' : 'Vui lòng chọn chủ đề.')
      return
    }
    setBusy(true)
    setError('')
    setResult(null)
    try {
      const response = await skillExerciseService.generate({
        skill,
        cefr,
        count,
        topicId: skill === 'GRAMMAR' ? null : Number(topicId),
        grammarPointId: skill === 'GRAMMAR' ? Number(grammarPointId) : null,
      })
      setResult(response)
      onGenerated(response)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể sinh bài luyện.')
    } finally {
      setBusy(false)
    }
  }

  function changeSkill(next: PracticeSkill) {
    setSkill(next)
    if (next === 'GRAMMAR' && !grammarPoints.some(point => point.cefrLevel === cefr)) {
      setCefr(grammarPoints[0]?.cefrLevel ?? 'A1')
    }
    setTopicId('')
    setGrammarPointId('')
    setResult(null)
  }

  return (
    <div className="se-modal-backdrop" role="presentation" onMouseDown={event => !busy && event.target === event.currentTarget && onClose()}>
      <section className="se-modal" role="dialog" aria-modal="true" aria-labelledby="se-generate-title">
        <header className="se-modal-header"><div><p className="se-eyebrow">Gemini + kiểm tra chất lượng</p><h2 id="se-generate-title">Sinh bản nháp bằng AI</h2></div><Button size="icon" variant="ghost" disabled={busy} onClick={onClose} icon={<X size={19} />} aria-label="Đóng" /></header>
        <form onSubmit={submit}>
          <div className="se-modal-body">
            <div className="se-form-grid">
              <label className="se-field"><span>Kỹ năng</span><select value={skill} onChange={event => changeSkill(event.target.value as PracticeSkill)}>{(Object.keys(skillLabels) as PracticeSkill[]).map(key => <option value={key} key={key}>{skillLabels[key]}</option>)}</select></label>
              <label className="se-field"><span>CEFR</span><select value={cefr} onChange={event => { setCefr(event.target.value as CefrLevel); setGrammarPointId('') }}>{CEFR_LEVELS.map(level => <option value={level} key={level} disabled={skill === 'GRAMMAR' && !grammarPoints.some(point => point.cefrLevel === level)}>{level}</option>)}</select></label>
              {skill === 'GRAMMAR' ? (
                <label className="se-field se-field--wide"><span>Chủ điểm ngữ pháp</span><select required value={grammarPointId} onChange={event => setGrammarPointId(event.target.value ? Number(event.target.value) : '')}><option value="">Chọn chủ điểm</option>{matchingGrammarPoints.map(point => <option value={point.id} key={point.id}>{point.nameVi} ({point.code})</option>)}</select></label>
              ) : (
                <label className="se-field se-field--wide"><span>Chủ đề</span><select required value={topicId} onChange={event => setTopicId(event.target.value ? Number(event.target.value) : '')}><option value="">Chọn chủ đề</option>{topics.map(topic => <option value={topic.id} key={topic.id}>{topic.nameVi}</option>)}</select></label>
              )}
              <label className="se-field"><span>Số bản nháp</span><select value={count} onChange={event => setCount(Number(event.target.value))}><option value={1}>1 bài</option><option value={2}>2 bài</option><option value={3}>3 bài</option></select></label>
            </div>
            <p className="se-help">Mỗi bài sai schema hoặc validator sẽ được Gemini sửa tự động một lần. Với bài Nghe, backend tiếp tục sinh audio sau khi lưu draft.</p>
            {error && <div className="se-inline-error">{error}</div>}
            {result && (
              <section className="se-generation-result" aria-live="polite">
                <strong>Đã tạo {result.generatedCount}/{result.requestedCount} bản nháp.</strong>
                {result.failed.map(failure => <p className="se-result-error" key={`failed-${failure.variant}`}>Bản {failure.variant}: {failure.reason}</p>)}
                {result.warnings.map(warning => <p className="se-result-warning" key={`warning-${warning.exerciseId}`}>Bài #{warning.exerciseId}: {warning.message}</p>)}
              </section>
            )}
          </div>
          <footer className="se-modal-footer"><Button variant="secondary" disabled={busy} onClick={onClose}>{result ? 'Đóng' : 'Hủy'}</Button><Button type="submit" loading={busy} loadingText="Đang sinh nội dung…" icon={<Sparkles size={16} />}>Sinh bản nháp</Button></footer>
        </form>
      </section>
    </div>
  )
}
