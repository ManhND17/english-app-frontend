import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BookOpenCheck, GraduationCap, Map as MapIcon, Mic, TrendingUp } from 'lucide-react'
import KpiCard from '../components/common/KpiCard'
import PeriodPicker, { usePeriod } from '../components/dashboard/PeriodPicker'
import { Breakdown } from '../components/dashboard/PeriodWidgets'
import ExerciseScoreList from '../components/learning/ExerciseScoreList'
import LevelShiftPanel from '../components/learning/LevelShiftPanel'
import SkillOutcomeTable from '../components/learning/SkillOutcomeTable'
import { ACTIVITY_LABEL } from '../components/learning/learningLabels'
import { adminDashboardService } from '../services/adminDashboardService'
import type { AdminLearning } from '../types'
import { formatRange } from '../utils/dateRange'
import { formatNumber } from '../utils/format'
import '../styles/admin-dashboard.css'

const percentOf = (part: number, total: number) => (total > 0 ? Math.round((part / total) * 100) : 0)

export default function LearningOutcomesPage() {
  const navigate = useNavigate()
  const period = usePeriod('30d')
  const from = period.selection.range?.from
  const to = period.selection.range?.to
  const [data, setData] = useState<AdminLearning | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!from || !to) return
    let cancelled = false
    setLoading(true)
    setError('')
    adminDashboardService.learning({ from, to })
      .then(result => { if (!cancelled) setData(result) })
      .catch(err => { if (!cancelled) setError(err instanceof Error ? err.message : 'Không tải được kết quả học tập.') })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [from, to])

  const openExercises = () => navigate('/skill-exercises')

  return (
    <div className="ov-page" aria-busy={loading}>
      <section className="ov-panel ps-panel">
        <div className="ps-head">
          <div>
            <h2><GraduationCap size={18} /> Kết quả học tập</h2>
            <p className="ps-range-text">
              {data
                ? <>Hoạt động, luyện nói và bài luyện: <b>{formatRange({ from: data.from, to: data.to })}</b> · mức thành thạo, trình độ và lộ trình là hiện tại{loading && ' · Đang cập nhật…'}</>
                : 'Điểm và mức thành thạo theo thang 0–100.'}
            </p>
          </div>
        </div>
        <PeriodPicker period={period} showGranularity={false} />
        {error && <p className="ps-error" role="alert">{error}</p>}
      </section>

      {!data && !error && <p className="cm-muted">Đang tải kết quả học tập…</p>}

      {data && (
        <>
          <div className="eg-kpis">
            <KpiCard label="Lên trình" value={`${percentOf(data.levels.movedUp, data.levels.compared)}%`}
              sub={`${formatNumber(data.levels.movedUp)}/${formatNumber(data.levels.compared)} học viên cao hơn trình độ đầu vào`}
              icon={<TrendingUp size={18} />} tone="emerald" progress={percentOf(data.levels.movedUp, data.levels.compared)} />
            <KpiCard label="Hoàn thành lộ trình" value={data.roadmap.averageCompletion === null ? '—' : `${data.roadmap.averageCompletion}%`}
              sub={`TB của ${formatNumber(data.roadmap.learners)} học viên có lộ trình · ${formatNumber(data.roadmap.finished)} đã xong`}
              icon={<MapIcon size={18} />} tone="brand" progress={data.roadmap.averageCompletion ?? undefined} />
            <KpiCard label="Module hoàn thành" value={formatNumber(data.roadmap.modulesCompleted)}
              sub={`${formatNumber(data.roadmap.learnersCompletingModules)} học viên · ${formatNumber(data.roadmap.roadmapsCompleted)} lộ trình xong trong khoảng`}
              icon={<MapIcon size={18} />} tone="violet" />
            <KpiCard label="Luyện nói AI" value={`${percentOf(data.speaking.completed, data.speaking.started)}%`}
              sub={`${formatNumber(data.speaking.completed)}/${formatNumber(data.speaking.started)} phiên hoàn tất`}
              icon={<Mic size={18} />} tone="blue" progress={percentOf(data.speaking.completed, data.speaking.started)} />
            <KpiCard label="Điểm bài luyện" value={data.exercises.averageScore === null ? '—' : String(data.exercises.averageScore)}
              sub={`${formatNumber(data.exercises.attempts)} lượt làm của ${formatNumber(data.exercises.learners)} học viên`}
              icon={<BookOpenCheck size={18} />} tone="amber" />
            <KpiCard label="Bài chưa ai làm" value={formatNumber(data.exercises.neverAttempted)}
              sub={`Trên ${formatNumber(data.exercises.published)} bài đã xuất bản`}
              icon={<BookOpenCheck size={18} />} tone="rose" onClick={openExercises} />
          </div>

          <div className="ov-grid">
            <section className="ov-panel ov-span-12">
              <div className="ov-panel-head">
                <h2>Theo kỹ năng</h2>
                <span className="ov-note">Lượt học và điểm trong khoảng · thành thạo và xu hướng hiện tại</span>
              </div>
              <SkillOutcomeTable skills={data.skills} />
            </section>

            <section className="ov-panel ov-span-6">
              <div className="ov-panel-head">
                <h2>Trình độ CEFR: đầu vào và hiện tại</h2>
              </div>
              <LevelShiftPanel levels={data.levels} />
            </section>

            <section className="ov-panel ov-span-6">
              <div className="ov-panel-head">
                <h2>Học viên học gì</h2>
                <span className="ov-note">Số lượt trong khoảng</span>
              </div>
              {data.activities.length === 0
                ? <p className="cm-muted">Chưa có hoạt động học trong khoảng này.</p>
                : <Breakdown title="Theo loại hoạt động" total={data.activities.reduce((sum, row) => sum + row.events, 0)} format={formatNumber}
                    rows={data.activities.map(row => ({ key: row.type, label: ACTIVITY_LABEL[row.type], value: row.events, sub: `${formatNumber(row.learners)} học viên` }))} />}
            </section>

            <section className="ov-panel ov-span-6">
              <div className="ov-panel-head">
                <h2>Bài luyện điểm thấp bất thường</h2>
                <span className="ov-note">TB dưới {data.exercises.lowScoreThreshold} điểm, từ {data.exercises.minAttempts} lượt làm</span>
              </div>
              <ExerciseScoreList items={data.exercises.lowScoring} onOpen={openExercises}
                emptyText="Không có bài nào điểm thấp bất thường trong khoảng này." />
              <p className="ov-footnote">Có thể đề quá khó, sai đáp án hoặc gắn sai trình độ: nên rà soát lại nội dung.</p>
            </section>

            <section className="ov-panel ov-span-6">
              <div className="ov-panel-head">
                <h2>Bài luyện được làm nhiều nhất</h2>
              </div>
              <ExerciseScoreList items={data.exercises.mostAttempted} onOpen={openExercises}
                emptyText="Chưa có lượt làm bài nào trong khoảng này." />
            </section>

            <section className="ov-panel ov-span-12">
              <div className="ov-panel-head">
                <h2>Phiên luyện nói AI</h2>
                <span className="ov-note">Phiên bắt đầu trong khoảng</span>
              </div>
              {data.speaking.started === 0 ? <p className="cm-muted">Chưa có phiên luyện nói nào trong khoảng này.</p> : (
                <>
                  <Breakdown title="Theo trạng thái" total={data.speaking.started} format={formatNumber} rows={[
                    { key: 'completed', label: 'Hoàn tất, đã chấm', value: data.speaking.completed, sub: 'Có điểm' },
                    { key: 'failed', label: 'Chấm điểm lỗi', value: data.speaking.evaluationFailed, sub: 'AI chưa chấm được' },
                    { key: 'cancelled', label: 'Đã hủy', value: data.speaking.cancelled, sub: 'Học viên dừng giữa chừng' },
                    { key: 'progress', label: 'Đang diễn ra hoặc đang chấm', value: data.speaking.inProgress, sub: 'Chưa kết thúc' },
                  ]} />
                  <p className="ov-footnote">
                    Điểm TB phiên hoàn tất: lưu loát {data.speaking.averageFluency ?? '—'} · ngữ điệu {data.speaking.averageIntonation ?? '—'} · hoàn thành nhiệm vụ {data.speaking.averageTaskCompletion ?? '—'}
                  </p>
                </>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  )
}
