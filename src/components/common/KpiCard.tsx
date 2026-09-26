import type { CSSProperties, ReactNode } from 'react'

export interface KpiCardProps {
  label: string
  value: string | number
  sub: string
  /** Small icon shown in a brand-tinted badge; e.g. <Users size={18} />. */
  icon?: ReactNode
  /** Optional 0–100 progress bar under the value. */
  progress?: number
}

export default function KpiCard({ label, value, sub, icon, progress }: KpiCardProps) {
  const percent = progress === undefined || Number.isNaN(progress) ? undefined : Math.max(0, Math.min(100, progress))
  return (
    <div className="kpi-card">
      <div className="kpi-card-head">
        <span className="kpi-label">{label}</span>
        {icon && <span className="kpi-icon" aria-hidden="true">{icon}</span>}
      </div>
      <strong className="kpi-value">{value}</strong>
      {percent !== undefined && (
        <div className="kpi-progress" role="progressbar" aria-valuenow={Math.round(percent)} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
          <i style={{ '--kpi-progress': `${percent}%` } as CSSProperties} />
        </div>
      )}
      <span className="kpi-sub">{sub}</span>
    </div>
  )
}
