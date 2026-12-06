import ScrollArea from '../../common/ScrollArea'
import type { RecommendationMetrics } from '../../../types'
import { Bar, Card, Counts, fmt, fmtPct } from './shared'

const TYPE_LABELS: Record<string, string> = {
  VOCABULARY_REVIEW: 'Ôn từ đến hạn', VOCABULARY_TOPIC: 'Từ mới', ROADMAP_MODULE: 'Bài lộ trình', ROADMAP_CHECKPOINT: 'Kiểm tra cuối chặng', PRONUNCIATION: 'Luyện âm yếu',
  SPEAKING: 'Luyện nói', ASSIGNMENT: 'Bài tập', SKILL_EXERCISE: 'Bài luyện kỹ năng',
}

export default function RecommendationSection({ data }: { data: RecommendationMetrics }) {
  const { overall } = data
  const target = data.targetCorrect * 100
  return (
    <>
      <Card title={`Gợi ý học hôm nay (thuật toán ${data.algorithmVersion})`}>
        <p className="ss-note">
          Từ nhật ký gợi ý: mục được hiện, được bắt đầu, được hoàn thành; mức tăng mastery của kỹ năng sau khi hoàn thành. Phần thưởng =
          0,5 × hoàn thành + 0,5 × min(1, mức tăng / 10); mục hiện trước hôm nay mà không làm tính 0.
        </p>
        <Counts items={[
          ['Mục đã hiện', fmt(overall.shown)], ['Bắt đầu', fmtPct(overall.startedPct)], ['Hoàn thành', fmtPct(overall.completedPct)],
          ['Phần thưởng TB', fmt(overall.averageReward)], ['Tăng mastery TB', overall.averageMasteryGain == null ? '—' : `${fmt(overall.averageMasteryGain)} điểm`],
        ]} />
        {data.byType.length === 0 ? <p className="ss-muted">Chưa có gợi ý nào trong khoảng thời gian này.</p> : (
          <ScrollArea direction="horizontal" className="sm-table-wrap">
            <table className="sm-table me-table">
              <thead>
                <tr><th>Loại hoạt động</th><th>Đã hiện</th><th>Bắt đầu</th><th>Hoàn thành</th><th aria-label="Biểu đồ" /><th>Phần thưởng TB</th><th>Tăng mastery TB</th></tr>
              </thead>
              <tbody>
                {data.byType.map(row => (
                  <tr key={row.type ?? 'all'}>
                    <td>{TYPE_LABELS[row.type ?? ''] ?? row.type}</td>
                    <td>{fmt(row.shown)}</td>
                    <td>{fmtPct(row.startedPct)}</td>
                    <td>{fmtPct(row.completedPct)}</td>
                    <td><Bar value={row.completedPct} /></td>
                    <td>{fmt(row.averageReward)}</td>
                    <td>{row.averageMasteryGain == null ? '—' : `${fmt(row.averageMasteryGain)} điểm`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </ScrollArea>
        )}
        <p className="ss-note">
          Mức tăng mastery trung bình theo loại là căn cứ để đặt hệ số effect (ADAPTIVE_RECOMMENDATION_EFFECT_*) thay cho giá trị 1.
        </p>
      </Card>

      <Card title="Hoàn thành theo xác suất làm đúng dự đoán">
        <p className="ss-note">
          Quy tắc 85%: bài vừa sức (dự đoán đúng gần {fmt(target)}%) nên có tỉ lệ hoàn thành và mức tăng cao nhất. Dòng tô cam là khoảng chứa mục tiêu.
        </p>
        {data.fitCurve.length === 0 ? <p className="ss-muted">Chưa có gợi ý nào có xác suất dự đoán (chỉ bài luyện kỹ năng và ôn từ có).</p> : (
          <table className="sm-table me-table me-mini">
            <thead><tr><th>Dự đoán đúng</th><th>Đã hiện</th><th>Hoàn thành</th><th aria-label="Biểu đồ" /><th>Tăng mastery TB</th></tr></thead>
            <tbody>
              {data.fitCurve.map(bucket => (
                <tr key={bucket.fromPct} className={target >= bucket.fromPct && target < bucket.toPct ? 'me-row-current' : undefined}>
                  <td>{bucket.fromPct}–{bucket.toPct}%</td>
                  <td>{fmt(bucket.shown)}</td>
                  <td>{fmtPct(bucket.completedPct)}</td>
                  <td><Bar value={bucket.completedPct} /></td>
                  <td>{bucket.averageMasteryGain == null ? '—' : `${fmt(bucket.averageMasteryGain)} điểm`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </>
  )
}
