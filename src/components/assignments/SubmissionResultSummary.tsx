import SkillExerciseResultView from '../skill-exercises/SkillExerciseResultView'
import type { MinigameGameType, SubmissionResult, VocabularySnapshot } from '../../types'
import { formatDateTime } from '../../utils/format'

export interface SubmissionResultSummaryProps {
  result?: SubmissionResult | null
}

type Metric = { label: string; value: string }

const moduleLabels: Record<SubmissionResult['moduleType'], string> = {
  PRONUNCIATION: 'Phát âm',
  VOCABULARY: 'Từ vựng',
  SPEAKING: 'Luyện nói',
  READING: 'Đọc',
  LISTENING: 'Nghe',
  GRAMMAR: 'Ngữ pháp',
}

const gameLabels: Record<MinigameGameType, string> = {
  MATCHING_FLASH: 'Ghép nghĩa',
  LISTEN_CHOOSE: 'Nghe chọn từ',
  WORD_SCRAMBLE: 'Xếp chữ',
  FILL_CONTEXT: 'Điền từ',
}

const metric = (label: string, value?: string | number | null): Metric | null =>
  value === null || value === undefined || value === '' ? null : { label, value: String(value) }
const outOf100 = (value?: number | null) => value === null || value === undefined ? null : `${value}/100`
const yesNo = (value?: boolean | null) => value === null || value === undefined ? null : value ? 'Đúng' : 'Chưa đúng'
const minutes = (seconds?: number | null) => seconds ? `${Math.round(seconds / 6) / 10} phút` : null

function metricsOf(result: SubmissionResult): Metric[] {
  const snapshot = result.vocabularySnapshot
  const exercise = result.skillExerciseResult
  // Graded by the server against the answer key, the same for the three skills.
  const skillExercise = [
    metric('Điểm tự chấm', outOf100(result.overallScore)),
    metric('Số câu đúng', result.totalQuestions ? `${result.correctCount ?? 0}/${result.totalQuestions}` : null),
    metric('Thời gian làm', minutes(result.durationSeconds)),
    metric('Bài luyện', exercise ? `${exercise.title} · ${exercise.cefrLevel}` : null),
  ]
  const byModule: Record<SubmissionResult['moduleType'], Array<Metric | null>> = {
    PRONUNCIATION: [
      metric('Điểm tổng', outOf100(result.overallScore)),
      metric('Độ trôi chảy', outOf100(result.fluencyScore)),
      metric('Độ đầy đủ', outOf100(result.completenessScore)),
      metric('Trọng âm', yesNo(result.stressCorrect)),
    ],
    SPEAKING: [
      metric('Hoàn thành nhiệm vụ', outOf100(result.taskCompletionScore)),
      metric('Độ trôi chảy', outOf100(result.fluencyScore)),
      metric('Ngữ điệu', outOf100(result.intonationScore)),
      metric('XP nhận được', result.xpEarned),
    ],
    VOCABULARY: snapshot ? [
      metric('Điểm trung bình', outOf100(snapshot.averageScore)),
      metric('Số từ', snapshot.wordCount),
      metric('Tổng thời gian chơi', minutes(snapshot.totalDurationSeconds)),
    ] : [
      metric('Điểm lượt chơi', outOf100(result.overallScore)),
      metric('Số câu đúng', result.totalQuestions ? `${result.correctCount ?? 0}/${result.totalQuestions}` : null),
      metric('Thời gian', minutes(result.durationSeconds)),
      metric('XP nhận được', result.xpEarned),
    ],
    READING: skillExercise,
    LISTENING: [...skillExercise, metric('Số lần nghe', exercise?.listenCount)],
    GRAMMAR: skillExercise,
  }
  return byModule[result.moduleType].filter((item): item is Metric => item !== null)
}

/** Each word of the submission: score of its latest round, how often it was played and the games answered wrong. */
function SnapshotWords({ snapshot }: { snapshot: VocabularySnapshot }) {
  return (
    <div className="as-snapshot">
      <table className="as-snapshot-table">
        <thead>
          <tr>
            <th>Từ</th>
            <th>Điểm</th>
            <th>Số lần chơi</th>
            <th>Trả lời sai</th>
          </tr>
        </thead>
        <tbody>
          {snapshot.words.map(word => (
            <tr key={word.vocabularyId}>
              <td className="as-snapshot-word">{word.word}</td>
              <td className="as-snapshot-score">{outOf100(word.score) ?? '—'}</td>
              <td>{word.attempts}</td>
              <td>
                {word.wrongGameTypes.length === 0
                  ? <span className="as-muted">Không có</span>
                  : <span className="as-snapshot-games">{word.wrongGameTypes.map(game => <span key={game}>{gameLabels[game] ?? game}</span>)}</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="as-result-note">Kết quả được chốt lúc học viên nộp bài: mỗi từ lấy lượt chơi gần nhất sau khi giao bài.</p>
    </div>
  )
}

export default function SubmissionResultSummary({ result }: SubmissionResultSummaryProps) {
  if (!result) {
    return <div className="as-result as-result--empty">Không tìm thấy kết quả bài làm gốc. Kết quả có thể đã bị xóa.</div>
  }
  const metrics = metricsOf(result)
  const snapshot = result.vocabularySnapshot
  return (
    <div className="as-result">
      <div className="as-result-head">
        <div>
          <strong>Bài làm của học viên · {moduleLabels[result.moduleType]}</strong>
          {result.resultId != null && <small>Mã kết quả #{result.resultId}</small>}
        </div>
        <span>{snapshot ? 'Nộp lúc' : 'Hoàn thành'}: {formatDateTime(result.completedAt)}</span>
      </div>
      {metrics.length > 0
        ? <dl className="as-result-metrics">{metrics.map(metric => <div key={metric.label}><dt>{metric.label}</dt><dd>{metric.value}</dd></div>)}</dl>
        : <p className="as-result-note">Kết quả chưa có điểm đánh giá tự động.</p>}
      {snapshot && <SnapshotWords snapshot={snapshot} />}
      {result.skillExerciseResult && <SkillExerciseResultView result={result.skillExerciseResult} />}
      {result.moduleType === 'VOCABULARY' && !snapshot && (
        <p className="as-result-note">Bài nộp trước khi bài tập từ vựng tính theo danh sách từ: kết quả là một lượt chơi.</p>
      )}
      {result.studentAudioUrl && (
        <div className="as-result-student-audio">
          <span>Audio học viên đã nộp</span>
          <audio className="as-result-audio" controls preload="metadata" src={result.studentAudioUrl} />
        </div>
      )}
      {result.moduleType === 'PRONUNCIATION' && !result.studentAudioUrl && (
        <p className="as-result-note">Bài phát âm này không có file audio được lưu.</p>
      )}
    </div>
  )
}
