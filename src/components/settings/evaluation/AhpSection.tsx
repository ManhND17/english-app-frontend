import { useState } from 'react'
import { Calculator, Copy, Plus, Trash2 } from 'lucide-react'
import Button from '../../common/Button'
import { toast } from '../../../lib/toast'
import { adaptiveEvaluationService } from '../../../services/adaptiveEvaluationService'
import type { AhpResult } from '../../../types'
import { Bar, Card, fmt } from './shared'

const CRITERIA = [
  { key: 'NEED', label: 'Lấp chỗ yếu' },
  { key: 'GOAL', label: 'Đúng mục tiêu' },
  { key: 'ROADMAP', label: 'Bám lộ trình' },
  { key: 'DEADLINE', label: 'Kịp hạn nộp' },
]
/** Saaty's scale: how much more important the row criterion is than the column one. */
const SCALE: Array<{ value: number; label: string }> = [
  { value: 1 / 9, label: '1/9' }, { value: 1 / 7, label: '1/7' }, { value: 1 / 5, label: '1/5' }, { value: 1 / 3, label: '1/3' },
  { value: 1, label: '1 – ngang nhau' }, { value: 3, label: '3 – hơn một chút' }, { value: 5, label: '5 – hơn rõ' },
  { value: 7, label: '7 – hơn nhiều' }, { value: 9, label: '9 – tuyệt đối' },
]
const PAIRS: Array<[number, number]> = []
for (let i = 0; i < CRITERIA.length; i++) for (let j = i + 1; j < CRITERIA.length; j++) PAIRS.push([i, j])

type Judgement = number[]

const neutral = (): Judgement => PAIRS.map(() => 1)

function matrix(judgement: Judgement): number[][] {
  const n = CRITERIA.length
  const result: number[][] = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)))
  PAIRS.forEach(([i, j], index) => {
    result[i][j] = judgement[index]
    result[j][i] = 1 / judgement[index]
  })
  return result
}

export default function AhpSection() {
  const [judges, setJudges] = useState<Judgement[]>([neutral()])
  const [result, setResult] = useState<AhpResult | null>(null)
  const [busy, setBusy] = useState(false)

  const update = (judge: number, pair: number, value: number) => {
    setJudges(current => current.map((item, index) => (index === judge ? item.map((v, p) => (p === pair ? value : v)) : item)))
    setResult(null)
  }

  const compute = async () => {
    setBusy(true)
    try {
      setResult(await adaptiveEvaluationService.ahp(judges.map(matrix)))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không tính được trọng số.')
    } finally {
      setBusy(false)
    }
  }

  const config = result ? Object.entries(result.configuration).map(([key, value]) => `${key}=${value}`).join('\n') : ''

  return (
    <>
      <Card title="Trọng số ưu tiên bằng AHP">
        <p className="ss-note">
          Mỗi giáo viên so sánh từng cặp tiêu chí: tiêu chí bên trái quan trọng hơn bên phải bao nhiêu (thang Saaty 1–9; chọn 1/3, 1/5…
          nếu bên phải quan trọng hơn). Hệ thống gộp bằng trung bình nhân, tính trọng số và tỉ số nhất quán CR; chỉ dùng kết quả khi CR &lt; 0,1.
          Không lưu gì vào hệ thống.
        </p>
        {judges.map((judgement, judge) => (
          <div key={judge} className="me-judge">
            <div className="me-judge-head">
              <strong>Giáo viên {judge + 1}</strong>
              {judges.length > 1 && (
                <Button variant="ghost" icon={<Trash2 size={14} />} onClick={() => { setJudges(c => c.filter((_, i) => i !== judge)); setResult(null) }}>
                  Bỏ
                </Button>
              )}
            </div>
            <div className="me-pairs">
              {PAIRS.map(([i, j], pair) => (
                <label key={pair} className="me-pair">
                  <span>{CRITERIA[i].label} <em>so với</em> {CRITERIA[j].label}</span>
                  <select className="cm-select" value={judgement[pair]} onChange={event => update(judge, pair, Number(event.target.value))}>
                    {SCALE.map(item => <option key={item.label} value={item.value}>{item.label}</option>)}
                  </select>
                </label>
              ))}
            </div>
          </div>
        ))}
        <div className="ss-actions">
          <Button variant="outline" icon={<Plus size={15} />} disabled={judges.length >= 10}
            onClick={() => { setJudges(c => [...c, neutral()]); setResult(null) }}>Thêm giáo viên</Button>
          <Button icon={<Calculator size={15} />} loading={busy} onClick={compute}>Tính trọng số</Button>
        </div>
      </Card>

      {result && (
        <Card title="Kết quả" aside={<span className={`me-badge ${result.consistent ? 'me-badge--ok' : 'me-badge--bad'}`}>
          CR = {fmt(result.consistencyRatio)} {result.consistent ? '(nhất quán)' : '(chưa nhất quán)'}</span>}>
          <div className="ss-weights">
            {CRITERIA.map(item => (
              <div key={item.key} className="ss-weight">
                <span>{item.label}</span>
                <Bar value={result.weights[item.key] ?? 0} max={1} />
                <strong>{fmt(result.weights[item.key])}</strong>
              </div>
            ))}
          </div>
          <dl className="ss-params">
            <div><dt>Số giáo viên</dt><dd>{result.judges}</dd></div>
            <div><dt>λmax / CI</dt><dd>{fmt(result.lambdaMax)} / {fmt(result.consistencyIndex)}</dd></div>
            <div><dt>CR từng giáo viên</dt><dd>{result.judgeConsistencyRatios.map((cr, i) => `GV ${i + 1}: ${fmt(cr)}`).join(' · ')}</dd></div>
            <div>
              <dt>Trọng số ưu tiên (so với "Lấp chỗ yếu")</dt>
              <dd>{Object.entries(result.priorityWeights).map(([key, value]) => `${key} ${fmt(value)}`).join(' · ')}</dd>
            </div>
          </dl>
          {result.consistent ? (
            <div className="me-config">
              <p>Đặt các biến môi trường sau cho backend rồi triển khai lại:</p>
              <code>{config}</code>
              <Button variant="outline" icon={<Copy size={14} />} onClick={() => {
                navigator.clipboard?.writeText(config).then(() => toast.success('Đã chép cấu hình.')).catch(() => undefined)
              }}>Chép</Button>
            </div>
          ) : (
            <p className="me-verdict me-verdict--bad">
              CR ≥ 0,1: các so sánh mâu thuẫn nhau (ví dụ A hơn B, B hơn C nhưng C hơn A). Xem lại phiếu có CR cao nhất.
            </p>
          )}
        </Card>
      )}
    </>
  )
}
