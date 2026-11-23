import { ReactNode, useEffect, useState } from 'react'
import { Lock, RefreshCw } from 'lucide-react'
import Button from '../common/Button'
import Formula, { FormulaDef } from './Formula'
import SectionLayout from './SectionLayout'
import { toast } from '../../lib/toast'
import { systemSettingService } from '../../services/systemSettingService'
import type { AlgorithmParameters } from '../../types'

const SKILL_LABELS: Record<string, string> = {
  VOCABULARY: 'Từ vựng', GRAMMAR: 'Ngữ pháp', READING: 'Đọc', LISTENING: 'Nghe', PRONUNCIATION: 'Phát âm',
}
const SOURCE_LABELS: Record<string, string> = {
  VOCABULARY_REVIEW: 'Ôn từ vựng', PRONUNCIATION: 'Luyện phát âm', SKILL_EXERCISE: 'Bài luyện kỹ năng', SPEAKING: 'Luyện nói AI',
}
const WEIGHT_LABELS: Array<[keyof AlgorithmParameters['recommendation']['weights'], string]> = [
  ['dueUrgency', 'Độ gấp đến hạn ôn'], ['weakness', 'Điểm yếu'], ['roadmap', 'Lộ trình'], ['goal', 'Mục tiêu'], ['freshness', 'Độ mới'],
]

const number = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 3 })
const num = (value: number) => number.format(value)

type AlgorithmSection = 'sm2' | 'placement' | 'learner' | 'recommendation'

const SECTIONS: Array<{ key: AlgorithmSection; label: string }> = [
  { key: 'sm2', label: 'Lịch ôn từ vựng (SM-2)' },
  { key: 'placement', label: 'Bài kiểm tra thích ứng' },
  { key: 'learner', label: 'Mức thành thạo kỹ năng' },
  { key: 'recommendation', label: 'Gợi ý học mỗi ngày' },
]

function Params({ rows }: { rows: Array<[string, ReactNode]> }) {
  return (
    <dl className="ss-params">
      {rows.map(([label, value]) => (
        <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
      ))}
    </dl>
  )
}

function AlgorithmCard({ title, formula, children }: { title: string; formula: FormulaDef; children: ReactNode }) {
  return (
    <section className="ss-card ss-card--readonly">
      <header className="ss-card-header">
        <h3>{title}</h3>
        <span className="ss-badge"><Lock size={12} aria-hidden="true" /> Chỉ xem</span>
      </header>
      <Formula formula={formula} />
      {children}
    </section>
  )
}

