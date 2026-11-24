import type { SubscriptionPlanStats } from '../../types'
import { coursePlanLabel } from '../courses/courseDisplay'
import { money } from '../dashboard/PeriodWidgets'
import { formatNumber } from '../../utils/format'
import { rateTone } from '../../utils/teacherOverview'
import PanelEmpty from '../teacher-overview/PanelEmpty'

interface PlanComparisonTableProps {
  plans: SubscriptionPlanStats[]
}

export default function PlanComparisonTable({ plans }: PlanComparisonTableProps) {
  if (plans.length === 0) return <PanelEmpty text="Chưa có gói trả phí nào." />

  return (
    <div className="si-table" role="table" aria-label="Hiệu quả theo gói">
      <div className="si-table-row si-table-head" role="row">
        <span role="columnheader">Gói</span>
        <span role="columnheader">Giá</span>
        <span role="columnheader" title="Học viên đang dùng hôm nay">Đang dùng</span>
        <span role="columnheader" title="Tổng doanh thu trong kỳ">Doanh thu</span>
        <span role="columnheader" title="Tỉ lệ gia hạn trong kỳ">Gia hạn</span>
        <span role="columnheader" title="Có học trong 7 ngày gần đây">Đang học</span>
        <span role="columnheader" title="Khóa học đang mở yêu cầu gói này">Khóa học</span>
        <span role="columnheader" title="Thời gian sử dụng trung bình">Dùng TB</span>
      </div>
      {plans.map(plan => (
        <div key={plan.plan} className="si-table-row" role="row">
          <span role="cell" className="si-table-name">{coursePlanLabel(plan.plan)}</span>
          <span role="cell" data-label="Giá">{money(plan.price)}<small> / {plan.durationDays}d</small></span>
          <span role="cell" data-label="Đang dùng">{formatNumber(plan.activeLearners)}</span>
          <span role="cell" data-label="Doanh thu">{money(plan.grossRevenue)}<small> · {plan.orders} đơn</small></span>
          <Rate label="Gia hạn" value={plan.renewalRate} />
          <Rate label="Đang học" value={plan.studyingRate} />
          <span role="cell" data-label="Khóa học">{formatNumber(plan.openCourses)}</span>
          <span role="cell" data-label="Dùng TB">{plan.averageDays === null ? '—' : `${plan.averageDays} ngày`}</span>
        </div>
      ))}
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
