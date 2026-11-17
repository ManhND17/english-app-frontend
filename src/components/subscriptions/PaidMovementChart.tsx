import type { SubscriptionMonth } from '../../types'
import { money } from '../dashboard/PeriodWidgets'
import { formatNumber } from '../../utils/format'

interface Props {
  months: SubscriptionMonth[]
}

const label = (month: string) => {
  const [year, value] = month.split('-')
  return `${Number(value)}/${year.slice(2)}`
}

/** Paying learners joining (new, coming back) above the line and leaving below it, month by month. */
export default function PaidMovementChart({ months }: Props) {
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
        <li><b>123</b>Đang trả phí cuối tháng</li>
      </ul>
      <div className="si-movement-chart" role="img"
        aria-label={`Biến động học viên trả phí 12 tháng: ${months.map(m => `${label(m.month)} +${m.newLearners + m.returningLearners} −${m.lostLearners}`).join(', ')}`}>
        {months.map(m => (
          <div key={m.month} className="si-month" title={[
            `Tháng ${label(m.month)}`,
            `Mới: ${m.newLearners} · Quay lại: ${m.returningLearners} · Rời đi: ${m.lostLearners}`,
            `Gia hạn: ${m.renewals} · Nâng gói: ${m.upgrades} · Hạ gói: ${m.downgrades} · Hoàn tiền: ${m.refunds}`,
            `Doanh thu gộp: ${money(m.grossRevenue)}`,
            `Đang trả phí cuối tháng: ${m.activeAtEnd}`,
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
      <p className="ov-footnote">
        12 tháng: <b>{formatNumber(totals.renewals)}</b> lượt gia hạn · <b>{formatNumber(totals.upgrades)}</b> nâng gói ·{' '}
        <b>{formatNumber(totals.downgrades)}</b> hạ gói · <b>{formatNumber(totals.refunds)}</b> hoàn tiền
      </p>
    </div>
  )
}
