import type { SubscriptionPlanStats } from '../../types'
import { coursePlanLabel } from '../courses/courseDisplay'
import { money } from '../dashboard/PeriodWidgets'
import { formatNumber } from '../../utils/format'
import { rateTone } from '../../utils/teacherOverview'
import PanelEmpty from '../teacher-overview/PanelEmpty'

interface Props {
  plans: SubscriptionPlanStats[]
}

/** One row per paid plan: the figures to weigh its price and length against. */
export default function PlanComparisonTable({ plans }: Props) {
  if (plans.length === 0) return <PanelEmpty text="Chưa có gói trả phí nào." />

  return (
    <div className="si-table" role="table" aria-label="So sánh gói">
      <div className="si-table-row si-table-head" role="row">
        <span role="columnheader">Gói</span>
        <span role="columnheader">Giá</span>
        <span role="columnheader" title="Học viên đang dùng gói hôm nay">Đang dùng</span>
        <span role="columnheader" title="Tổng tiền các đơn của gói trong khoảng đã chọn">Doanh thu kỳ</span>
        <span role="columnheader" title="Gia hạn ÷ (gia hạn + không gia hạn) trong khoảng đã chọn">Gia hạn</span>
        <span role="columnheader" title="Học viên đang dùng gói có học trong 7 ngày gần đây">Đang học</span>
        <span role="columnheader" title="Khóa học đang tuyển hoặc đang học yêu cầu gói này">Khóa học yêu cầu</span>
        <span role="columnheader" title="Thời gian trung bình một lượt mua, tính cả gia hạn">Dùng TB</span>
      </div>
      {plans.map(plan => (
        <div key={plan.plan} className="si-table-row" role="row">
          <span role="cell" className="si-table-name">{coursePlanLabel(plan.plan)}</span>
          <span role="cell" data-label="Giá">{money(plan.price)}<small> / {plan.durationDays} ngày</small></span>
          <span role="cell" data-label="Đang dùng">{formatNumber(plan.activeLearners)}</span>
          <span role="cell" data-label="Doanh thu kỳ">{money(plan.grossRevenue)}<small> · {plan.orders} đơn</small></span>
          <Rate label="Gia hạn" value={plan.renewalRate} />
          <Rate label="Đang học" value={plan.studyingRate} />
          <span role="cell" data-label="Khóa học yêu cầu">{formatNumber(plan.openCourses)}</span>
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
