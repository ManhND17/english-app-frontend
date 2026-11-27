import type { CommonMistakes } from '../../services/teacherDashboardInsightsService'
import PanelSkeleton from './PanelSkeleton'

interface Props {
  mistakes: CommonMistakes | null
  loading: boolean
}

/** The words the course misses most and its weakest sounds: what to revise in the next lesson. */
export default function CommonMistakesPanel({ mistakes, loading }: Props) {
  if (loading || !mistakes) return <PanelSkeleton rows={4} />

  return (
    <div className="to-mistakes">
      <div>
        <h3>Từ hay sai</h3>
        {mistakes.words.length === 0 ? <p className="to-mistakes-empty">Chưa có dữ liệu ôn từ vựng.</p> : (
          <ul className="to-mistake-list">
            {mistakes.words.map(word => {
              const attempts = word.incorrect + word.correct
              return (
                <li key={word.vocabularyId}>
                  <span className="ov-row-main">
                    <strong>{word.word}</strong>
                    <small title={word.definitionVi}>{word.definitionVi}</small>
                  </span>
                  <span className="to-mistake-stat">
                    <b>{attempts > 0 ? Math.round(word.incorrect / attempts * 100) : 0}% sai</b>
                    <small>{word.students} học viên</small>
                  </span>
                </li>
              )
            })}
          </ul>
        )}
      </div>
      <div>
        <h3>Âm phát âm yếu · 30 ngày</h3>
        {mistakes.phonemes.length === 0 ? <p className="to-mistakes-empty">Chưa đủ lượt luyện phát âm.</p> : (
          <ul className="to-mistake-list">
            {mistakes.phonemes.map(phoneme => (
              <li key={phoneme.symbol}>
                <span className="to-phoneme">/{phoneme.symbol}/</span>
                <span className="ov-row-main"><small>{phoneme.practiceCount} lượt luyện</small></span>
                <span className="to-mistake-stat"><b>{phoneme.averageScore}/100</b></span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
