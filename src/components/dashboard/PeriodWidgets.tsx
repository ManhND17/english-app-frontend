import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react'
import type { AdminSubscription, PlanName, SubscriptionSource, SubscriptionState } from '../../types'
import { changePercent, dayOf } from '../../utils/dateRange'
import { formatNumber } from '../../utils/format'

/**
 * Quy tắc chung của các khối thống kê theo thời gian (dashboard và trang Gói cước), tính trên dữ liệu thật của BE:
 * - Một lượt đăng ký thuộc khoảng khi NGÀY BẮT ĐẦU của gói nằm trong khoảng.
 * - Doanh thu ước tính = giá gói của lượt có trả tiền (VNPay, Google Play) và không còn ở trạng thái chờ thanh toán.
 *   Gói Admin cấp và lượt chờ thanh toán tính 0 đ. Giá là giá gói BE trả về (planPrice), chưa phải số tiền từng giao dịch.
 * - Một người dùng mới thuộc khoảng khi NGÀY TẠO tài khoản nằm trong khoảng.
 * - Kỳ trước = khoảng liền trước cùng số ngày.
 */
export const subscriptionDay = (s: AdminSubscription) => dayOf(s.startDate)
export const isPaid = (s: AdminSubscription) => s.source !== 'ADMIN' && s.state !== 'PENDING_PAYMENT'
export const revenueOf = (s: AdminSubscription) => (isPaid(s) ? s.planPrice || 0 : 0)
export const sumBy = <T,>(items: T[], f: (item: T) => number) => items.reduce((total, item) => total + f(item), 0)
export const countBy = <T,>(items: T[], f: (item: T) => boolean) => items.filter(f).length

export const PLAN_LABEL: Partial<Record<PlanName, string>> = { PREMIUM: 'Premium', PRO_MAX: 'Pro Max' }
export const SOURCE_LABEL: Record<SubscriptionSource, string> = { VNPAY: 'VNPay', GOOGLE_PLAY: 'Google Play', ADMIN: 'Admin cấp' }
export const STATE_LABEL: Record<SubscriptionState, string> = {
  ACTIVE: 'Đang hiệu lực', EXPIRED: 'Hết hạn', CANCELLED: 'Đã hủy', PENDING_PAYMENT: 'Chờ thanh toán',
}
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
