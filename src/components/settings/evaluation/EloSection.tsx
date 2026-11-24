import ScrollArea from '../../common/ScrollArea'
import type { ModelEvaluation, PredictionMetrics } from '../../../types'
import { Card, Counts, StatusBadge, Verdict, bestOf, fmt, fmtShare } from './shared'

type Elo = ModelEvaluation['elo']

const ROWS: Array<{ key: keyof PredictionMetrics; label: string; lowerIsBetter: boolean; share?: boolean }> = [
  { key: 'logLoss', label: 'Log-loss (thấp hơn tốt hơn)', lowerIsBetter: true },
  { key: 'rmse', label: 'RMSE (thấp hơn tốt hơn)', lowerIsBetter: true },
  { key: 'auc', label: 'AUC (cao hơn tốt hơn, 0,5 = đoán bừa)', lowerIsBetter: false },
  { key: 'accuracy', label: 'Độ chính xác', lowerIsBetter: false, share: true },
]

export default function EloSection({ elo }: { elo: Elo }) {
  const columns: Array<{ label: string; sub: string; metrics: PredictionMetrics }> = [
    { label: 'Đang dùng', sub: `α ${fmt(elo.current.studentAlpha)} · β ${fmt(elo.current.studentBeta)}`, metrics: elo.currentMetrics },
    { label: 'Tốt nhất', sub: `α ${fmt(elo.best.studentAlpha)} · β ${fmt(elo.best.studentBeta)}`, metrics: elo.bestMetrics },
    { label: 'Mốc: tỉ lệ đúng của câu', sub: 'không dùng năng lực', metrics: elo.itemMeanBaseline },
    { label: 'Mốc: tỉ lệ đúng của học viên', sub: 'không dùng độ khó', metrics: elo.studentMeanBaseline },
  ]
  const changed = elo.best.studentAlpha !== elo.current.studentAlpha || elo.best.studentBeta !== elo.current.studentBeta
  const alphas = [...new Set(elo.grid.map(point => point.studentAlpha))].sort((a, b) => a - b)
  const betas = [...new Set(elo.grid.map(point => point.studentBeta))].sort((a, b) => a - b)
  const losses = elo.grid.map(point => point.logLoss).filter((value): value is number => value != null)
  const low = Math.min(...losses)
  const high = Math.max(...losses)

  return (
    <>
      <Card title="Ngữ pháp, Đọc, Nghe (Elo)" aside={<StatusBadge status={elo.status} />}>
        <p className="ss-note">
          Chạy lại lịch sử câu trả lời theo thời gian: 80% cũ để cập nhật năng lực, 20% mới nhất để kiểm tra. Trước mỗi câu ở phần
          kiểm tra, mô hình dự đoán xác suất làm đúng rồi so với kết quả thật.
        </p>
        <Counts items={[
          ['Câu trả lời', fmt(elo.answers)], ['Dùng để kiểm tra', fmt(elo.testAnswers)],
          ['Học viên', fmt(elo.learners)], ['Câu hỏi', fmt(elo.items)],
        ]} />
        <ScrollArea direction="horizontal" className="sm-table-wrap">
          <table className="sm-table me-table">
            <thead>
              <tr>
                <th>Chỉ số</th>
                {columns.map(column => <th key={column.label}>{column.label}<small>{column.sub}</small></th>)}
              </tr>
            </thead>
            <tbody>
              {ROWS.map(row => {
                const values = columns.map(column => column.metrics[row.key] as number | null)
                const best = bestOf(values, row.lowerIsBetter)
                return (
                  <tr key={row.key}>
                    <td>{row.label}</td>
                    {values.map((value, index) => (
                      <td key={columns[index].label} className={value != null && value === best ? 'me-best' : undefined}>
                        {row.share ? fmtShare(value) : fmt(value)}
                      </td>
                    ))}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </ScrollArea>
        {elo.currentMetrics.logLoss != null && (
          <Verdict good={elo.beatsBaselines}>
            {elo.beatsBaselines
              ? 'Tham số đang dùng dự đoán tốt hơn cả hai mốc đơn giản: mô hình Elo có ích.'
              : 'Tham số đang dùng chưa tốt hơn cả hai mốc đơn giản.'}
          </Verdict>
        )}
        {changed && elo.status === 'OK' && (
          <div className="me-config">
            <p>Đề xuất đổi cấu hình (log-loss {fmt(elo.currentMetrics.logLoss)} → {fmt(elo.bestMetrics.logLoss)}):</p>
            <code>
              ADAPTIVE_ELO_STUDENT_ALPHA={elo.best.studentAlpha}{'\n'}ADAPTIVE_ELO_STUDENT_BETA={elo.best.studentBeta}{'\n'}
              ADAPTIVE_ELO_ITEM_ALPHA={elo.best.itemAlpha}{'\n'}ADAPTIVE_ELO_ITEM_BETA={elo.best.itemBeta}
            </code>
          </div>
        )}
      </Card>

      {elo.grid.length > 0 && losses.length > 0 && (
        <Card title="Log-loss theo từng cặp α, β đã thử">
          <p className="ss-note">Ô đậm hơn là dự đoán tốt hơn. Viền cam: đang dùng; dấu ★: tốt nhất.</p>
          <ScrollArea direction="horizontal" className="sm-table-wrap">
            <table className="sm-table me-table me-grid">
              <thead>
                <tr><th>α \ β</th>{betas.map(beta => <th key={beta}>{fmt(beta)}</th>)}</tr>
              </thead>
              <tbody>
                {alphas.map(alpha => (
                  <tr key={alpha}>
                    <th scope="row">{fmt(alpha)}</th>
                    {betas.map(beta => {
                      const point = elo.grid.find(item => item.studentAlpha === alpha && item.studentBeta === beta)
                      const loss = point?.logLoss ?? null
                      const strength = loss == null || high === low ? 0 : (high - loss) / (high - low)
                      const current = alpha === elo.current.studentAlpha && beta === elo.current.studentBeta
                      const best = alpha === elo.best.studentAlpha && beta === elo.best.studentBeta
                      return (
                        <td key={beta} className={current ? 'me-grid-current' : undefined}
                          style={{ background: `rgba(255, 106, 26, ${0.08 + strength * 0.5})` }}>
                          {fmt(loss)}{best ? ' ★' : ''}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </ScrollArea>
        </Card>
      )}
    </>
  )
}
