import { ReactNode, useEffect, useState } from 'react'
import { Info, RefreshCw } from 'lucide-react'
import Button from '../common/Button'
import SectionErrorBoundary from './SectionErrorBoundary'
import SectionLayout from './SectionLayout'
import AhpSection from './evaluation/AhpSection'
import CatSimulationSection from './evaluation/CatSimulationSection'
import EloSection from './evaluation/EloSection'
import KalmanSection from './evaluation/KalmanSection'
import RecommendationSection from './evaluation/RecommendationSection'
import ReviewSection from './evaluation/ReviewSection'
import RoadmapSection from './evaluation/RoadmapSection'
import PeriodFilter, { usePeriodFilter } from './evaluation/PeriodFilter'
import { toast } from '../../lib/toast'
import { adaptiveEvaluationService, DateRange } from '../../services/adaptiveEvaluationService'

type Section = 'elo' | 'kalman' | 'review' | 'recommendation' | 'roadmap' | 'cat' | 'ahp'

const SECTIONS: Array<{ key: Section; label: string }> = [
  { key: 'elo', label: 'Năng lực kỹ năng (Elo)' },
  { key: 'kalman', label: 'Phát âm, nói (Kalman)' },
  { key: 'review', label: 'Ôn từ vựng (FSRS)' },
  { key: 'recommendation', label: 'Gợi ý học hôm nay' },
  { key: 'roadmap', label: 'Lộ trình theo ngày' },
  { key: 'cat', label: 'Bài kiểm tra thích ứng' },
  { key: 'ahp', label: 'Trọng số ưu tiên (AHP)' },
]

/** Loads one admin check for the date range; reloads when the range or the reload counter changes. */
function useCheck<T>(load: (range: DateRange) => Promise<T>, range: DateRange, enabled: boolean, reloads: number) {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (!enabled) return
    let cancelled = false
    setLoading(true)
    setFailed(false)
    load(range)
      .then(result => { if (!cancelled) setData(result) })
      .catch(err => {
        if (cancelled) return
        setFailed(true)
        toast.error(err instanceof Error ? err.message : 'Không tải được kết quả kiểm chứng.')
      })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
    // load is a stable service function; the range fields and reloads drive the refetch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, range.from, range.to, reloads])
  return { data, loading, failed }
}

function State({ loading, failed, onRetry, children }: { loading: boolean; failed: boolean; onRetry: () => void; children: ReactNode }) {
  if (loading) return <p className="ss-muted ss-state">Đang tính… (chạy lại toàn bộ lịch sử có thể mất vài giây)</p>
  if (failed) {
    return (
      <div className="ss-state">
        <p className="ss-muted">Không tải được kết quả kiểm chứng.</p>
        <Button variant="outline" icon={<RefreshCw size={15} />} onClick={onRetry}>Thử lại</Button>
      </div>
    )
  }
  return <>{children}</>
}

/** Admin only: how well the adaptive v2 models predict real learners, and the parameters that would predict better. */
export default function ModelEvaluationPanel() {
  const [section, setSection] = useState<Section>('elo')
  const periodState = usePeriodFilter()
  const { period } = periodState
  const [reloads, setReloads] = useState(0)
  const range: DateRange = { from: period.from, to: period.to }
  const ready = period.error == null
  const retry = () => setReloads(value => value + 1)

  const models = useCheck(adaptiveEvaluationService.modelEvaluation, range, ready && (section === 'elo' || section === 'kalman'), reloads)
  const review = useCheck(adaptiveEvaluationService.reviewCalibration, range, ready && section === 'review', reloads)
  const recommendation = useCheck(adaptiveEvaluationService.recommendationMetrics, range, ready && section === 'recommendation', reloads)
  const roadmap = useCheck(adaptiveEvaluationService.roadmapMetrics, range, ready && section === 'roadmap', reloads)

  return (
    <SectionLayout items={SECTIONS} active={section} onSelect={key => setSection(key as Section)}>
      <div className="ss-callout ss-callout--info">
        <Info size={16} aria-hidden="true" />
        <p>
          So sánh tham số đang dùng với tham số cho dự đoán tốt nhất trên dữ liệu học thật. Kết quả chỉ để tham khảo: muốn đổi tham số cần
          đặt biến môi trường cho backend và triển khai lại. Khi dữ liệu còn ít, kết quả được đánh dấu &ldquo;Chưa đủ dữ liệu&rdquo;.
        </p>
      </div>
      {section !== 'ahp' && section !== 'cat' && (
        <div className="me-toolbar">
          <PeriodFilter state={periodState} />
          <Button variant="outline" size="sm" icon={<RefreshCw size={14} />} onClick={retry} disabled={!ready}>Tính lại</Button>
        </div>
      )}
      <SectionErrorBoundary key={section}>
        {(section === 'elo' || section === 'kalman') && (
          <State loading={models.loading && !models.data} failed={models.failed && !models.data} onRetry={retry}>
            {models.data && (section === 'elo'
              ? <EloSection elo={models.data.elo} />
              : <KalmanSection kalman={models.data.kalman} />)}
          </State>
        )}
        {section === 'review' && (
          <State loading={review.loading && !review.data} failed={review.failed && !review.data} onRetry={retry}>
            {review.data && <ReviewSection data={review.data} />}
          </State>
        )}
        {section === 'recommendation' && (
          <State loading={recommendation.loading && !recommendation.data} failed={recommendation.failed && !recommendation.data} onRetry={retry}>
            {recommendation.data && <RecommendationSection data={recommendation.data} />}
          </State>
        )}
        {section === 'roadmap' && (
          <State loading={roadmap.loading && !roadmap.data} failed={roadmap.failed && !roadmap.data} onRetry={retry}>
            {roadmap.data && <RoadmapSection data={roadmap.data} />}
          </State>
        )}
        {section === 'cat' && <CatSimulationSection />}
        {section === 'ahp' && <AhpSection />}
      </SectionErrorBoundary>
    </SectionLayout>
  )
}

