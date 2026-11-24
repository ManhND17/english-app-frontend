import { ReactNode } from 'react'
import type { EvaluationStatus } from '../../../types'

const decimal = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 3 })
const percent = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 })

export const fmt = (value: number | null | undefined) => (value == null ? '—' : decimal.format(value))
export const fmtPct = (value: number | null | undefined) => (value == null ? '—' : `${percent.format(value)}%`)
/** A share 0–1 shown as a percentage. */
export const fmtShare = (value: number | null | undefined) => (value == null ? '—' : `${percent.format(value * 100)}%`)

export function StatusBadge({ status, okText = 'Đủ dữ liệu' }: { status: EvaluationStatus; okText?: string }) {
  return status === 'OK'
    ? <span className="me-badge me-badge--ok">{okText}</span>
    : <span className="me-badge me-badge--warn">Chưa đủ dữ liệu</span>
}

export function Verdict({ good, children }: { good: boolean; children: ReactNode }) {
  return <p className={`me-verdict ${good ? 'me-verdict--good' : 'me-verdict--bad'}`}>{children}</p>
}

/** A horizontal bar for a value out of {@code max}; an optional marker shows a target or a prediction. */
export function Bar({ value, max = 100, marker, tone = 'brand' }: {
  value: number | null
  max?: number
  marker?: number | null
  tone?: 'brand' | 'muted'
}) {
  const width = value == null ? 0 : Math.max(0, Math.min(1, value / max)) * 100
  return (
    <span className="me-bar" aria-hidden="true">
      <i className={tone === 'muted' ? 'me-bar-fill me-bar-fill--muted' : 'me-bar-fill'} style={{ width: `${width}%` }} />
      {marker != null && <b className="me-bar-marker" style={{ left: `${Math.max(0, Math.min(1, marker / max)) * 100}%` }} />}
    </span>
  )
}

export function Card({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="ss-card me-card">
      <header className="ss-card-header">
        <h3>{title}</h3>
        {aside}
      </header>
      {children}
    </section>
  )
}

export function Counts({ items }: { items: Array<[string, ReactNode]> }) {
  return (
    <dl className="me-counts">
      {items.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>
  )
}

/** The value of the best cell of a row: lowest when lower is better, else highest. */
export function bestOf(values: Array<number | null>, lowerIsBetter: boolean) {
  const present = values.filter((value): value is number => value != null)
  if (present.length === 0) return null
  return lowerIsBetter ? Math.min(...present) : Math.max(...present)
}
