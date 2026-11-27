import type { CourseHealth } from '../../services/teacherDashboardInsightsService'
import { rateTone } from '../../utils/teacherOverview'
import PanelEmpty from './PanelEmpty'
import PanelSkeleton from './PanelSkeleton'

interface Props {
  rows: CourseHealth[]
  loading: boolean
  onSelect: (row: CourseHealth) => void
}

/** One row per course: the figures a teacher compares to see which course is slipping. */
export default function CourseHealthTable({ rows, loading, onSelect }: Props) {
  if (loading) return <PanelSkeleton rows={3} />
  if (rows.length === 0) return <PanelEmpty text="Bạn chưa được phân công phụ trách khóa học nào." />

  return (
    <div className="tov-health" role="table" aria-label="Tình hình từng khóa học">
      <div className="tov-health-row tov-health-head" role="row">
        <span role="columnheader">Khóa học</span>
        <span role="columnheader" title="Học viên có học trong 7 ngày / sĩ số">Học 7 ngày</span>
        <span role="columnheader" title="Bài nộp đúng hạn trên số bài phải nộp, 30 ngày">Nộp đúng hạn</span>
        <span role="columnheader" title="Hoạt động của tuần hiện tại đã tới ngày mà học viên đã nộp">Kế hoạch tuần</span>
        <span role="columnheader" title="Có mặt trên số lượt phải dự các buổi live, 30 ngày">Dự live</span>
        <span role="columnheader" title="Điểm TB 30 ngày, so với 30 ngày trước">Điểm TB</span>
        <span role="columnheader">Cần chú ý</span>
      </div>
      {rows.map(row => {
        const activeRate = row.students > 0 ? Math.round(row.activeLast7Days / row.students * 100) : null
        const delta = row.averageScore !== null && row.previousAverage !== null ? row.averageScore - row.previousAverage : null
        return (
          <button key={row.courseId} type="button" role="row" className="tov-health-row" onClick={() => onSelect(row)}>
            <span role="cell" className="tov-health-name" title={row.courseName}>{row.courseName}</span>
            <span role="cell" data-label="Học 7 ngày" className={`tov-rate tov-rate--${rateTone(activeRate)}`}>
              {row.activeLast7Days}/{row.students}
            </span>
            <Rate label="Nộp đúng hạn" value={row.onTimeRate} />
            <Rate label="Kế hoạch tuần" value={row.weekPlanRate} />
            <Rate label="Dự live" value={row.liveAttendanceRate} />
            <span role="cell" data-label="Điểm TB" className="tov-score">
              {row.averageScore ?? '—'}
              {delta !== null && delta !== 0 && <small className={delta > 0 ? 'td-up' : 'td-down'}>{delta > 0 ? '▲' : '▼'}{Math.abs(delta)}</small>}
            </span>
            <span role="cell" data-label="Cần chú ý">
              {row.atRisk > 0 ? <span className="ov-chip ov-chip--red">{row.atRisk} học viên</span> : <span className="ov-chip ov-chip--green">Ổn</span>}
            </span>
          </button>
        )
      })}
    </div>
  )
}

function Rate({ label, value }: { label: string; value: number | null }) {
  return (
    <span role="cell" data-label={label} className={`tov-rate tov-rate--${rateTone(value)}`}>
      {value === null ? '—' : `${value}%`}
    </span>
  )
}
