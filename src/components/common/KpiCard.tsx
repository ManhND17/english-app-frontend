import { type CSSProperties, type PointerEvent, type ReactNode } from 'react'
import { ArrowDownRight, ArrowUpRight, ChevronRight } from 'lucide-react'

export type KpiTone = 'brand' | 'blue' | 'emerald' | 'violet' | 'amber' | 'rose' | 'cyan'
export type KpiBadgeTone = 'up' | 'down' | 'warn' | 'neutral'
export type KpiVariant = 'surface' | 'vivid'

export interface KpiCardProps {
  label: string
  value: ReactNode
  sub: string
  icon?: ReactNode
  progress?: number
  tone?: KpiTone
  variant?: KpiVariant
  badge?: string
  badgeTone?: KpiBadgeTone
  onClick?: () => void
}

function updateSpotlight(event: PointerEvent<HTMLElement>) {
  const rect = event.currentTarget.getBoundingClientRect()
  event.currentTarget.style.setProperty('--spot-x', `${(event.clientX - rect.left).toFixed(0)}px`)
  event.currentTarget.style.setProperty('--spot-y', `${(event.clientY - rect.top).toFixed(0)}px`)
}

export default function KpiCard({
  label,
  value,
  sub,
  icon,
  progress,
  tone,
  variant = 'surface',
  badge,
  badgeTone = 'neutral',
  onClick,
}: KpiCardProps) {
  const percent = progress === undefined || Number.isNaN(progress) ? undefined : Math.max(0, Math.min(100, progress))
  const classes = [
    'kpi-card',
    tone ? `kpi-card--${tone}` : '',
    variant === 'vivid' ? 'kpi-card--vivid' : '',
    onClick ? 'kpi-card--interactive' : '',
  ].filter(Boolean).join(' ')

  const content = (
    <>
      {variant === 'vivid' && (
        <svg className="kpi-orbit" viewBox="0 0 180 140" fill="none" aria-hidden="true">
          <circle cx="148" cy="116" r="56" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="148" cy="116" r="88" stroke="currentColor" strokeWidth="1.2" strokeDasharray="5 5" />
          <path d="M12 126C54 96 96 134 168 82" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      )}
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
        {onClick && <ChevronRight size={16} className="kpi-chevron" aria-hidden="true" />}
      </div>
    </>
  )

  if (onClick) {
    return (
      <button type="button" className={classes} onClick={onClick} onPointerMove={updateSpotlight}>
        {content}
      </button>
    )
  }

  return (
    <div className={classes} onPointerMove={updateSpotlight}>
      {content}
    </div>
  )
}
