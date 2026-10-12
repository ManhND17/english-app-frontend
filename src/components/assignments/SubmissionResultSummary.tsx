import type { SubmissionResult } from '../../types'
import { formatDateTime } from '../../utils/format'

export interface SubmissionResultSummaryProps {
  result?: SubmissionResult | null
}

type Metric = { label: string; value: string }

const moduleLabels: Record<SubmissionResult['moduleType'], string> = {
  PRONUNCIATION: 'Phát âm',
  VOCABULARY: 'Từ vựng',
  SPEAKING: 'Luyện nói',
}

const metric = (label: string, value?: string | number | null): Metric | null =>
  value === null || value === undefined || value === '' ? null : { label, value: String(value) }
const outOf100 = (value?: number | null) => value === null || value === undefined ? null : `${value}/100`
const yesNo = (value?: boolean | null) => value === null || value === undefined ? null : value ? 'Đúng' : 'Chưa đúng'
const minutes = (seconds?: number | null) => seconds ? `${Math.round(seconds / 6) / 10} phút` : null

function metricsOf(result: SubmissionResult): Metric[] {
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
    VOCABULARY: [
      metric('Điểm lượt chơi', outOf100(result.overallScore)),
      metric('Số câu đúng', result.totalQuestions ? `${result.correctCount ?? 0}/${result.totalQuestions}` : null),
      metric('Loại trò chơi', result.gameType),
      metric('Thời gian', minutes(result.durationSeconds)),
      metric('XP nhận được', result.xpEarned),
    ],
  }
  return byModule[result.moduleType].filter((item): item is Metric => item !== null)
}

export default function SubmissionResultSummary({ result }: SubmissionResultSummaryProps) {
  if (!result) {
    return <div className="as-result as-result--empty">Không tìm thấy kết quả bài làm gốc. Kết quả có thể đã bị xóa.</div>
  }
  const metrics = metricsOf(result)
  return (
    <div className="as-result">
      <div className="as-result-head">
        <div>
          <strong>Bài làm của học viên · {moduleLabels[result.moduleType]}</strong>
          <small>Mã kết quả #{result.resultId}</small>
        </div>
        <span>Hoàn thành: {formatDateTime(result.completedAt)}</span>
      </div>
      {metrics.length > 0
        ? <dl className="as-result-metrics">{metrics.map(metric => <div key={metric.label}><dt>{metric.label}</dt><dd>{metric.value}</dd></div>)}</dl>
        : <p className="as-result-note">Kết quả chưa có điểm đánh giá tự động.</p>}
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
