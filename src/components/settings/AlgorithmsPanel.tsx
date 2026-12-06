import { ReactNode, useEffect, useState } from 'react'
import { Lock, RefreshCw } from 'lucide-react'
import Button from '../common/Button'
import Formula, { FormulaDef } from './Formula'
import SectionErrorBoundary from './SectionErrorBoundary'
import SectionLayout from './SectionLayout'
import { toast } from '../../lib/toast'
import { systemSettingService } from '../../services/systemSettingService'
import type { AlgorithmParameters } from '../../types'

const SKILL_LABELS: Record<string, string> = {
  VOCABULARY: 'Từ vựng', GRAMMAR: 'Ngữ pháp', READING: 'Đọc', LISTENING: 'Nghe', PRONUNCIATION: 'Phát âm',
}
const PRIORITY_LABELS: Array<[keyof AlgorithmParameters['recommendation']['priorityWeights'], string]> = [
  ['goal', 'Đúng mục tiêu cá nhân'], ['roadmap', 'Thuộc lộ trình tuần này'], ['deadline', 'Bài tập sắp đến hạn'],
]
const ITEM_TYPE_LABELS: Record<string, string> = {
  VOCABULARY_REVIEW: 'Ôn từ đến hạn', VOCABULARY_TOPIC: 'Từ mới', ROADMAP_MODULE: 'Bài lộ trình', ROADMAP_CHECKPOINT: 'Kiểm tra cuối chặng', PRONUNCIATION: 'Luyện âm yếu',
  SPEAKING: 'Luyện nói', ASSIGNMENT: 'Bài tập', SKILL_EXERCISE: 'Bài luyện kỹ năng',
}
const CEFR = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']
/** What each group of FSRS-5 weights controls, by index range. */
const FSRS_WEIGHT_GROUPS: Array<[number, number, string]> = [
  [0, 3, 'Độ bền ban đầu sau lần ôn đầu (Again / Hard / Good / Easy), ngày'],
  [4, 5, 'Độ khó ban đầu'],
  [6, 6, 'Độ khó thay đổi theo mức chấm'],
  [7, 7, 'Kéo độ khó dần về mức "Easy"'],
  [8, 10, 'Độ bền tăng khi nhớ đúng'],
  [11, 14, 'Độ bền sau khi quên'],
  [15, 15, 'Hệ số phạt khi chấm Hard'],
  [16, 16, 'Hệ số thưởng khi chấm Easy'],
  [17, 18, 'Ôn lại trong cùng một ngày'],
]
/** Confidence of an Elo or FSRS estimate: n / (n + this), so it reaches 0.5 after this many answers. */
const CONFIDENCE_HALF_ANSWERS = 20

const number = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 3 })
const num = (value: number) => number.format(value)
const weightNumber = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 5 })
/** A number inside LaTeX: the Vietnamese decimal comma must be braced, or KaTeX spaces it like punctuation. */
const tex = (value: number) => num(value).replace(/,/g, '{,}').replace(/\./g, '')

type AlgorithmSection = 'fsrs' | 'review' | 'placement' | 'learner' | 'recommendation'

const SECTIONS: Array<{ key: AlgorithmSection; label: string }> = [
  { key: 'fsrs', label: 'Trí nhớ từ vựng (FSRS)' },
  { key: 'review', label: 'Ôn từ vựng có kiểm tra' },
  { key: 'placement', label: 'Bài kiểm tra thích ứng' },
  { key: 'learner', label: 'Mức thành thạo kỹ năng' },
  { key: 'recommendation', label: 'Gợi ý học mỗi ngày' },
]

/**
 * Whether the server sent each section in the shape this page reads. A server older than the page (deployed after it)
 * lacks the newer fields; that section then shows a notice instead of breaking.
 */
function availableSections(data: AlgorithmParameters): Record<AlgorithmSection, boolean> {
  return {
    fsrs: Array.isArray(data.fsrs?.weights) && data.fsrs.weights.length >= 19,
    review: data.vocabularyReview != null,
    placement: Array.isArray(data.placement?.skillOrder),
    learner: data.learner?.eloStudentAlpha != null && Array.isArray(data.learner?.eloCefrAnchors),
    recommendation: data.recommendation?.priorityWeights != null && data.recommendation?.effect != null,
  }
}

