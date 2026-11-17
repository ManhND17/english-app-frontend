import type { SubscriptionInsights } from '../../types'
import { formatNumber } from '../../utils/format'

interface Props {
  cohorts: SubscriptionInsights['cohorts']
}

const monthLabel = (month: string) => {
  const [year, value] = month.split('-')
  return `Tháng ${Number(value)}/${year}`
}

/** Learners grouped by the month of their first purchase: how many still pay 1, 2 and 3 months later. */
export default function CohortTable({ cohorts }: Props) {
  return (
    <div className="si-cohort-wrap">
      <table className="si-cohort">
        <thead>
          <tr>
            <th scope="col">Mua lần đầu</th>
            <th scope="col">Học viên</th>
            <th scope="col">Sau 1 tháng</th>
            <th scope="col">Sau 2 tháng</th>
            <th scope="col">Sau 3 tháng</th>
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
                  title={value === null ? 'Chưa đủ thời gian để biết' : undefined}>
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
