import ScrollArea from '../../common/ScrollArea'
import type { KalmanErrors, ModelEvaluation } from '../../../types'
import { Bar, Card, Counts, StatusBadge, Verdict, bestOf, fmt } from './shared'

type Kalman = ModelEvaluation['kalman'][number]

const SKILL_LABELS: Record<string, string> = { PRONUNCIATION: 'Phát âm', SPEAKING: 'Luyện nói' }
const ENV: Record<string, string> = { PRONUNCIATION: 'ADAPTIVE_KALMAN_PRONUNCIATION_NOISE', SPEAKING: 'ADAPTIVE_KALMAN_SPEAKING_NOISE' }

function SkillCard({ item }: { item: Kalman }) {
  const columns: Array<{ label: string; sub: string; errors: KalmanErrors }> = [
    { label: 'Đang dùng', sub: `q ${fmt(item.processNoisePerDay)}`, errors: item.current },
    { label: 'Tốt nhất', sub: `q ${fmt(item.bestProcessNoisePerDay)}`, errors: item.best },
    { label: 'Mốc: trung bình trượt cũ', sub: 'α = 0,2', errors: item.movingAverageBaseline },
    { label: 'Mốc: điểm lần trước', sub: '', errors: item.lastScoreBaseline },
  ]
  const maxRmse = Math.max(1, ...item.grid.map(point => point.rmse ?? 0))
  const noiseOff = item.estimatedMeasurementNoise != null
    && Math.abs(item.estimatedMeasurementNoise - item.measurementNoise) / item.measurementNoise > 0.3

  return (
    <Card title={`${SKILL_LABELS[item.skill] ?? item.skill} (lọc Kalman)`} aside={<StatusBadge status={item.status} />}>
      <Counts items={[
        ['Điểm', fmt(item.scores)], ['Dùng để kiểm tra', fmt(item.testScores)], ['Học viên', fmt(item.learners)],
      ]} />
      <ScrollArea direction="horizontal" className="sm-table-wrap">
        <table className="sm-table me-table">
          <thead>
            <tr><th>Sai số dự đoán điểm lần sau</th>{columns.map(c => <th key={c.label}>{c.label}<small>{c.sub}</small></th>)}</tr>
          </thead>
          <tbody>
            {(['mae', 'rmse'] as const).map(key => {
              const values = columns.map(column => column.errors[key])
              const best = bestOf(values, true)
              return (
                <tr key={key}>
                  <td>{key === 'mae' ? 'MAE (điểm)' : 'RMSE (điểm)'}</td>
                  {values.map((value, index) => (
                    <td key={columns[index].label} className={value != null && value === best ? 'me-best' : undefined}>{fmt(value)}</td>
                  ))}
                </tr>
              )
            })}
          </tbody>
        </table>
      </ScrollArea>
      {item.current.rmse != null && (
        <Verdict good={item.beatsMovingAverage}>
          {item.beatsMovingAverage ? 'Kalman dự đoán tốt hơn trung bình trượt cũ.' : 'Kalman chưa tốt hơn trung bình trượt cũ.'}
        </Verdict>
      )}
      <dl className="ss-params">
        <div><dt>Sai số một lần chấm (r) đang cấu hình</dt><dd>{fmt(item.measurementNoise)} (±{fmt(Math.sqrt(item.measurementNoise))} điểm)</dd></div>
        <div>
          <dt>Ước lượng từ các cặp điểm cùng ngày</dt>
          <dd>{item.estimatedMeasurementNoise == null ? 'Chưa có cặp điểm cùng ngày'
            : `${fmt(item.estimatedMeasurementNoise)} (±${fmt(Math.sqrt(item.estimatedMeasurementNoise))} điểm)`}</dd>
        </div>
      </dl>
      {noiseOff && item.status === 'OK' && (
        <div className="me-config">
          <p>Sai số đo thực tế lệch hơn 30% so với cấu hình, cân nhắc đổi:</p>
          <code>{ENV[item.skill] ?? 'ADAPTIVE_KALMAN_*_NOISE'}={Math.round(item.estimatedMeasurementNoise ?? 0)}</code>
        </div>
      )}
      {item.grid.length > 0 && (
        <table className="sm-table me-table me-mini">
          <thead><tr><th>q (độ bất định tăng mỗi ngày)</th><th>RMSE</th><th aria-label="Biểu đồ" /></tr></thead>
          <tbody>
            {item.grid.map(point => (
              <tr key={point.processNoisePerDay}
                className={point.processNoisePerDay === item.processNoisePerDay ? 'me-row-current' : undefined}>
                <td>{fmt(point.processNoisePerDay)}{point.processNoisePerDay === item.bestProcessNoisePerDay ? ' ★' : ''}</td>
                <td>{fmt(point.rmse)}</td>
                <td><Bar value={point.rmse} max={maxRmse} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Card>
  )
}

export default function KalmanSection({ kalman }: { kalman: Kalman[] }) {
  return (
    <>
      <p className="ss-note">
        Chạy lại điểm phát âm và luyện nói theo thời gian; với mỗi điểm ở phần kiểm tra (20% mới nhất), lấy mức thành thạo ước lượng
        ngay trước đó làm dự đoán. Dòng tô cam là q đang dùng, ★ là q tốt nhất.
      </p>
      {kalman.map(item => <SkillCard key={item.skill} item={item} />)}
    </>
  )
}