function OutdatedServer() {
  return (
    <section className="ss-card ss-card--readonly">
      <p className="ss-muted">
        Máy chủ đang chạy phiên bản cũ, chưa có tham số của mục này. Tải lại trang sau khi backend mới được triển khai.
      </p>
    </section>
  )
}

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
  const [section, setSection] = useState<AlgorithmSection>('fsrs')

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

  const { fsrs, vocabularyReview: review, placement, learner, recommendation } = data
  const available = availableSections(data)
  const w = available.fsrs ? fsrs.weights : []
  // Interval at the configured retention, in multiples of the stability: exactly 1 at 90%.
  const intervalFactor = available.fsrs ? (Math.pow(fsrs.desiredRetention, -2) - 1) / (19 / 81) : 1
  return (
    <SectionLayout items={SECTIONS} active={section} onSelect={key => setSection(key as AlgorithmSection)}>
      <p className="ss-note">
        Các tham số này đã được hiệu chỉnh cho thuật toán học thích ứng nên cố ý không cho chỉnh trên giao diện; muốn đổi cần cập nhật cấu hình và triển khai lại.
        Giá trị hiển thị lấy trực tiếp từ hệ thống đang chạy.
      </p>

      <SectionErrorBoundary key={section}>
      {!available[section] && <OutdatedServer />}

      {section === 'fsrs' && available.fsrs && (<AlgorithmCard title="Trí nhớ từ vựng (FSRS-5)"
        formula={{
          lines: [
            {
              label: 'Xác suất còn nhớ sau t ngày',
              tex: String.raw`R(t) = \left(1 + F\,\frac{t}{S}\right)^{D}`,
              substituted: String.raw`R(t) = \left(1 + \tfrac{19}{81}\,\frac{t}{S}\right)^{-0{,}5},\quad R(S) = 0{,}9`,
            },
            {
              label: 'Khoảng cách đến lần ôn kế tiếp',
              tex: String.raw`I = \frac{S}{F}\left(r^{1/D} - 1\right)`,
              substituted: String.raw`I = \frac{S}{F}\left(${tex(fsrs.desiredRetention)}^{-2} - 1\right) \approx ${tex(intervalFactor)}\,S`,
            },
            {
              label: 'Độ bền mới khi nhớ đúng',
              tex: String.raw`S' = S\left(1 + e^{w_8}\,(11 - D)\,S^{-w_9}\left(e^{w_{10}(1 - R)} - 1\right) h\,b\right)`,
              substituted: String.raw`S' = S\left(1 + e^{${tex(w[8])}}\,(11 - D)\,S^{-${tex(w[9])}}\left(e^{${tex(w[10])}(1 - R)} - 1\right) h\,b\right)`,
            },
            {
              label: 'Độ bền mới khi quên',
              tex: String.raw`S' = \min\left(w_{11}\,D^{-w_{12}}\left((S + 1)^{w_{13}} - 1\right) e^{w_{14}(1 - R)},\ \frac{S}{e^{w_{17} w_{18}}}\right)`,
              substituted: String.raw`S' = \min\left(${tex(w[11])}\,D^{-${tex(w[12])}}\left((S + 1)^{${tex(w[13])}} - 1\right) e^{${tex(w[14])}(1 - R)},\ \frac{S}{e^{${tex(w[17])} \cdot ${tex(w[18])}}}\right)`,
            },
          ],
          legend: [
            { tex: 'S', text: 'độ bền trí nhớ: số ngày đến khi khả năng nhớ còn 90%' },
            { tex: 'D', text: 'độ khó của từ với học viên, từ 1 đến 10 (trong công thức R thì D = −0,5)' },
            { tex: 'R', text: 'xác suất còn nhớ lúc ôn' },
            { tex: 'r', text: 'mức nhớ mong muốn khi đến hạn ôn', value: tex(fsrs.desiredRetention) },
            { tex: 'h', text: 'hệ số phạt khi chấm Hard (1 nếu không)', value: String.raw`w_{15} = ${tex(w[15])}` },
            { tex: 'b', text: 'hệ số thưởng khi chấm Easy (1 nếu không)', value: String.raw`w_{16} = ${tex(w[16])}` },
          ],
          notes: [
            'Công thức và 19 trọng số mặc định lấy từ FSRS-5 (open-spaced-repetition), tối ưu trên dữ liệu ôn thật của người dùng Anki.',
            `Khoảng ôn tối thiểu 1 ngày, tối đa ${fsrs.maximumIntervalDays} ngày. Mỗi từ chỉ cập nhật một lần mỗi phiên ôn.`,
          ],
        }}>
        <Params rows={[
          ['Mức nhớ mong muốn', `${num(fsrs.desiredRetention * 100)}%`],
          ['Khoảng ôn tối đa', `${fsrs.maximumIntervalDays} ngày`],
          ['Điểm FSRS theo mức chấm', Object.entries(fsrs.gradeByRating).map(([rating, grade]) => `${rating} = ${grade}`).join(' · ')],
          ...FSRS_WEIGHT_GROUPS.map(([from, to, label]): [string, ReactNode] => [
            from === to ? `w${from} · ${label}` : `w${from}–w${to} · ${label}`,
            w.slice(from, to + 1).map(value => weightNumber.format(value)).join(' · '),
          ]),
        ]} />
      </AlgorithmCard>)}

      {section === 'review' && available.review && (<AlgorithmCard title="Ôn từ vựng có kiểm tra"
        formula={{
          lines: [
            {
              label: 'Số bài cho mỗi từ theo độ nhớ hiện tại',
              tex: String.raw`n = \begin{cases} 3 & R < R_{low} \\ 2 & R_{low} \le R < R_{high} \\ 1 & R \ge R_{high} \end{cases}`,
              substituted: String.raw`n = \begin{cases} 3 & R < ${tex(review.lowRecall)} \\ 2 & ${tex(review.lowRecall)} \le R < ${tex(review.highRecall)} \\ 1 & R \ge ${tex(review.highRecall)} \end{cases}`,
            },
            {
              label: 'Mức chấm của một bài đúng, không gợi ý',
              tex: String.raw`\text{rating} = \begin{cases} \text{Hard} & t > k_{slow}\,t_{med} \\ \text{Easy} & t < k_{fast}\,t_{med}\ \text{(typed)} \\ \text{Good} & \text{otherwise} \end{cases}`,
              substituted: String.raw`\text{rating} = \begin{cases} \text{Hard} & t > ${tex(review.slowFactor)}\,t_{med} \\ \text{Easy} & t < ${tex(review.fastFactor)}\,t_{med}\ \text{(typed)} \\ \text{Good} & \text{otherwise} \end{cases}`,
            },
            {
              label: 'Mức của từ',
              tex: String.raw`\text{level} = \begin{cases} \text{LEARNING} & S < S_1 \\ \text{REVIEWING} & S < S_2 \ \lor\ n_{typed} < N_t \\ \text{PROFICIENT} & S \ge S_3 \land n_{usage} \ge N_u \\ \text{MASTERED} & \text{otherwise} \end{cases}`,
              substituted: String.raw`\text{level} = \begin{cases} \text{LEARNING} & S < ${review.learningStabilityDays} \\ \text{REVIEWING} & S < ${review.masteredStabilityDays} \ \lor\ n_{typed} < ${review.requiredTypedCorrect} \\ \text{PROFICIENT} & S \ge ${review.proficientStabilityDays} \land n_{usage} \ge ${review.requiredUsageCorrect} \\ \text{MASTERED} & \text{otherwise} \end{cases}`,
            },
          ],
          legend: [
            { tex: 'R', text: 'xác suất còn nhớ của từ lúc tạo phiên (FSRS)' },
            { tex: 't', text: 'thời gian trả lời; bài gõ tính đến ký tự đầu tiên' },
            { tex: String.raw`t_{med}`, text: 'trung vị thời gian của chính học viên ở cùng dạng bài' },
            { tex: 'S', text: 'độ bền trí nhớ của từ, ngày' },
            { tex: String.raw`n_{typed}`, text: `số lần gõ đúng không gợi ý, cách nhau ít nhất ${review.masteredSpacingDays} ngày` },
            { tex: String.raw`n_{usage}`, text: 'số lần đúng bài cách dùng (cụm từ, hội thoại, chọn câu, gõ vào câu), mỗi ngày tối đa 1' },
          ],
          notes: [
            'Bài sai là Again; bài gõ sai đúng 1 chữ cái (với từ dài từ 4 chữ cái) là Hard; đúng nhờ gợi ý là Hard; bài chọn đúng tối đa là Good.',
            'Một từ gộp các bài trong phiên: có bài Again thì Again, có bài Hard thì Hard, còn lại lấy mức của bài có sở cứ mạnh nhất.',
            'Mức có thể giảm khi quên. Hệ số thời gian chỉ dùng khi học viên đã có đủ câu trả lời ở dạng bài đó.',
          ],
        }}>
        <Params rows={[
          ['Số từ mỗi phiên', review.sessionWords],
          ['Ngưỡng độ nhớ chọn số bài', `${num(review.lowRecall * 100)}% · ${num(review.highRecall * 100)}%`],
          ['Hệ số chậm / nhanh', `${num(review.slowFactor)} / ${num(review.fastFactor)}`],
          ['Độ bền: Đang học / Đã thuộc / Thành thạo', `${review.learningStabilityDays} / ${review.masteredStabilityDays} / ${review.proficientStabilityDays} ngày`],
          ['Đã thuộc cần', `${review.requiredTypedCorrect} lần gõ đúng không gợi ý, cách nhau ≥ ${review.masteredSpacingDays} ngày`],
          ['Thành thạo cần', `${review.requiredUsageCorrect} lần đúng bài cách dùng`],
        ]} />
      </AlgorithmCard>)}

      {section === 'placement' && available.placement && placement.model === 'BAYES_1PL_V1' && (<AlgorithmCard title="Bài kiểm tra đầu vào và cuối khóa (Bayesian CAT)"
        formula={{
          lines: [
            {
              label: 'Xác suất trả lời đúng (IRT 1PL, thang Elo)',
              tex: String.raw`P(\theta, b) = \frac{1}{1 + 10^{(b - \theta)/400}}`,
            },
            {
              label: 'Cập nhật niềm tin sau mỗi câu',
              tex: String.raw`w'_j \propto w_j \, P_j^{\,y} (1 - P_j)^{1 - y}`,
            },
            {
              label: 'Ước lượng năng lực và độ bất định',
              tex: String.raw`\hat\theta = \sum_j w_j \theta_j, \quad SD = \sqrt{\sum_j w_j (\theta_j - \hat\theta)^2}`,
            },
            {
              label: 'Chọn câu tiếp theo (MEPV)',
              tex: String.raw`b^* = \arg\min_b \; q\,\mathrm{Var}(\theta \mid \text{right}) + (1 - q)\,\mathrm{Var}(\theta \mid \text{wrong})`,
            },
          ],
          legend: [
            { tex: String.raw`\theta_j`, text: `điểm năng lực trên lưới, ${placement.gridPoints ?? '—'} điểm từ ${num(placement.gridMin ?? 0)} đến ${num(placement.gridMax ?? 0)}, bước ${num(placement.gridStep ?? 0)}` },
            { tex: 'w_j', text: 'xác suất năng lực bằng θⱼ; khởi đầu là phân phối chuẩn', value: String.raw`N(${tex(placement.priorMean ?? 0)},\ ${tex(placement.priorSd ?? 0)}^2)` },
            { tex: 'b', text: 'độ khó câu hỏi: mốc CEFR của câu (A1 = 800 … C2 = 1550) cho đến khi hiệu chỉnh từ dữ liệu' },
            { tex: 'y', text: '1 nếu đúng, 0 nếu sai' },
            { tex: 'q', text: 'xác suất dự đoán trả lời đúng câu đang xét' },
          ],
          notes: [
            'Mỗi kỹ năng có ước lượng riêng; câu hỏi vẫn luân phiên theo thứ tự kỹ năng. Bậc CEFR của kỹ năng là bậc có xác suất lớn nhất, không quá một bậc trên câu khó nhất đã làm.',
            'Phát âm không đưa vào IRT (điểm liên tục của Azure): giữ cách tăng/giảm một bậc và điểm trung bình. Bài đầu vào và cuối khóa dùng cùng phân phối khởi đầu để so tiến bộ độc lập.',
            'Đây là ước lượng để cá nhân hóa, không phải chứng nhận CEFR; độ khó câu hỏi cần hiệu chỉnh trên dữ liệu thật.',
          ],
        }}>
        <Params rows={[
          ['Mô hình', placement.model ?? '—'],
          ['Kỹ năng ước lượng bằng IRT', (placement.irtSkills ?? []).map(skill => SKILL_LABELS[skill] ?? skill).join(', ')],
          ['Thứ tự kỹ năng', placement.skillOrder.map(skill => SKILL_LABELS[skill] ?? skill).join(' → ')],
          ['Số câu bài đầu vào / cuối khóa', `${placement.placementQuestions} / ${placement.finalTestQuestions}`],
          ['Phân phối khởi đầu', `trung bình ${num(placement.priorMean ?? 0)}, độ lệch ${num(placement.priorSd ?? 0)}`],
          ['Lưới năng lực', `${placement.gridPoints ?? '—'} điểm, ${num(placement.gridMin ?? 0)}–${num(placement.gridMax ?? 0)}, bước ${num(placement.gridStep ?? 0)}`],
        ]} />
      </AlgorithmCard>)}

      {section === 'placement' && available.placement && placement.model !== 'BAYES_1PL_V1' && (<AlgorithmCard title="Bài kiểm tra đầu vào và cuối khóa (thích ứng)"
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

      {section === 'learner' && available.learner && (<>
        <AlgorithmCard title="Ngữ pháp, Đọc, Nghe (Elo)"
          formula={{
            lines: [
              {
                label: 'Xác suất trả lời đúng',
                tex: String.raw`P = \frac{1}{1 + 10^{(d - \theta)/400}}`,
              },
              {
                label: 'Cập nhật năng lực học viên sau mỗi câu',
                tex: String.raw`\theta' = \theta + \frac{\alpha}{1 + \beta n}\,(y - P)`,
                substituted: String.raw`\theta' = \theta + \frac{${tex(learner.eloStudentAlpha)}}{1 + ${tex(learner.eloStudentBeta)}\,n}\,(y - P)`,
              },
              {
                label: 'Cập nhật độ khó câu hỏi',
                tex: String.raw`d' = d - \frac{\alpha_q}{1 + \beta_q m}\,(y - P)`,
                substituted: String.raw`d' = d - \frac{${tex(learner.eloItemAlpha)}}{1 + ${tex(learner.eloItemBeta)}\,m}\,(y - P)`,
              },
              {
                label: 'Mức thành thạo hiển thị',
                tex: String.raw`M = 100 \cdot P(\theta,\ d_{\text{CEFR}})`,
              },
            ],
            legend: [
              { tex: String.raw`\theta`, text: 'năng lực của học viên theo từng điểm ngữ pháp hoặc kỹ năng, điểm Elo' },
              { tex: 'd', text: 'độ khó của câu hỏi, khởi tạo theo bậc CEFR của bài' },
              { tex: 'y', text: '1 nếu trả lời đúng, 0 nếu sai' },
              { tex: 'n, m', text: 'số câu học viên đã làm, số lần câu hỏi đã được làm: càng nhiều, cập nhật càng nhỏ' },
              { tex: String.raw`d_{\text{CEFR}}`, text: 'độ khó chuẩn của bậc CEFR (của điểm ngữ pháp hoặc của học viên)' },
            ],
            notes: [
              `α = ${num(learner.eloStudentAlpha)} ứng với 1 logit của mô hình Rasch (400 / ln 10 ≈ 174 điểm). Các bậc CEFR cách nhau 150 điểm: học viên B1 làm câu B2 đúng khoảng 30%, câu A2 đúng khoảng 70%.`,
              `Độ tin cậy = n / (n + ${CONFIDENCE_HALF_ANSWERS}), đạt 0,5 sau ${CONFIDENCE_HALF_ANSWERS} câu.`,
            ],
          }}>
          <Params rows={[
            ['α, β của học viên', `${num(learner.eloStudentAlpha)} · ${num(learner.eloStudentBeta)}`],
            ['α, β của câu hỏi', `${num(learner.eloItemAlpha)} · ${num(learner.eloItemBeta)}`],
            ['Độ khó chuẩn theo bậc CEFR', learner.eloCefrAnchors.map((anchor, index) => `${CEFR[index] ?? index} ${num(anchor)}`).join(' · ')],
          ]} />
        </AlgorithmCard>

        <AlgorithmCard title="Phát âm, Luyện nói (lọc Kalman)"
          formula={{
            lines: [
              {
                label: 'Độ bất định tăng theo số ngày không luyện',
                tex: String.raw`v^- = v + q\,\Delta t`,
                substituted: String.raw`v^- = v + ${tex(learner.kalmanProcessNoisePerDay)}\,\Delta t`,
              },
              {
                label: 'Cập nhật bằng điểm mới',
                tex: String.raw`G = \frac{v^-}{v^- + r},\quad M' = M + G\,(x - M),\quad v' = (1 - G)\,v^-`,
              },
              {
                label: 'Độ tin cậy',
                tex: String.raw`c = 1 - \frac{v'}{v_0}`,
                substituted: String.raw`c = 1 - \frac{v'}{${tex(learner.kalmanInitialVariance)}}`,
              },
            ],
            legend: [
              { tex: 'M', text: 'mức thành thạo hiện tại, thang 0–100' },
              { tex: 'v', text: 'phương sai của ước lượng (độ bất định)', value: String.raw`v_0 = ${tex(learner.kalmanInitialVariance)}` },
              { tex: 'x', text: 'điểm của lần luyện mới' },
              { tex: 'r', text: 'phương sai sai số của một lần chấm', value: String.raw`r_{pron} = ${tex(learner.kalmanPronunciationNoise)},\ r_{speak} = ${tex(learner.kalmanSpeakingNoise)}` },
              { tex: 'G', text: 'mức tin vào điểm mới: lớn khi còn ít dữ liệu, nhỏ dần khi đã chắc' },
            ],
            notes: ['Điểm đầu tiên của một kỹ năng đặt M bằng đúng điểm đó với phương sai v₀.'],
          }}>
          <Params rows={[
            ['Phương sai ban đầu', `${num(learner.kalmanInitialVariance)} (độ lệch ±${num(Math.sqrt(learner.kalmanInitialVariance))} điểm)`],
            ['Tăng độ bất định mỗi ngày', num(learner.kalmanProcessNoisePerDay)],
            ['Sai số chấm phát âm', `${num(learner.kalmanPronunciationNoise)} (±${num(Math.sqrt(learner.kalmanPronunciationNoise))} điểm)`],
            ['Sai số chấm luyện nói', `${num(learner.kalmanSpeakingNoise)} (±${num(Math.sqrt(learner.kalmanSpeakingNoise))} điểm)`],
            ['Từ vựng', 'Trung bình xác suất còn nhớ R (FSRS) của các từ đã học'],
            ['Độ tin cậy bài đầu vào / cuối khóa', `${num(learner.placementConfidence)} / ${num(learner.finalTestConfidence)}`],
          ]} />
        </AlgorithmCard>
      </>)}

      {section === 'recommendation' && available.recommendation && (<AlgorithmCard title="Gợi ý học mỗi ngày"
        formula={{
          lines: [
            {
              label: 'Giá trị của một gợi ý trên mỗi phút',
              tex: String.raw`\rho = \frac{\text{need} \cdot \text{fit}(P) \cdot \text{effect} \cdot \text{spacing} \cdot \text{priority}}{\text{minutes}}`,
            },
            {
              label: 'Độ vừa sức',
              tex: String.raw`\text{fit}(P) = e^{-\frac{(P - P^*)^2}{2\sigma^2}}`,
              substituted: String.raw`\text{fit}(P) = e^{-\frac{(P - ${tex(recommendation.targetCorrect)})^2}{2 \cdot ${tex(recommendation.fitWidth)}^2}}`,
            },
            {
              label: 'Mức ưu tiên',
              tex: String.raw`\text{priority} = 1 + w_g\,g + w_r\,r + w_d\,\max\left(0,\ 1 - \frac{h}{H}\right)`,
              substituted: String.raw`\text{priority} = 1 + ${tex(recommendation.priorityWeights.goal)}\,g + ${tex(recommendation.priorityWeights.roadmap)}\,r + ${tex(recommendation.priorityWeights.deadline)}\,\max\left(0,\ 1 - \frac{h}{${tex(recommendation.deadlineHours)}}\right)`,
            },
            {
              label: 'Khoảng trống kiến thức, co về trung bình khi ít dữ liệu',
              tex: String.raw`\text{need} = c \cdot (1 - M) + (1 - c) \cdot (1 - \bar{M})`,
            },
          ],
          legend: [
            { tex: 'M', text: 'mức nắm vững của chính nội dung: độ nhớ FSRS của từ, Elo của điểm ngữ pháp hoặc kỹ năng, điểm của âm' },
            { tex: String.raw`\bar{M}`, text: 'mức nắm vững trung bình của mọi học viên ở kỹ năng đó' },
            { tex: 'c', text: 'độ tin cậy: tăng theo số câu học viên đã làm' },
            { tex: 'P', text: 'xác suất làm đúng dự đoán (Elo; từ vựng dùng độ nhớ R)' },
            { tex: String.raw`\text{spacing}`, text: `min(1, số giờ kể từ lần luyện cùng nội dung / ${num(recommendation.spacingHours)})` },
            { tex: 'g, r', text: 'đúng mục tiêu / thuộc lộ trình tuần này: 1 hoặc 0' },
            { tex: 'h', text: 'số giờ còn lại trước hạn nộp bài tập' },
            { tex: String.raw`\text{effect}`, text: 'mức tiến bộ trung bình của loại hoạt động, đo từ nhật ký gợi ý; bằng 1 khi chưa đủ dữ liệu' },
          ],
          notes: [
            `Bài tập quá hạn hoặc hạn trong 24 giờ luôn được xếp trước. Phần còn lại chọn lần lượt theo giá trị trên mỗi phút trong ngân sách thời gian (cách giải tham lam của bài toán cái túi), giữ ít nhất 2 kỹ năng; mỗi mục cùng kỹ năng đã có trong kế hoạch làm giá trị của mục tiếp theo nhân ${num(recommendation.diversityFactor)}.`,
            'Mọi kỹ năng đều có ứng viên; kỹ năng đã vững có need nhỏ nên chỉ vào kế hoạch khi còn thời gian.',
            'P* = 0,85 theo quy tắc 85% (Wilson et al., 2019). Trọng số ưu tiên bằng 1 khi chưa có kết quả AHP của giáo viên; tính bằng POST /admin/adaptive/ahp.',
          ],
        }}>
        <div className="ss-weights">
          {PRIORITY_LABELS.map(([key, label]) => (
            <div key={key} className="ss-weight">
              <span>{label}</span>
              <div className="ss-weight-bar" aria-hidden="true"><i style={{ width: `${Math.min(1, recommendation.priorityWeights[key] / 2) * 100}%` }} /></div>
              <strong>{num(recommendation.priorityWeights[key])}</strong>
            </div>
          ))}
        </div>
        <Params rows={[
          ['Phiên bản bộ luật', `${recommendation.rulesVersion} (thuật toán ${recommendation.algorithmVersion})`],
          ['Mức đúng mục tiêu / độ rộng', `${num(recommendation.targetCorrect * 100)}% / ${num(recommendation.fitWidth)}`],
          ['Hệ số đa dạng kỹ năng', `× ${num(recommendation.diversityFactor)} cho mỗi mục cùng kỹ năng đã có trong kế hoạch`],
          ['Hiệu quả theo loại hoạt động', Object.entries(recommendation.effect).map(([type, value]) => `${ITEM_TYPE_LABELS[type] ?? type} ${num(value)}`).join(' · ')],
          ['Ngân sách mặc định', `${recommendation.defaultBudgetMinutes} phút`],
          ['Ngưỡng âm yếu', `< ${recommendation.weakPhonemeThreshold} điểm`],
          ['Số âm yếu gợi ý mỗi ngày', recommendation.maxWeakPhonemes],
          ['Không gợi ý lại âm vừa luyện trong', `${recommendation.recentPracticeMinutes} phút`],
          ['Bài tập sắp đến hạn trong', `${recommendation.assignmentHorizonDays} ngày`],
          ['Bài tập quá hạn gợi ý mỗi ngày', recommendation.maxOverdueAssignments],
          ['Từ mới theo giáo trình mỗi khóa học mỗi ngày', recommendation.courseSyllabusWords],
          ['Làm mới kế hoạch sau', `${recommendation.refreshAfterMinutes} phút`],
        ]} />
      </AlgorithmCard>)}
      </SectionErrorBoundary>
    </SectionLayout>
  )
}
