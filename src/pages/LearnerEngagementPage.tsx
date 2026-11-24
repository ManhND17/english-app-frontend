import { useEffect, useState } from 'react'
import { Activity, CalendarCheck, Clock, Flame, UserMinus, Users } from 'lucide-react'
import KpiCard from '../components/common/KpiCard'
import EmptyIllustration from '../components/common/EmptyIllustration'
import PeriodPicker, { usePeriod } from '../components/dashboard/PeriodPicker'
import { Breakdown } from '../components/dashboard/PeriodWidgets'
import ActivationFunnel from '../components/engagement/ActivationFunnel'
import CohortTable from '../components/engagement/CohortTable'
import { adminDashboardService } from '../services/adminDashboardService'
import type { AdminEngagement } from '../types'
import { formatDay, formatRange } from '../utils/dateRange'
import { formatNumber } from '../utils/format'
import '../styles/admin-dashboard.css'

export default function LearnerEngagementPage() {
  const period = usePeriod('30d')
  const from = period.selection.range?.from
  const to = period.selection.range?.to
  const [data, setData] = useState<AdminEngagement | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!from || !to) return
    let cancelled = false
    setLoading(true)
    setError('')
    adminDashboardService.engagement({ from, to })
      .then(result => { if (!cancelled) setData(result) })
      .catch(err => { if (!cancelled) setError(err instanceof Error ? err.message : 'Không tải được số liệu người học.') })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [from, to])

  const streakRows = data ? [
    { key: 'none', label: 'Chưa có chuỗi', value: data.streaks.none, sub: 'Không học hôm qua và hôm nay' },
    { key: '1-2', label: '1–2 ngày', value: data.streaks.oneToTwoDays, sub: 'Mới bắt đầu' },
    { key: '3-6', label: '3–6 ngày', value: data.streaks.threeToSixDays, sub: 'Đang hình thành thói quen' },
    { key: '7-29', label: '1–4 tuần', value: data.streaks.oneToFourWeeks, sub: 'Học đều' },
    { key: '30+', label: 'Từ 30 ngày', value: data.streaks.monthOrMore, sub: 'Học viên trung thành' },
  ] : []
  const streakTotal = streakRows.reduce((sum, row) => sum + row.value, 0)

  return (
    <div className="ov-page eg-page" aria-busy={loading}>
      <section className="ov-panel ps-panel">
        <div className="ps-head">
          <div>
            <h2><Activity size={18} /> Người học & giữ chân</h2>
            <p className="ps-range-text">
              {data
                ? <>Phễu và thời gian học: <b>{formatRange({ from: data.from, to: data.to })}</b> · DAU/WAU/MAU tính đến {formatDay(data.activity.day)}{loading && ' · Đang cập nhật…'}</>
                : 'Học viên "có học" là có ít nhất một buổi học trong ngày; chỉ được cộng XP thì không tính.'}
            </p>
          </div>
        </div>
        <PeriodPicker period={period} showGranularity={false} />
        {error && <p className="ps-error" role="alert">{error}</p>}
      </section>

      {!data && !error && <p className="cm-muted">Đang tải số liệu người học…</p>}

      {data && (
        <>
          <div className="eg-kpis">
            <KpiCard label="DAU" value={formatNumber(data.activity.dau)} sub={`Học viên có học ngày ${formatDay(data.activity.day)}`} icon={<CalendarCheck size={18} />} tone="brand" />
            <KpiCard label="WAU" value={formatNumber(data.activity.wau)} sub="Có học trong 7 ngày" icon={<Users size={18} />} tone="blue" />
            <KpiCard label="MAU" value={formatNumber(data.activity.mau)} sub="Có học trong 30 ngày" icon={<Users size={18} />} tone="violet" />
            <KpiCard label="Độ gắn bó" value={data.activity.stickiness === null ? '—' : `${data.activity.stickiness}%`}
              sub={`DAU trung bình ${formatNumber(data.activity.averageDau)} / MAU`} icon={<Flame size={18} />} tone="amber"
              progress={data.activity.stickiness ?? undefined} />
            <KpiCard label="Phút học / ngày" value={data.studyTime.averageMinutesPerDay === null ? '—' : formatNumber(data.studyTime.averageMinutesPerDay)}
              sub={data.studyTime.averageDaysPerLearner === null ? 'Chưa ai học trong khoảng' : `Mỗi học viên học ${data.studyTime.averageDaysPerLearner} ngày trong khoảng`}
              icon={<Clock size={18} />} tone="emerald" />
            <KpiCard label="Ngừng học" value={formatNumber(data.churn.lapsedLearners)}
              sub={`Có học 30 ngày trước đó, 30 ngày gần nhất thì không · ${formatNumber(data.churn.deletionRequests)} yêu cầu xóa tài khoản`}
              icon={<UserMinus size={18} />} tone="rose" />
          </div>

          <div className="ov-grid">
            <section className="ov-panel ov-span-7">
              <div className="ov-panel-head">
                <h2>Phễu kích hoạt</h2>
                <span className="ov-note">{formatNumber(data.funnel.signups)} học viên đăng ký trong khoảng</span>
              </div>
              <ActivationFunnel funnel={data.funnel} />
            </section>

            <section className="ov-panel ov-span-5">
              <div className="ov-panel-head">
                <h2>Chuỗi ngày học hiện tại</h2>
                <span className="ov-note">Tính đến hôm nay</span>
              </div>
              {streakTotal === 0
                ? <div className="ov-empty"><EmptyIllustration /><p>Chưa có học viên nào.</p></div>
                : <Breakdown title="Học viên theo độ dài chuỗi" total={streakTotal} rows={streakRows} format={formatNumber} />}
            </section>

            <section className="ov-panel ov-span-12">
              <div className="ov-panel-head">
                <h2>Giữ chân theo tuần đăng ký</h2>
                <span className="ov-note">% học viên của nhóm có học trong tuần đó · ô trống là tuần chưa tới</span>
              </div>
              {data.cohorts.every(cohort => cohort.size === 0)
                ? <div className="ov-empty"><EmptyIllustration /><p>Chưa có học viên đăng ký trong các tuần này.</p></div>
                : <CohortTable cohorts={data.cohorts} />}
              <p className="ov-footnote">
                Tổng {formatNumber(data.studyTime.totalMinutes)} phút học của {formatNumber(data.studyTime.activeLearners)} học viên trong khoảng đã chọn.
              </p>
            </section>
          </div>
        </>
      )}
    </div>
  )
}
