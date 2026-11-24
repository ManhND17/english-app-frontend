import type { SubscriptionInsights } from '../../types'
import { formatNumber } from '../../utils/format'

interface CohortTableProps {
  cohorts: SubscriptionInsights['cohorts']
}

const monthLabel = (month: string) => {
  const [year, value] = month.split('-')
  return `${Number(value)}/${year}`
}

export default function CohortTable({ cohorts }: CohortTableProps) {
  return (
    <div className="si-cohort-wrap">
      <table className="si-cohort">
        <thead>
          <tr>
            <th scope="col">Tháng</th>
            <th scope="col" title="Số học viên mua lần đầu">SL</th>
            <th scope="col" title="Tỉ lệ còn trả phí sau 1 tháng">T+1</th>
            <th scope="col" title="Tỉ lệ còn trả phí sau 2 tháng">T+2</th>
            <th scope="col" title="Tỉ lệ còn trả phí sau 3 tháng">T+3</th>
          </tr>
        </thead>
        <tbody>
          {cohorts.map(cohort => (
            <tr key={cohort.month}>
              <th scope="row">{monthLabel(cohort.month)}</th>
              <td>{formatNumber(cohort.learners)}</td>
              {cohort.retention.map((value, index) => (
                <td key={index} className={value === null ? 'is-unknown' : undefined}
                  style={value === null ? undefined : { background: `color-mix(in srgb, var(--brand) ${Math.round(value * 0.55)}%, transparent)` }}
                  title={value === null ? 'Chưa đủ dữ liệu' : `Sau ${index + 1} tháng: ${value}%`}>
                  {value === null ? '·' : `${value}%`}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
