import type { SubscriptionMonth } from '../../types'
import { money } from '../dashboard/PeriodWidgets'
import { formatNumber } from '../../utils/format'

interface PaidMovementChartProps {
  months: SubscriptionMonth[]
}

const label = (month: string) => {
  const [year, value] = month.split('-')
  return `${Number(value)}/${year.slice(2)}`
}

export default function PaidMovementChart({ months }: PaidMovementChartProps) {
  const scale = Math.max(1, ...months.map(m => Math.max(m.newLearners + m.returningLearners, m.lostLearners)))
  const height = (value: number) => `${Math.round((value / scale) * 100)}%`
  const totals = months.reduce((sum, m) => ({
    renewals: sum.renewals + m.renewals,
    upgrades: sum.upgrades + m.upgrades,
    downgrades: sum.downgrades + m.downgrades,
    refunds: sum.refunds + m.refunds,
  }), { renewals: 0, upgrades: 0, downgrades: 0, refunds: 0 })

  return (
    <div className="si-movement">
      <ul className="si-legend" aria-hidden="true">
        <li><i className="si-swatch si-swatch--new" />Mới</li>
        <li><i className="si-swatch si-swatch--back" />Quay lại</li>
        <li><i className="si-swatch si-swatch--lost" />Rời đi</li>
      </ul>
      <div className="si-movement-chart" role="img"
        aria-label={`Biến động học viên trả phí 12 tháng: ${months.map(m => `${label(m.month)} +${m.newLearners + m.returningLearners} −${m.lostLearners}`).join(', ')}`}>
        {months.map(m => (
          <div key={m.month} className="si-month" title={[
            `Tháng ${label(m.month)}`,
            `Mới: ${m.newLearners} · Quay lại: ${m.returningLearners} · Rời đi: ${m.lostLearners}`,
            `Gia hạn: ${m.renewals} · Nâng: ${m.upgrades} · Hạ: ${m.downgrades} · Hoàn: ${m.refunds}`,
            `Doanh thu gộp: ${money(m.grossRevenue)}`,
            `Cuối tháng: ${m.activeAtEnd} học viên`,
          ].join('\n')}>
            <b className="si-month-active">{formatNumber(m.activeAtEnd)}</b>
            <span className="si-month-up">
              <span className="si-stack" style={{ height: height(m.newLearners + m.returningLearners) }}>
                <i className="si-bar si-bar--back" style={{ flexGrow: m.returningLearners }} />
                <i className="si-bar si-bar--new" style={{ flexGrow: m.newLearners }} />
              </span>
            </span>
            <span className="si-month-down">
              <i className="si-bar si-bar--lost" style={{ height: height(m.lostLearners) }} />
            </span>
            <small>{label(m.month)}</small>
          </div>
        ))}
      </div>
      <div className="si-movement-summary">
        <span>Gia hạn <b>{formatNumber(totals.renewals)}</b></span>
        <span>Nâng gói <b>{formatNumber(totals.upgrades)}</b></span>
        <span>Hạ gói <b>{formatNumber(totals.downgrades)}</b></span>
        <span>Hoàn tiền <b>{formatNumber(totals.refunds)}</b></span>
      </div>
    </div>
  )
}