export default function AlgorithmsPanel() {
  const [data, setData] = useState<AlgorithmParameters | null>(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [section, setSection] = useState<AlgorithmSection>('sm2')

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setFailed(false)
    systemSettingService.algorithms()
      .then(result => { if (!cancelled) setData(result) })
      .catch(err => {
        if (cancelled) return
        setFailed(true)
        toast.error(err instanceof Error ? err.message : 'Không tải được tham số thuật toán.')
      })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [attempt])

  if (loading) return <p className="ss-muted ss-state">Đang tải…</p>
  if (failed || !data) {
    return (
      <div className="ss-state">
        <p className="ss-muted">Không tải được tham số thuật toán.</p>
        <Button variant="outline" icon={<RefreshCw size={15} />} onClick={() => setAttempt(value => value + 1)}>Thử lại</Button>
      </div>
    )
  }

  const { sm2, placement, learner, recommendation } = data
  return (
    <SectionLayout items={SECTIONS} active={section} onSelect={key => setSection(key as AlgorithmSection)}>
      <p className="ss-note">
        Các tham số này đã được hiệu chỉnh cho thuật toán học thích ứng nên cố ý không cho chỉnh trên giao diện; muốn đổi cần cập nhật cấu hình và triển khai lại.
        Giá trị hiển thị lấy trực tiếp từ hệ thống đang chạy.
      </p>

      {section === 'sm2' && (<AlgorithmCard title="Lịch ôn từ vựng (SM-2)"
        formula={{
          lines: [
            {
              label: 'Khoảng cách đến lần ôn kế tiếp (sau khi nhớ)',
              tex: String.raw`I_n = \begin{cases} I_1 & n = 1 \\ I_2 & n = 2 \\ I_{n-1} \cdot EF & n \ge 3 \end{cases}`,
              substituted: String.raw`I_n = \begin{cases} ${sm2.firstIntervalDays} & n = 1 \\ ${sm2.secondIntervalDays} & n = 2 \\ I_{n-1} \cdot EF & n \ge 3 \end{cases}`,
            },
            {
              label: 'Cập nhật hệ số dễ sau mỗi lần ôn',
              tex: String.raw`EF' = \max\bigl(EF_{\min},\; EF + 0{,}1 - (5 - q)\,(0{,}08 + 0{,}02\,(5 - q))\bigr)`,
              substituted: String.raw`EF' = \max\bigl(${num(sm2.minEasiness)},\; EF + 0{,}1 - (${sm2.maxQuality} - q)\,(0{,}08 + 0{,}02\,(${sm2.maxQuality} - q))\bigr)`,
            },
          ],
          legend: [
            { tex: 'I_n', text: 'số ngày đến lần ôn thứ n', value: String.raw`I_1 = ${sm2.firstIntervalDays},\ I_2 = ${sm2.secondIntervalDays}` },
            { tex: 'EF', text: 'hệ số dễ của từ', value: String.raw`EF_0 = ${num(sm2.initialEasiness)}` },
            { tex: String.raw`EF_{\min}`, text: 'hệ số dễ tối thiểu', value: num(sm2.minEasiness) },
            { tex: 'q', text: 'chất lượng nhớ của lần ôn', value: String.raw`0 \le q \le ${sm2.maxQuality}` },
          ],
          notes: [`Quên (q < ${sm2.rememberedQuality}): quay về lần ôn thứ nhất, ${sm2.firstIntervalDays} ngày.`],
        }}>
        <Params rows={[
          ['Hệ số dễ ban đầu', num(sm2.initialEasiness)],
          ['Hệ số dễ tối thiểu', num(sm2.minEasiness)],
          ['Chất lượng tối đa', sm2.maxQuality],
          ['Chất lượng tính là "đã nhớ"', `≥ ${sm2.rememberedQuality}`],
          ['Thành thạo', `${sm2.masteredRepetitions} lần nhớ liên tiếp, lần cuối chất lượng ≥ ${sm2.masteredMinQuality}`],
          ['Chất lượng theo đánh giá', Object.entries(sm2.qualityByRating).map(([rating, quality]) => `${rating} = ${quality}`).join(' · ')],
          ['Chất lượng theo số câu đúng trong lượt chơi', Object.entries(sm2.qualityByCorrectAnswersInRound).map(([correct, quality]) => `${correct} đúng = ${quality}`).join(' · ')],
        ]} />
      </AlgorithmCard>)}

      {section === 'placement' && (<AlgorithmCard title="Bài kiểm tra đầu vào và cuối khóa (thích ứng)"
        formula={{
          lines: [
            { label: 'Bậc khởi đầu của mỗi kỹ năng', tex: String.raw`L_0 = L_{\text{start}}`, substituted: String.raw`L_0 = \text{${placement.startLevel}}` },
            { label: 'Sau mỗi câu trả lời', tex: String.raw`L_{k+1} = L_k + c_k`, substituted: String.raw`c_k = \begin{cases} +1 & \text{correct} \\ -1 & \text{wrong} \end{cases}` },
          ],
          legend: [
            { tex: 'L_k', text: 'ước lượng bậc CEFR của một kỹ năng sau k câu (mỗi kỹ năng ước lượng riêng)' },
            { tex: 'c_k', text: 'tăng một bậc nếu trả lời đúng, giảm một bậc nếu sai' },
          ],
          notes: ['Câu hỏi luân phiên theo thứ tự kỹ năng. Mức mỗi kỹ năng không vượt quá bậc khó nhất học viên thực sự gặp; trình độ chung là trung vị các kỹ năng.'],
        }}>
        <Params rows={[
          ['Thứ tự kỹ năng', placement.skillOrder.map(skill => SKILL_LABELS[skill] ?? skill).join(' → ')],
          ['Các bậc CEFR', placement.levels.join(' < ')],
          ['Bậc khởi đầu', placement.startLevel],
          ['Số câu bài đầu vào', placement.placementQuestions],
          ['Số câu bài cuối khóa', placement.finalTestQuestions],
        ]} />
      </AlgorithmCard>)}

      {section === 'learner' && (<AlgorithmCard title="Cập nhật mức thành thạo kỹ năng"
        formula={{
          lines: [
            {
              label: 'Mức thành thạo kỹ năng',
              tex: String.raw`M' = M + \alpha \cdot r \cdot (x - M)`,
              substituted: String.raw`M' = M + ${num(learner.alpha)} \cdot r \cdot (x - M)`,
            },
            {
              label: 'Điểm gần đây (trung bình trượt)',
              tex: String.raw`R' = R + \beta \cdot (x - R)`,
              substituted: String.raw`R' = R + ${num(learner.recentScoreWeight)} \cdot (x - R)`,
            },
          ],
          legend: [
            { tex: 'M', text: 'mức thành thạo hiện tại (M′ là mức mới)' },
            { tex: 'R', text: 'điểm gần đây hiện tại (R′ là giá trị mới)' },
            { tex: 'x', text: 'điểm của lần quan sát mới' },
            { tex: 'r', text: 'độ tin cậy của nguồn dữ liệu (xem bảng bên dưới)' },
            { tex: String.raw`\alpha`, text: 'tốc độ học', value: num(learner.alpha) },
            { tex: String.raw`\beta`, text: 'hệ số điểm gần đây', value: num(learner.recentScoreWeight) },
          ],
          notes: ['Lần quan sát đầu tiên của một kỹ năng đặt M và R bằng đúng điểm x.'],
        }}>
        <Params rows={[
          ['Alpha (tốc độ học)', num(learner.alpha)],
          ['Hệ số điểm gần đây', num(learner.recentScoreWeight)],
          ['Độ tin cậy bài đầu vào', num(learner.placementConfidence)],
          ['Độ tin cậy bài cuối khóa', num(learner.finalTestConfidence)],
          ...Object.entries(learner.reliabilityBySource).map(([source, value]): [string, ReactNode] => [`Độ tin cậy: ${SOURCE_LABELS[source] ?? source}`, num(value)]),
        ]} />
      </AlgorithmCard>)}

      {section === 'recommendation' && (<AlgorithmCard title="Gợi ý học mỗi ngày"
        formula={{
          lines: [{
            label: 'Điểm của mỗi gợi ý',
            tex: String.raw`S = \sum_{i=1}^{5} w_i \, f_i`,
            substituted: `S = ${WEIGHT_LABELS.map(([key], index) => `${num(recommendation.weights[key])}\\,f_${index + 1}`).join(' + ')}`,
          }],
          legend: WEIGHT_LABELS.map(([key, label], index) => ({
            tex: `f_${index + 1}`,
            text: `${label}, mức đáp ứng từ 0 đến 1`,
            value: `w_${index + 1} = ${num(recommendation.weights[key])}`,
          })),
          notes: ['Các gợi ý điểm cao nhất được xếp vào kế hoạch trong ngân sách thời gian.'],
        }}>
        <div className="ss-weights">
          {WEIGHT_LABELS.map(([key, label]) => (
            <div key={key} className="ss-weight">
              <span>{label}</span>
              <div className="ss-weight-bar" aria-hidden="true"><i style={{ width: `${recommendation.weights[key] * 100}%` }} /></div>
              <strong>{num(recommendation.weights[key])}</strong>
            </div>
          ))}
        </div>
        <Params rows={[
          ['Phiên bản bộ luật', recommendation.rulesVersion],
          ['Ngân sách mặc định', `${recommendation.defaultBudgetMinutes} phút`],
          ['Ngưỡng âm yếu', `< ${recommendation.weakPhonemeThreshold} điểm`],
          ['Số âm yếu gợi ý mỗi ngày', recommendation.maxWeakPhonemes],
          ['Không gợi ý lại âm vừa luyện trong', `${recommendation.recentPracticeMinutes} phút`],
          ['Bài tập sắp đến hạn trong', `${recommendation.assignmentHorizonDays} ngày`],
          ['Bài tập quá hạn gợi ý mỗi ngày', recommendation.maxOverdueAssignments],
          ['Từ mới theo giáo trình mỗi khóa học mỗi ngày', recommendation.classSyllabusWords],
          ['Làm mới kế hoạch sau', `${recommendation.refreshAfterMinutes} phút`],
        ]} />
      </AlgorithmCard>)}
    </SectionLayout>
  )
}
