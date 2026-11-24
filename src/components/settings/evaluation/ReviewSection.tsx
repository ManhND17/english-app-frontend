import ScrollArea from '../../common/ScrollArea'
import type { CalibrationStatus, ReviewCalibration } from '../../../types'
import { Bar, Card, fmt, fmtPct } from './shared'

const STATUS: Record<CalibrationStatus, { text: string; className: string }> = {
  OK: { text: 'Đạt', className: 'me-badge--ok' },
  TOO_LOW: { text: 'Thấp hơn mục tiêu', className: 'me-badge--bad' },
  TOO_HIGH: { text: 'Cao hơn mục tiêu', className: 'me-badge--warn' },
  NOT_ENOUGH_DATA: { text: 'Chưa đủ dữ liệu', className: 'me-badge--warn' },
}
const RATING: Record<string, string> = { AGAIN: 'Again (quên)', HARD: 'Hard', GOOD: 'Good', EASY: 'Easy' }

export default function ReviewSection({ data }: { data: ReviewCalibration }) {
  return (
    <>
      <Card title="Mức chấm của phiên ôn từ">
        <p className="ss-note">
          Từ được chấm Hard, Good, Easy có thật sự được nhớ ở lần ôn sau như mong muốn không. Hệ số đang dùng: chậm ×{fmt(data.slowFactor)},
          nhanh ×{fmt(data.fastFactor)}. Cần ít nhất {data.minReviews} lượt mỗi mức mới kết luận. Vạch đen trên thanh là độ nhớ FSRS dự đoán.
        </p>
        <ScrollArea direction="horizontal" className="sm-table-wrap">
          <table className="sm-table me-table">
            <thead>
              <tr>
                <th>Mức</th><th>Số lượt</th><th>Nhớ ở lần sau</th><th aria-label="Biểu đồ" /><th>Mục tiêu</th>
                <th>FSRS dự đoán</th><th>Cách nhau TB</th><th>Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {data.ratings.map(row => (
                <tr key={row.rating}>
                  <td>{RATING[row.rating] ?? row.rating}</td>
                  <td>{fmt(row.reviews)}</td>
                  <td>{fmtPct(row.recalledNextPct)}</td>
                  <td><Bar value={row.recalledNextPct} marker={row.predictedRecallPct} /></td>
                  <td>{row.targetLowPct == null ? '—' : `${row.targetLowPct}–${row.targetHighPct}%`}</td>
                  <td>{fmtPct(row.predictedRecallPct)}</td>
                  <td>{row.averageGapDays == null ? '—' : `${fmt(row.averageGapDays)} ngày`}</td>
                  <td><span className={`me-badge ${STATUS[row.status].className}`}>{STATUS[row.status].text}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollArea>
        {data.ratings.filter(row => row.suggestion).map(row => (
          <div key={row.rating} className="me-config"><p>Đề xuất ({RATING[row.rating]}):</p><code>{row.suggestion}</code></div>
        ))}
      </Card>

      <Card title="Độ khớp của FSRS: dự đoán so với thực tế">
        <p className="ss-note">
          Các lượt ôn được chia theo độ nhớ FSRS dự đoán lúc tạo phiên. FSRS khớp tốt khi tỉ lệ nhớ thật gần với dự đoán (thanh gần vạch đen).
        </p>
        {data.fsrsCalibration.length === 0 ? <p className="ss-muted">Chưa có lượt ôn nào trong khoảng thời gian này.</p> : (
          <ScrollArea direction="horizontal" className="sm-table-wrap">
            <table className="sm-table me-table">
              <thead>
                <tr><th>Dự đoán trong khoảng</th><th>Số lượt</th><th>Dự đoán TB</th><th>Nhớ thật</th><th aria-label="Biểu đồ" /><th>Chênh lệch</th></tr>
              </thead>
              <tbody>
                {data.fsrsCalibration.map(bin => {
                  const gap = bin.predictedPct == null || bin.rememberedPct == null ? null : bin.rememberedPct - bin.predictedPct
                  return (
                    <tr key={bin.fromPct}>
                      <td>{bin.fromPct}–{bin.toPct}%</td>
                      <td>{fmt(bin.reviews)}</td>
                      <td>{fmtPct(bin.predictedPct)}</td>
                      <td>{fmtPct(bin.rememberedPct)}</td>
                      <td><Bar value={bin.rememberedPct} marker={bin.predictedPct} /></td>
                      <td className={gap != null && Math.abs(gap) > 10 ? 'me-off' : undefined}>
                        {gap == null ? '—' : `${gap > 0 ? '+' : ''}${fmt(gap)} điểm %`}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </ScrollArea>
        )}
      </Card>
    </>
  )
}
