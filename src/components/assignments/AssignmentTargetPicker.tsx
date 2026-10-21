import { useEffect, useMemo, useState } from 'react'
import { BookOpenCheck, BookOpenText, Check, Headphones, Mic, SpellCheck, Volume2 } from 'lucide-react'
import SelectMenu, { type SelectMenuOption } from '../common/SelectMenu'
import { CEFR_LEVELS } from '../courses/courseDisplay'
import { learningTargetService } from '../../services/learningTargetService'
import { skillExerciseService } from '../../services/skillExerciseService'
import type { SkillExerciseCatalogItem } from '../../skillExerciseTypes'
import type { CefrLevel, IpaExampleWord, IpaPhoneme, ModuleType, SpeakingScenario, Topic } from '../../types'
import { moduleTypeLabels, moduleTypeOptions, skillOfModule } from '../../utils/assignment'

export interface AssignmentTargetPickerProps {
  moduleType: ModuleType
  refId: number | ''
  topics: Topic[]
  scenarios: SpeakingScenario[]
  disabled?: boolean
  locked?: boolean
  invalid?: boolean
  onModuleTypeChange: (moduleType: ModuleType) => void
  onRefIdChange: (refId: number | '') => void
}

const MODULE_META: Record<ModuleType, { icon: JSX.Element; hint: string }> = {
  VOCABULARY: { icon: <BookOpenCheck size={18} />, hint: 'Mini-game theo chủ đề' },
  PRONUNCIATION: { icon: <Volume2 size={18} />, hint: 'Luyện một từ theo âm IPA' },
  SPEAKING: { icon: <Mic size={18} />, hint: 'Hội thoại với AI' },
  READING: { icon: <BookOpenText size={18} />, hint: 'Đọc đoạn văn, trả lời câu hỏi' },
  LISTENING: { icon: <Headphones size={18} />, hint: 'Nghe hội thoại, trả lời câu hỏi' },
  GRAMMAR: { icon: <SpellCheck size={18} />, hint: 'Bài tập theo chủ điểm ngữ pháp' },
}

/** Skill exercises only go up to C1. */
const EXERCISE_CEFR_OPTIONS: SelectMenuOption<CefrLevel>[] = CEFR_LEVELS
  .filter(level => level.value !== 'C2')
  .map(level => ({ value: level.value, label: `${level.value} · ${level.label}` }))

