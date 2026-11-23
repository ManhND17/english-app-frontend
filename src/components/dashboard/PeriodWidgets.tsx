import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react'
import type { PlanName } from '../../types'
import { changePercent } from '../../utils/dateRange'
import { formatNumber } from '../../utils/format'

export const PLAN_LABEL: Partial<Record<PlanName, string>> = { PREMIUM: 'Premium', PRO_MAX: 'Pro Max' }
export const money = (value: number) => `${formatNumber(value)} đ`
const share = (part: number, total: number) => (total > 0 ? Math.round((part / total) * 100) : 0)

/** Một chỉ số của khoảng; có kỳ trước thì hiện % thay đổi (xanh là tốt, đỏ là xấu). */
export function PeriodKpi({ label, value, current, previous, previousText, hint, lowerIsBetter = false }: {
  label: string; value: string; current: number; previous?: number; previousText?: string; hint: string; lowerIsBetter?: boolean
}) {
  const change = previous === undefined ? undefined : changePercent(current, previous)
  const direction = change === null ? 'up' : change === undefined || change === 0 ? 'flat' : change > 0 ? 'up' : 'down'
  const good = direction === 'flat' ? 'flat' : (direction === 'up') !== lowerIsBetter ? 'good' : 'bad'
  return (
    <div className="ps-kpi">
      <span className="ov-kpi-label">{label}</span>
      <span className="ps-kpi-value">{value}</span>
      {change !== undefined && (
        <span className={`ps-change ps-change--${good}`} title={`Kỳ trước: ${previousText}`}>
          {direction === 'up' ? <ArrowUpRight size={14} /> : direction === 'down' ? <ArrowDownRight size={14} /> : <Minus size={14} />}
          {change === null ? 'Mới (kỳ trước 0)' : `${change > 0 ? '+' : ''}${change}%`}
          <small>so với {previousText}</small>
        </span>
      )}
      <span className="ov-kpi-sub">{hint}</span>
    </div>
  )
}

/** Thanh tỉ lệ cho từng nhóm (gói, nguồn, trạng thái). */
export function Breakdown({ title, total, rows, format = money }: {
  title: string; total: number; rows: Array<{ key: string; label: string; value: number; sub: string }>; format?: (value: number) => string
}) {
  return (
    <div className="ps-breakdown">
      <h3>{title}</h3>
      <ul>
        {rows.map(row => (
          <li key={row.key}>
            <span className="ov-readiness-head"><strong>{row.label}</strong><b>{format(row.value)}</b></span>
            <span className="ov-meter"><i style={{ width: `${share(row.value, total)}%` }} /></span>
            <small>{share(row.value, total)}% · {row.sub}</small>
          </li>
        ))}
      </ul>
    </div>
  )
}
