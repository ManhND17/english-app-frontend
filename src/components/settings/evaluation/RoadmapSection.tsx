import ScrollArea from '../../common/ScrollArea'
import type { RoadmapMetrics } from '../../../types'
import { Bar, Card, Counts, fmt, fmtPct } from './shared'

const days = (value: number | null) => (value == null ? '—' : `${fmt(value)} ngày`)

export default function RoadmapSection({ data }: { data: RoadmapMetrics }) {
  const { stages, checkpoints } = data
  return (
    <>
      <Card title="Ngày học trong chặng">
        <p className="ss-note">
          Mỗi chặng chia thành 7 ngày học. Một ngày học tính từ hôm kế hoạch hôm nay giao nó lần đầu (lọc theo ngày này) đến hôm
          học xong mọi bài của ngày. Mỗi hôm kế hoạch chỉ giao phần bài vừa số phút học viên chọn, nên người chọn ít phút học
          một ngày trong nhiều ngày lịch. &ldquo;Đang kẹt&rdquo; là ngày chưa xong mà đã có ít nhất {data.stallDays} ngày lịch luyện
          (kể cả chưa đạt) nhưng chưa xong phần được giao hôm đó; khi đó kế hoạch giao thêm bài của ngày sau.
        </p>
        {data.days.length === 0 ? <p className="ss-muted">Chưa có ngày học nào được giao trong khoảng thời gian này.</p> : (
          <ScrollArea direction="horizontal" className="sm-table-wrap">
            <table className="sm-table me-table">
              <thead>
                <tr><th>Ngày</th><th>Bắt đầu</th><th>Xong</th><th aria-label="Biểu đồ" /><th>Xong ngay hôm đầu</th><th>Đang kẹt</th><th>Thời gian TB để xong</th></tr>
              </thead>
              <tbody>
                {data.days.map(row => (
                  <tr key={row.dayNumber}>
                    <td>Ngày {row.dayNumber}</td>
                    <td>{fmt(row.started)}</td>
                    <td>{fmt(row.finished)} ({fmtPct(row.finishedPct)})</td>
                    <td><Bar value={row.finishedPct} /></td>
                    <td>{fmtPct(row.finishedSameDayPct)}</td>
                    <td>{fmt(row.stalled)}</td>
                    <td>{days(row.avgCalendarDays)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </ScrollArea>
        )}
        <p className="ss-note">
          Ngày có nhiều người kẹt là ngày quá khó hoặc quá nặng (tỉ lệ xong ngay hôm đầu thấp còn do học viên chọn ít phút): chỉnh phút ước tính mỗi bài
          (ADAPTIVE_ROADMAP_MINUTES_*) để lộ trình sinh sau chia lại cho đều.
        </p>
      </Card>

      <Card title="Chặng và bài kiểm tra cuối chặng">
        <p className="ss-note">
          Một chặng tính từ ngày đầu tiên được giao bài đến khi học xong bài cuối, lọc theo ngày xong. Bài kiểm tra cuối chặng lọc theo ngày nộp.
        </p>
        <Counts items={[
          ['Chặng đã xong', fmt(stages.completed)],
          ['Thời gian TB', days(stages.avgCalendarDays)],
          ['Trung vị', days(stages.medianCalendarDays)],
        ]} />
        <Counts items={[
          ['Lượt kiểm tra', fmt(checkpoints.attempts)],
          ['Lượt đạt', `${fmt(checkpoints.passed)} (${fmtPct(checkpoints.passedPct)})`],
          ['Chặng có người làm', fmt(checkpoints.stages)],
          ['Điểm TB', fmtPct(checkpoints.avgScorePercent)],
        ]} />
      </Card>
    </>
  )
}
