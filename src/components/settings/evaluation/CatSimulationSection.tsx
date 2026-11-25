import { useState } from 'react'
import { Play } from 'lucide-react'
import Button from '../../common/Button'
import ScrollArea from '../../common/ScrollArea'
import { toast } from '../../../lib/toast'
import { adaptiveEvaluationService } from '../../../services/adaptiveEvaluationService'
import type { CatSimulation, CatSimulationMetrics } from '../../../types'
import { Card, Counts, Verdict, bestOf, fmt, fmtPct } from './shared'

const SKILL_LABELS: Record<string, string> = { VOCABULARY: 'Từ vựng', GRAMMAR: 'Ngữ pháp', READING: 'Đọc', LISTENING: 'Nghe' }

const ROWS: Array<{ key: keyof CatSimulationMetrics; label: string; lowerIsBetter: boolean; pct?: boolean; unit?: string }> = [
  { key: 'mae', label: 'Sai số năng lực trung bình (MAE)', lowerIsBetter: true, unit: ' điểm' },
  { key: 'rmse', label: 'RMSE', lowerIsBetter: true, unit: ' điểm' },
  { key: 'cefrExactPct', label: 'Đúng bậc CEFR', lowerIsBetter: false, pct: true },
  { key: 'cefrWithinOnePct', label: 'Lệch không quá 1 bậc', lowerIsBetter: false, pct: true },
  { key: 'coverage90Pct', label: 'Khoảng 90% chứa năng lực thật', lowerIsBetter: false, pct: true },
  { key: 'averageSd', label: 'Độ lệch chuẩn ước lượng TB', lowerIsBetter: true, unit: ' điểm' },
  { key: 'p95SelectionMs', label: 'Thời gian chọn câu P95', lowerIsBetter: true, unit: ' ms' },
]

function format(value: number | null, row: (typeof ROWS)[number]) {
  if (value == null) return '—'
  return row.pct ? fmtPct(value) : `${fmt(value)}${row.unit ?? ''}`
}

/** Staircase against the Bayesian adaptive test on simulated learners, run on demand. */
export default function CatSimulationSection() {
  const [purpose, setPurpose] = useState<'PLACEMENT' | 'FINAL'>('PLACEMENT')
  const [learners, setLearners] = useState(500)
  const [seed, setSeed] = useState(42)
  const [data, setData] = useState<CatSimulation | null>(null)
  const [busy, setBusy] = useState(false)

  const run = async () => {
    setBusy(true)
    try {
      setData(await adaptiveEvaluationService.catSimulation(purpose, Math.max(50, Math.min(5000, learners)), seed))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không chạy được mô phỏng.')
    } finally {
      setBusy(false)
    }
  }

  const ideal = data?.scenarios.find(item => item.key === 'IDEAL')
  return (
    <>
      <Card title="Mô phỏng bài kiểm tra thích ứng">
        <p className="ss-note">
          Học viên ảo có năng lực thật đã biết làm bài trên ngân hàng câu hỏi thật, cùng số câu cho mỗi kỹ năng, một lần theo cách cũ
          (staircase: đúng lên một bậc, sai xuống một bậc) và một lần theo Bayesian CAT. Có thêm kịch bản đoán đáp án và độ khó gắn sai
          để xem mô hình chịu được dữ liệu không đúng giả định đến đâu. Cùng seed cho cùng kết quả.
        </p>
        <div className="me-sim-controls">
          <label className="me-pair">
            <span>Bài kiểm tra</span>
            <select className="cm-select me-select" value={purpose} onChange={event => setPurpose(event.target.value as 'PLACEMENT' | 'FINAL')}>
              <option value="PLACEMENT">Đầu vào</option>
              <option value="FINAL">Cuối khóa</option>
            </select>
          </label>
          <label className="me-pair">
            <span>Số học viên ảo</span>
            <input className="cm-input me-number" type="number" min={50} max={5000} step={50} value={learners}
              onChange={event => setLearners(Number(event.target.value) || 0)} />
          </label>
          <label className="me-pair">
            <span>Seed</span>
            <input className="cm-input me-number" type="number" value={seed} onChange={event => setSeed(Number(event.target.value) || 0)} />
          </label>
          <Button icon={<Play size={15} />} loading={busy} onClick={run}>Chạy mô phỏng</Button>
        </div>
      </Card>

      {data && (
        <>
          <Card title="Ngân hàng câu hỏi dùng để mô phỏng">
            <Counts items={[
              ['Câu mỗi kỹ năng', fmt(data.itemsPerSkill)],
              ['Học viên ảo', fmt(data.learners)],
              ...Object.entries(data.bankSizes).map(([skill, size]): [string, string] => [`Câu ${SKILL_LABELS[skill] ?? skill}`, fmt(size)]),
            ]} />
            {data.syntheticBanks.length > 0 && (
              <p className="me-verdict me-verdict--bad">
                Ngân hàng câu của {data.syntheticBanks.map(skill => SKILL_LABELS[skill] ?? skill).join(', ')} còn quá ít, nên kỹ năng đó được mô
                phỏng trên ngân hàng giả lập trải đều các bậc. Cần bổ sung câu hỏi trước khi kết luận cho ngân hàng thật.
              </p>
            )}
            {ideal && (
              <Verdict good={ideal.bayes.mae < ideal.staircase.mae}>
                {ideal.bayes.mae < ideal.staircase.mae
                  ? `Khi dữ liệu đúng giả định, Bayesian CAT giảm sai số năng lực từ ${fmt(ideal.staircase.mae)} xuống ${fmt(ideal.bayes.mae)} điểm.`
                  : 'Trên ngân hàng câu này, Bayesian CAT chưa giảm được sai số so với staircase.'}
              </Verdict>
            )}
          </Card>

          {data.scenarios.map(scenario => (
            <Card key={scenario.key} title={scenario.label}>
              <p className="ss-note">
                Đoán đúng tối thiểu {fmtPct(scenario.guessing * 100)}; độ khó thật lệch nhãn trung bình ±{fmt(scenario.difficultyNoise)} điểm.
              </p>
              <ScrollArea direction="horizontal" className="sm-table-wrap">
                <table className="sm-table me-table">
                  <thead><tr><th>Chỉ số</th><th>Staircase (cũ)</th><th>Bayesian CAT</th></tr></thead>
                  <tbody>
                    {ROWS.map(row => {
                      const values = [scenario.staircase[row.key], scenario.bayes[row.key]] as Array<number | null>
                      const best = row.key === 'coverage90Pct' || row.key === 'averageSd' ? null : bestOf(values, row.lowerIsBetter)
                      return (
                        <tr key={row.key}>
                          <td>{row.label}</td>
                          {values.map((value, index) => (
                            <td key={index} className={value != null && value === best ? 'me-best' : undefined}>{format(value, row)}</td>
                          ))}
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </ScrollArea>
            </Card>
          ))}
          <p className="ss-note">Kết quả mô phỏng chỉ cho thấy độ chính xác khi giả định gần đúng; không phải bằng chứng hiệu quả học thật.</p>
        </>
      )}
    </>
  )
}