/** Module type segmented control + the matching content dropdown(s). Renders cf-field cells for a cf-form grid. */
export default function AssignmentTargetPicker({ moduleType, refId, topics, scenarios, disabled = false, locked = false, invalid = false, onModuleTypeChange, onRefIdChange }: AssignmentTargetPickerProps) {
  const [phonemes, setPhonemes] = useState<IpaPhoneme[]>([])
  const [phonemeId, setPhonemeId] = useState<number | ''>('')
  const [words, setWords] = useState<IpaExampleWord[]>([])
  const [loadingWords, setLoadingWords] = useState(false)
  const [error, setError] = useState('')
  const [exerciseCefr, setExerciseCefr] = useState<CefrLevel | ''>('')
  const [exercises, setExercises] = useState<SkillExerciseCatalogItem[]>([])
  const [loadingExercises, setLoadingExercises] = useState(false)
  const fieldDisabled = disabled || locked
  const skill = skillOfModule(moduleType)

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

  useEffect(() => {
    if (!skill) { setExercises([]); return }
    let cancelled = false
    setLoadingExercises(true)
    setError('')
    skillExerciseService.catalog({ skill, cefr: exerciseCefr })
      .then(page => { if (!cancelled) setExercises(page.content || []) })
      .catch(err => { if (!cancelled) setError(err instanceof Error ? err.message : 'Không thể tải danh sách bài luyện.') })
      .finally(() => { if (!cancelled) setLoadingExercises(false) })
    return () => { cancelled = true }
  }, [skill, exerciseCefr])

  const changeModuleType = (next: ModuleType) => {
    if (next === moduleType) return
    setPhonemeId('')
    setExerciseCefr('')
    onModuleTypeChange(next)
    onRefIdChange('')
  }

  const topicOptions = useMemo<SelectMenuOption<number>[]>(() => {
    const list = topics.map(topic => ({ value: topic.id, label: `${topic.nameVi} (${topic.nameEn})`, badge: `${topic.vocabularyCount} từ` }))
    return refId !== '' && moduleType === 'VOCABULARY' && !topics.some(topic => topic.id === refId) ? [...list, { value: refId, label: `Chủ đề #${refId}` }] : list
  }, [moduleType, refId, topics])

  const scenarioOptions = useMemo<SelectMenuOption<number>[]>(() => {
    const list = scenarios.map(scenario => ({ value: scenario.id, label: scenario.titleVi, badge: scenario.cefrLevel || undefined }))
    return refId !== '' && moduleType === 'SPEAKING' && !scenarios.some(scenario => scenario.id === refId) ? [...list, { value: refId, label: `Kịch bản #${refId}` }] : list
  }, [moduleType, refId, scenarios])

  const phonemeOptions = useMemo<SelectMenuOption<number>[]>(
    () => phonemes.map(phoneme => ({ value: phoneme.id, label: `/${phoneme.symbol}/${phoneme.nameVi ? ` · ${phoneme.nameVi}` : ''}` })),
    [phonemes],
  )

  const wordOptions = useMemo<SelectMenuOption<number>[]>(() => {
    const list = words.map(word => ({ value: word.id, label: `${word.word}${word.ipaTranscription ? ` ${word.ipaTranscription}` : ''}`, hint: word.meaningVi || undefined }))
    return refId !== '' && moduleType === 'PRONUNCIATION' && !words.some(word => word.id === refId) ? [...list, { value: refId, label: `Từ ví dụ #${refId} (đang giao)` }] : list
  }, [moduleType, refId, words])

  const exerciseOptions = useMemo<SelectMenuOption<number>[]>(() => {
    const list = exercises.map(exercise => ({
      value: exercise.id,
      label: exercise.title,
      badge: exercise.cefrLevel,
      hint: [exercise.topicName || exercise.grammarPointName, `${exercise.estimatedMinutes} phút`].filter(Boolean).join(' · '),
    }))
    // The assigned version may have been replaced since, so it is no longer in the published list.
    return refId !== '' && skill && !exercises.some(exercise => exercise.id === refId)
      ? [...list, { value: refId, label: `Bài luyện #${refId} (đang giao)` }] : list
  }, [exercises, refId, skill])

  return (
    <>
      <div className="cf-field cf-span-2">
        <span className="cf-label">Loại bài tập <span className="cf-required">*</span></span>
        <div className="as-module-cards" role="radiogroup" aria-label="Loại bài tập">
          {moduleTypeOptions.map(option => {
            const selected = moduleType === option
            return (
              <label key={option} className={`as-module-card${selected ? ' as-module-card--selected' : ''}${fieldDisabled ? ' as-module-card--disabled' : ''}`}>
                <input type="radio" name="moduleType" value={option} checked={selected} disabled={fieldDisabled} onChange={() => changeModuleType(option)} />
                <span className="as-module-card-icon" aria-hidden="true">{MODULE_META[option].icon}</span>
                <span className="as-module-card-text">
                  <strong>{moduleTypeLabels[option]}</strong>
                  <small>{MODULE_META[option].hint}</small>
                </span>
                <span className="as-module-card-check" aria-hidden="true"><Check size={12} strokeWidth={3} /></span>
              </label>
            )
          })}
        </div>
      </div>

      {moduleType === 'VOCABULARY' && (
        <div className="cf-field cf-span-2">
          <span className="cf-label">Chủ đề từ vựng <span className="cf-required">*</span></span>
          <SelectMenu block label="Chủ đề từ vựng" placeholder="Chọn chủ đề" options={topicOptions} value={refId} disabled={fieldDisabled} noOptionsText="Chưa có chủ đề nào" onChange={onRefIdChange} />
        </div>
      )}

      {moduleType === 'SPEAKING' && (
        <div className="cf-field cf-span-2">
          <span className="cf-label">Kịch bản luyện nói <span className="cf-required">*</span></span>
          <SelectMenu block label="Kịch bản luyện nói" placeholder="Chọn kịch bản" options={scenarioOptions} value={refId} disabled={fieldDisabled} noOptionsText="Chưa có kịch bản nào" onChange={onRefIdChange} />
        </div>
      )}

      {moduleType === 'PRONUNCIATION' && (
        <>
          <div className="cf-field">
            <span className="cf-label">Âm IPA</span>
            <SelectMenu block label="Âm IPA" placeholder="Chọn âm IPA" options={phonemeOptions} value={phonemeId} disabled={fieldDisabled} onChange={setPhonemeId} />
          </div>
          <div className="cf-field">
            <span className="cf-label">Từ luyện phát âm <span className="cf-required">*</span></span>
            <SelectMenu block label="Từ luyện phát âm" placeholder={loadingWords ? 'Đang tải từ ví dụ…' : phonemeId ? 'Chọn từ' : 'Chọn âm IPA trước'} options={wordOptions} value={refId} disabled={fieldDisabled || loadingWords || (!phonemeId && refId === '')} onChange={onRefIdChange} />
          </div>
        </>
      )}

      {skill && (
        <>
          <div className="cf-field">
            <span className="cf-label">Trình độ</span>
            <SelectMenu block label="Trình độ bài luyện" emptyOption="Mọi trình độ" options={EXERCISE_CEFR_OPTIONS} value={exerciseCefr} disabled={fieldDisabled} onChange={setExerciseCefr} />
          </div>
          <div className="cf-field">
            <span className="cf-label">Bài luyện {moduleTypeLabels[moduleType].toLowerCase()} <span className="cf-required">*</span></span>
            <SelectMenu block label="Bài luyện" placeholder={loadingExercises ? 'Đang tải bài luyện…' : 'Chọn bài luyện'} options={exerciseOptions} value={refId}
              disabled={fieldDisabled || loadingExercises} noOptionsText="Chưa có bài luyện nào đã xuất bản" onChange={onRefIdChange} />
          </div>
          <p className="cf-field cf-span-2 as-result-note">Bài nộp được chấm tự động theo đáp án; bạn vẫn sửa điểm và nhận xét được.</p>
        </>
      )}

      {(locked || error || invalid) && (
        <div className="cf-field cf-span-2 as-target-notes">
          {locked && <span className="as-target-locked">Bài tập đã có bài nộp nên không thể đổi nội dung được giao.</span>}
          {invalid && !locked && <span className="cf-error">Vui lòng chọn nội dung được giao.</span>}
          {error && <span className="cf-error">{error}</span>}
        </div>
      )}
    </>
  )
}
