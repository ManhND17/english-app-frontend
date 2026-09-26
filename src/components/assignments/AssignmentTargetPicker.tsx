import { useEffect, useState } from 'react'
import { learningTargetService } from '../../services/learningTargetService'
import type { IpaExampleWord, IpaPhoneme, ModuleType, SpeakingScenario, Topic } from '../../types'
import { moduleTypeLabels, moduleTypeOptions } from '../../utils/assignment'

export interface AssignmentTargetPickerProps {
  moduleType: ModuleType
  refId: number | ''
  topics: Topic[]
  scenarios: SpeakingScenario[]
  disabled?: boolean
  locked?: boolean
  onModuleTypeChange: (moduleType: ModuleType) => void
  onRefIdChange: (refId: number | '') => void
}

export default function AssignmentTargetPicker({ moduleType, refId, topics, scenarios, disabled = false, locked = false, onModuleTypeChange, onRefIdChange }: AssignmentTargetPickerProps) {
  const [phonemes, setPhonemes] = useState<IpaPhoneme[]>([])
  const [phonemeId, setPhonemeId] = useState<number | ''>('')
  const [words, setWords] = useState<IpaExampleWord[]>([])
  const [loadingWords, setLoadingWords] = useState(false)
  const [error, setError] = useState('')
  const fieldDisabled = disabled || locked

  useEffect(() => {
    if (moduleType !== 'PRONUNCIATION' || phonemes.length > 0) return
    learningTargetService.listPhonemes()
      .then(setPhonemes)
      .catch(err => setError(err instanceof Error ? err.message : 'Không thể tải danh sách âm IPA.'))
  }, [moduleType, phonemes.length])

  useEffect(() => {
    if (!phonemeId) { setWords([]); return }
    let cancelled = false
    setLoadingWords(true)
    setError('')
    learningTargetService.getPhoneme(phonemeId)
      .then(detail => { if (!cancelled) setWords(detail.exampleWords || []) })
      .catch(err => { if (!cancelled) setError(err instanceof Error ? err.message : 'Không thể tải từ ví dụ của âm IPA.') })
      .finally(() => { if (!cancelled) setLoadingWords(false) })
    return () => { cancelled = true }
  }, [phonemeId])

  const changeModuleType = (next: ModuleType) => {
    setPhonemeId('')
    onModuleTypeChange(next)
    onRefIdChange('')
  }

  const selectedWordVisible = words.some(word => word.id === refId)

  return (
    <fieldset className="as-target-picker">
      <legend>Nội dung được giao <span className="cc-required">*</span></legend>
      <div className="as-module-options" role="radiogroup" aria-label="Loại bài tập">
        {moduleTypeOptions.map(option => (
          <label key={option} className={`as-module-option${moduleType === option ? ' as-module-option--active' : ''}${fieldDisabled ? ' as-module-option--disabled' : ''}`}>
            <input type="radio" name="moduleType" value={option} checked={moduleType === option} disabled={fieldDisabled} onChange={() => changeModuleType(option)} />
            <span>{moduleTypeLabels[option]}</span>
          </label>
        ))}
      </div>

      {moduleType === 'VOCABULARY' && (
        <label>Chủ đề từ vựng
          <select value={refId} disabled={fieldDisabled} onChange={event => onRefIdChange(event.target.value ? Number(event.target.value) : '')}>
            <option value="">-- Chọn chủ đề --</option>
            {topics.map(topic => <option key={topic.id} value={topic.id}>{topic.nameVi} ({topic.nameEn}) · {topic.vocabularyCount} từ</option>)}
            {refId !== '' && !topics.some(topic => topic.id === refId) && <option value={refId}>Chủ đề #{refId}</option>}
          </select>
          <small>Học viên nộp kết quả một lượt mini-game của chủ đề này.</small>
        </label>
      )}

      {moduleType === 'SPEAKING' && (
        <label>Kịch bản luyện nói AI
          <select value={refId} disabled={fieldDisabled} onChange={event => onRefIdChange(event.target.value ? Number(event.target.value) : '')}>
            <option value="">-- Chọn kịch bản --</option>
            {scenarios.map(scenario => <option key={scenario.id} value={scenario.id}>{scenario.titleVi}{scenario.cefrLevel ? ` [${scenario.cefrLevel}]` : ''}</option>)}
            {refId !== '' && !scenarios.some(scenario => scenario.id === refId) && <option value={refId}>Kịch bản #{refId}</option>}
          </select>
          <small>Học viên nộp một phiên hội thoại đã hoàn thành của kịch bản này.</small>
        </label>
      )}

      {moduleType === 'PRONUNCIATION' && (
        <div className="cc-form-grid">
          <label>Âm IPA
            <select value={phonemeId} disabled={fieldDisabled} onChange={event => setPhonemeId(event.target.value ? Number(event.target.value) : '')}>
              <option value="">-- Chọn âm IPA --</option>
              {phonemes.map(phoneme => <option key={phoneme.id} value={phoneme.id}>/{phoneme.symbol}/ {phoneme.nameVi ? `· ${phoneme.nameVi}` : ''}</option>)}
            </select>
          </label>
          <label>Từ luyện phát âm
            <select value={refId} disabled={fieldDisabled || (!phonemeId && refId === '') || loadingWords} onChange={event => onRefIdChange(event.target.value ? Number(event.target.value) : '')}>
              <option value="">{loadingWords ? 'Đang tải từ ví dụ…' : '-- Chọn từ --'}</option>
              {words.map(word => <option key={word.id} value={word.id}>{word.word}{word.ipaTranscription ? ` ${word.ipaTranscription}` : ''}{word.meaningVi ? ` · ${word.meaningVi}` : ''}</option>)}
              {refId !== '' && !selectedWordVisible && <option value={refId}>Từ ví dụ #{refId} (đang giao)</option>}
            </select>
          </label>
        </div>
      )}

      {locked && <small className="as-target-locked">Bài tập đã có bài nộp nên không thể đổi nội dung được giao.</small>}
      {error && <small className="as-field-error">{error}</small>}
    </fieldset>
  )
}
