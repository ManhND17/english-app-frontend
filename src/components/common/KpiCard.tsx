import type { CSSProperties, ReactNode } from 'react'
import { ArrowDownRight, ArrowUpRight, ChevronRight } from 'lucide-react'
import Sparkline from '../charts/Sparkline'

export type KpiTone = 'brand' | 'blue' | 'emerald' | 'violet' | 'amber' | 'rose' | 'cyan'
export type KpiBadgeTone = 'up' | 'down' | 'warn' | 'neutral'

export interface KpiCardProps {
  label: string
  value: ReactNode
  sub: string
  icon?: ReactNode
  progress?: number
  tone?: KpiTone
  badge?: string
  badgeTone?: KpiBadgeTone
  trend?: number[]
  onClick?: () => void
}

export default function KpiCard({
  label,
  value,
  sub,
  icon,
  progress,
  tone,
  badge,
  badgeTone = 'neutral',
  trend,
  onClick,
}: KpiCardProps) {
  const percent = progress === undefined || Number.isNaN(progress) ? undefined : Math.max(0, Math.min(100, progress))
  const classes = [
    'kpi-card',
    tone ? `kpi-card--${tone}` : '',
    onClick ? 'kpi-card--interactive' : '',
  ].filter(Boolean).join(' ')

  const content = (
    <>
      {trend && trend.some(point => point > 0) && <Sparkline values={trend} />}
      <div className="kpi-card-head">
        <span className="kpi-label">{label}</span>
        {icon && <span className="kpi-icon" aria-hidden="true">{icon}</span>}
      </div>
      <div className="kpi-value-row">
        <strong className="kpi-value">{value}</strong>
        {badge && (
          <span className={`kpi-badge kpi-badge--${badgeTone}`}>
            {badgeTone === 'up' && <ArrowUpRight size={12} aria-hidden="true" />}
            {badgeTone === 'down' && <ArrowDownRight size={12} aria-hidden="true" />}
            <span>{badge}</span>
          </span>
        )}
      </div>
      {percent !== undefined && (
        <div className="kpi-progress" role="progressbar" aria-valuenow={Math.round(percent)} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
          <i style={{ '--kpi-progress': `${percent}%` } as CSSProperties} />
        </div>
      )}
      <div className="kpi-foot">
        <span className="kpi-sub">{sub}</span>
        {onClick && <ChevronRight size={15} className="kpi-chevron" aria-hidden="true" />}
      </div>
    </>
  )

  if (onClick) {
    return (
      <button type="button" className={classes} onClick={onClick}>
        {content}
      </button>
    )
  }

  return <div className={classes}>{content}</div>
}
