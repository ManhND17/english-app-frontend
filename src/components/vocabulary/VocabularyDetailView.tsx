import { BookOpenText, Image as ImageIcon, Link2, MessagesSquare, Volume2 } from 'lucide-react'
import type { Topic, Vocabulary } from '../../types'
import { optimizedImageUrl } from '../../utils/image'

export interface AiVocabularyResultProps {
  vocabulary: Vocabulary
  topics: Topic[]
  onPlay: (url?: string | null) => void
}

type Row = Record<string, string>

/** The JSON columns arrive as strings (exampleSentencesJson…); a malformed one shows as empty, not as a crash. */
function rows(json?: string | null): Row[] {
  if (!json) return []
  try {
    const value = JSON.parse(json)
    return Array.isArray(value) ? value.filter((item): item is Row => item !== null && typeof item === 'object') : []
  } catch {
    return []
  }
}

/** Everything the AI produced for one word, read-only, as it was saved (a draft until an admin publishes it). */
export default function AiVocabularyResult({ vocabulary, topics, onPlay }: AiVocabularyResultProps) {
  const examples = rows(vocabulary.exampleSentencesJson)
  const collocations = rows(vocabulary.collocationJson)
  const dialogue = rows(vocabulary.dialogueJson)
  const topicId = vocabulary.topic?.id ?? vocabulary.topicId
  const topic = topics.find(item => item.id === topicId)
  const topicName = vocabulary.topic?.nameEn || topic?.nameEn || vocabulary.topicName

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
            {topicName && <span className="ai-vr-tag">{topicName}</span>}
            <span className="sm-status sm-status--inactive"><i aria-hidden="true" />Bản nháp</span>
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

      <section className="ai-vr-section">
        <h3><BookOpenText size={15} /> Câu ví dụ <span>{examples.length}</span></h3>
        {examples.length === 0 ? <p className="ai-vr-missing">AI chưa tạo câu ví dụ.</p> : (
          <ul className="ai-vr-list">
            {examples.map((item, index) => (
              <li key={index}><strong>{item.en}</strong>{item.vi && <span>{item.vi}</span>}</li>
            ))}
          </ul>
        )}
      </section>

      <section className="ai-vr-section">
        <h3><Link2 size={15} /> Cụm từ đi kèm <span>{collocations.length}</span></h3>
        {collocations.length === 0 ? <p className="ai-vr-missing">AI chưa tạo cụm từ.</p> : (
          <ul className="ai-vr-chips">
            {collocations.map((item, index) => (
              <li key={index}><strong>{item.collocation}</strong>{item.vi && <span>{item.vi}</span>}</li>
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
                <b>{item.speaker || '·'}</b>
                <div><strong>{item.en}</strong>{item.vi && <span>{item.vi}</span>}</div>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  )
}
