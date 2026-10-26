import LogoMark from './LogoMark'

export interface BrandLogoProps {
  /** Small caption under the wordmark, e.g. "Teacher Studio". */
  subtitle: string
  /** Only render the mark (icon-only sidebar). */
  compact?: boolean
}

/** Sidebar logo: the NexLingo mark (its spark twinkles, see dashboard.css) and the wordmark. */
export default function BrandLogo({ subtitle, compact = false }: BrandLogoProps) {
  return (
    <span className="brand-logo">
      <LogoMark className="brand-logo-mark" size={36} label={compact ? 'NexLingo' : undefined} />
      {!compact && (
        <span className="brand-logo-text">
          <strong>Nex<span className="brand-logo-shimmer">Lingo</span></strong>
          <small>{subtitle}</small>
        </span>
      )}
    </span>
  )
}
