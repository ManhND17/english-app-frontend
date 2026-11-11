import { ReactNode, useEffect, useState } from 'react'
import { Lock, RefreshCw } from 'lucide-react'
import Button from '../common/Button'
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

function AlgorithmCard({ title, formula, children }: { title: string; formula: string; children: ReactNode }) {
  return (
    <section className="ss-card ss-card--readonly">
      <header className="ss-card-header">
        <h3>{title}</h3>
        <span className="ss-badge"><Lock size={12} aria-hidden="true" /> Chỉ xem</span>
      </header>
      <div className="ss-formula"><p>{formula}</p></div>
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
        formula={`Nhớ lần đầu: ôn lại sau ${sm2.firstIntervalDays} ngày; lần hai: ${sm2.secondIntervalDays} ngày; sau đó: khoảng cách trước × hệ số dễ. Quên: quay về ${sm2.firstIntervalDays} ngày. Hệ số dễ mỗi lần điều chỉnh theo chất lượng nhớ, không thấp hơn ${num(sm2.minEasiness)}.`}>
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
        formula={`Câu hỏi luân phiên theo thứ tự kỹ năng. Mỗi kỹ năng bắt đầu ở ${placement.startLevel}; trả lời đúng thì ước lượng tăng một bậc CEFR, sai thì giảm một bậc. Mức mỗi kỹ năng không vượt quá bậc khó nhất học viên thực sự gặp; trình độ chung là trung vị các kỹ năng.`}>
        <Params rows={[
          ['Thứ tự kỹ năng', placement.skillOrder.map(skill => SKILL_LABELS[skill] ?? skill).join(' → ')],
          ['Các bậc CEFR', placement.levels.join(' < ')],
          ['Bậc khởi đầu', placement.startLevel],
          ['Số câu bài đầu vào', placement.placementQuestions],
          ['Số câu bài cuối khóa', placement.finalTestQuestions],
        ]} />
      </AlgorithmCard>)}

      {section === 'learner' && (<AlgorithmCard title="Cập nhật mức thành thạo kỹ năng"
        formula={`Mức mới = mức cũ + alpha × độ tin cậy × (điểm − mức cũ). Điểm gần đây dịch chuyển theo hệ số ${num(learner.recentScoreWeight)}.`}>
        <Params rows={[
          ['Alpha (tốc độ học)', num(learner.alpha)],
          ['Hệ số điểm gần đây', num(learner.recentScoreWeight)],
          ['Độ tin cậy bài đầu vào', num(learner.placementConfidence)],
          ['Độ tin cậy bài cuối khóa', num(learner.finalTestConfidence)],
          ...Object.entries(learner.reliabilityBySource).map(([source, value]): [string, ReactNode] => [`Độ tin cậy: ${SOURCE_LABELS[source] ?? source}`, num(value)]),
        ]} />
      </AlgorithmCard>)}

      {section === 'recommendation' && (<AlgorithmCard title="Gợi ý học mỗi ngày"
        formula="Mỗi gợi ý được chấm bằng tổng có trọng số của năm yếu tố; các gợi ý điểm cao nhất được xếp vào kế hoạch trong ngân sách thời gian."
      >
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
          ['Từ mới của lớp mỗi khóa mỗi ngày', recommendation.classSyllabusWords],
          ['Làm mới kế hoạch sau', `${recommendation.refreshAfterMinutes} phút`],
        ]} />
      </AlgorithmCard>)}
    </SectionLayout>
  )
}
