import { AlertCircle, BookOpenText, Image as ImageIcon, Link2, MessagesSquare, Volume2 } from 'lucide-react'
import { formatPartsOfSpeech } from './partOfSpeechLabels'
import type { Topic, Vocabulary } from '../../types'
import { optimizedImageUrl } from '../../utils/image'

/** What the mini-game still needs before it can play a word (Vocabulary.missingForGames). */
export const MISSING_FOR_GAMES_LABELS: Record<string, string> = {
  DEFINITION_VI: 'nghĩa tiếng Việt',
  AUDIO: 'audio phát âm',
  EXAMPLE_SENTENCE: 'câu ví dụ chứa từ',
}

export function missingForGamesText(vocabulary: Vocabulary) {
  return (vocabulary.missingForGames ?? []).map(key => MISSING_FOR_GAMES_LABELS[key] ?? key).join(', ')
}

const STATUS: Record<string, { label: string; className: string }> = {
  PUBLISHED: { label: 'Đã xuất bản', className: 'sm-status--active' },
  ACTIVE: { label: 'Đã xuất bản', className: 'sm-status--active' },
  PENDING_REVIEW: { label: 'Chờ duyệt', className: 'sm-status--pending' },
}

export interface VocabularyDetailViewProps {
  vocabulary: Vocabulary
  topics: Topic[]
  onPlay: (url?: string | null) => void
}

type Row = Record<string, string>
/** One example, collocation or dialogue line, whatever shape it came in. */
type Line = { text: string; vi?: string; speaker?: string }

/**
 * The detail API returns parsed lists (exampleSentences: {sentence, translationVi}, collocations: {phrase, meaningVi},
 * dialogue: {speaker, text, translationVi}); the AI generation returns the raw JSON columns as strings
 * (exampleSentencesJson: {en, vi}, collocationJson: {collocation, vi}, dialogueJson: {speaker, en, vi}).
 * Both become Lines; a malformed value shows as empty, not as a crash.
 */
function lines(parsed: unknown, json: string | null | undefined, textKeys: string[], viKeys: string[]): Line[] {
  let source: unknown = parsed
  if (!Array.isArray(source) || source.length === 0) {
    try {
      source = json ? JSON.parse(json) : []
    } catch {
      source = []
    }
  }
  if (!Array.isArray(source)) return []
  const pick = (row: Row, keys: string[]) => keys.map(key => row[key]).find(value => typeof value === 'string' && value.trim())
  return source
    .filter((item): item is Row => item !== null && typeof item === 'object')
    .map(row => ({ text: pick(row, textKeys) ?? '', vi: pick(row, viKeys), speaker: row.speaker }))
    .filter(line => line.text)
}

/** Everything stored for one word, read-only: the vocabulary detail dialog and the result of AI generation. */
export default function VocabularyDetailView({ vocabulary, topics, onPlay }: VocabularyDetailViewProps) {
  const examples = lines(vocabulary.exampleSentences, vocabulary.exampleSentencesJson, ['sentence', 'en'], ['translationVi', 'vi'])
  const collocations = lines(vocabulary.collocations, vocabulary.collocationJson, ['phrase', 'collocation'], ['meaningVi', 'vi'])
  const dialogue = lines(vocabulary.dialogue, vocabulary.dialogueJson, ['text', 'en', 'sentence'], ['translationVi', 'vi'])
  const topicId = vocabulary.topic?.id ?? vocabulary.topicId
  const topic = topics.find(item => item.id === topicId)
  const topicName = vocabulary.topic?.nameEn || topic?.nameEn || vocabulary.topicName
  const status = STATUS[String(vocabulary.status)] ?? { label: 'Bản nháp', className: 'sm-status--inactive' }

  return (
    <div className="ai-vr">
      <div className="ai-vr-hero">
        <div className="ai-vr-image">
          {vocabulary.imageUrl
            ? <img src={optimizedImageUrl(vocabulary.imageUrl, 'card')} alt={vocabulary.word} decoding="async" />
            : <ImageIcon size={32} aria-label="Chưa có ảnh" />}
        </div>
        <div className="ai-vr-head">
          <div className="ai-vr-title">
            <strong>{vocabulary.word}</strong>
            {vocabulary.ipaTranscription && <span className="ai-vr-ipa">{vocabulary.ipaTranscription}</span>}
          </div>
          <div className="ai-vr-tags">
            {vocabulary.cefrLevel && <span className="cm-level">{vocabulary.cefrLevel}</span>}
            {vocabulary.partsOfSpeech?.length ? <span className="ai-vr-tag">{formatPartsOfSpeech(vocabulary.partsOfSpeech)}</span> : null}
            {topicName && <span className="ai-vr-tag">{topicName}</span>}
            <span className={`sm-status ${status.className}`}><i aria-hidden="true" />{status.label}</span>
          </div>
          <p className="ai-vr-definition">{vocabulary.definitionVi}</p>
          {vocabulary.nuanceNote && <p className="ai-vr-nuance">{vocabulary.nuanceNote}</p>}
          <div className="ai-vr-audio">
            {vocabulary.audioUsUrl
              ? <button type="button" className="ai-vr-play" onClick={() => onPlay(vocabulary.audioUsUrl)}><Volume2 size={14} /> Phát âm US</button>
              : <span className="ai-vr-missing">Chưa có audio US</span>}
            {vocabulary.audioUkUrl && <button type="button" className="ai-vr-play" onClick={() => onPlay(vocabulary.audioUkUrl)}><Volume2 size={14} /> Phát âm UK</button>}
          </div>
        </div>
      </div>

      {vocabulary.playable === false && (
        <p className="ai-vr-warning">
          <AlertCircle size={15} /> Mini-game chưa chơi được từ này: thiếu <strong>{missingForGamesText(vocabulary)}</strong>.
        </p>
      )}

      <section className="ai-vr-section">
        <h3><BookOpenText size={15} /> Câu ví dụ <span>{examples.length}</span></h3>
        {examples.length === 0 ? <p className="ai-vr-missing">AI chưa tạo câu ví dụ.</p> : (
          <ul className="ai-vr-list">
            {examples.map((item, index) => (
              <li key={index}><strong>{item.text}</strong>{item.vi && <span>{item.vi}</span>}</li>
            ))}
          </ul>
        )}
      </section>

      <section className="ai-vr-section">
        <h3><Link2 size={15} /> Cụm từ đi kèm <span>{collocations.length}</span></h3>
        {collocations.length === 0 ? <p className="ai-vr-missing">AI chưa tạo cụm từ.</p> : (
          <ul className="ai-vr-chips">
            {collocations.map((item, index) => (
              <li key={index}><strong>{item.text}</strong>{item.vi && <span>{item.vi}</span>}</li>
            ))}
          </ul>
        )}
      </section>

      <section className="ai-vr-section">
        <h3><MessagesSquare size={15} /> Hội thoại mẫu <span>{dialogue.length} lượt</span></h3>
        {dialogue.length === 0 ? <p className="ai-vr-missing">AI chưa tạo hội thoại.</p> : (
          <ol className="ai-vr-dialogue">
            {dialogue.map((item, index) => (
              <li key={index}>
                <b title={item.speaker || undefined}>{item.speaker || '·'}</b>
                <div><strong>{item.text}</strong>{item.vi && <span>{item.vi}</span>}</div>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  )
}
