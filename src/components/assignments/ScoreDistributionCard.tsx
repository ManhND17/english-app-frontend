import { useEffect, useState } from 'react'
import { BarChart3 } from 'lucide-react'
import ColumnChart, { type ChartTone, type ColumnDatum } from '../charts/ColumnChart'
import DatePicker from '../common/DatePicker'
import SelectMenu from '../common/SelectMenu'
import { teacherDashboardInsights, type ScoreDistribution } from '../../services/teacherDashboardInsightsService'
import type { Course } from '../../types'

const SCORE_BAND_TONES: ChartTone[] = ['rose', 'amber', 'slate', 'emerald', 'emerald']
const PRESETS = [7, 30, 90]

/** Local calendar date as yyyy-MM-dd (never toISOString, which shifts to UTC). */
const isoDate = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
const daysAgo = (days: number) => { const date = new Date(); date.setDate(date.getDate() - days); return isoDate(date) }

/**
 * How graded scores spread over five bands between two chosen days (default the last 30), for one course or all the
 * teacher's courses: an average of 70 can be a class of steady 70s or one split between strong and weak students.
 * Given `courses`, the card has its own class filter; otherwise it follows `courseId` from the page.
 */
export default function ScoreDistributionCard({ courses, courseId: pageCourseId = '', courseName: pageCourseName, refreshKey = 0, className = '' }: {
  courses?: Course[]
  courseId?: number | ''
  courseName?: string
  refreshKey?: number
  className?: string
}) {
  const [ownCourseId, setOwnCourseId] = useState<number | ''>('')
  const courseId = courses ? ownCourseId : pageCourseId
  const courseName = courses ? courses.find(course => course.id === ownCourseId)?.name : pageCourseName
  const today = isoDate(new Date())
  const [from, setFrom] = useState(() => daysAgo(29))
  const [to, setTo] = useState(today)
  const [distribution, setDistribution] = useState<ScoreDistribution | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    setFailed(false)
    setDistribution(null)
    teacherDashboardInsights.scoreDistribution({ courseId, from, to })
      .then(result => { if (!cancelled) setDistribution(result) })
      .catch(() => { if (!cancelled) setFailed(true) })
    return () => { cancelled = true }
  }, [courseId, from, to, refreshKey])

  const total = distribution?.submissions ?? 0
  const data: ColumnDatum[] = (distribution?.buckets ?? []).map((bucket, index) => ({
    key: `${bucket.from}`,
    label: `${bucket.from}–${bucket.to}`,
    value: bucket.count,
    tone: SCORE_BAND_TONES[index],
    details: [`${total > 0 ? Math.round(bucket.count / total * 100) : 0}% số bài đã chấm`],
  }))
  const weak = distribution?.buckets[0]?.count ?? 0
  const activePreset = to === today ? PRESETS.find(days => from === daysAgo(days - 1)) : undefined

  return (
    <section className={`sm-card td-dist-card ${className}`.trim()}>
      <div className="td-dist-head">
        <h2 className="cm-section-title"><BarChart3 size={17} /> Phân bố điểm
          <small className="td-dist-scope">Bài đã chấm · {courseId ? courseName ?? 'khóa học đang chọn' : 'tất cả khóa học'}</small></h2>
        <div className="td-dist-range" role="group" aria-label="Khoảng thời gian">
          {courses && (
            <div className="td-dist-course">
              <SelectMenu block label="Khóa học" emptyOption="Tất cả khóa học" options={courses.map(course => ({ value: course.id, label: course.name }))}
                value={ownCourseId} onChange={value => setOwnCourseId(value)} />
            </div>
          )}
          {PRESETS.map(days => (
            <button key={days} type="button" className={activePreset === days ? 'is-active' : undefined}
              onClick={() => { setFrom(daysAgo(days - 1)); setTo(today) }}>{days} ngày</button>
          ))}
          <DatePicker className="td-dist-date" value={from} max={to} clearable={false} aria-label="Từ ngày"
            onChange={value => { if (value) setFrom(value) }} />
          <span aria-hidden="true">→</span>
          <DatePicker className="td-dist-date" value={to} min={from} max={today} clearable={false} aria-label="Đến ngày"
            onChange={value => { if (value) setTo(value) }} />
        </div>
      </div>
      {failed ? <p className="cm-muted">Không tải được phân bố điểm.</p>
        : !distribution ? <p className="cm-muted">Đang tải…</p>
        : total === 0 ? <p className="cm-muted">Không có bài nào được chấm trong khoảng ngày này.</p>
        : (
          <div className="td-dist-body">
            <dl className="td-dist-stats">
              <div><dt>Điểm TB</dt><dd>{distribution.average}</dd></div>
              <div><dt>Trung vị</dt><dd>{distribution.median}</dd></div>
              <div><dt>Bài đã chấm</dt><dd>{total}</dd></div>
              <div><dt>Học viên</dt><dd>{distribution.students}</dd></div>
              <div className={weak > 0 ? 'td-dist-weak' : undefined}><dt>Dưới 50 điểm</dt><dd>{Math.round(weak / total * 100)}%</dd></div>
            </dl>
            <div className="td-dist-chart">
              <ColumnChart data={data} title="Số bài theo khoảng điểm" valueLabel="bài" height={200} />
            </div>
          </div>
        )}
    </section>
  )
}
