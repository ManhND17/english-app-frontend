import { useId } from 'react'

export interface BrandLogoProps {
  /** Small caption under the wordmark, e.g. "Teacher Studio". */
  subtitle: string
  /** Only render the mark (icon-only sidebar). */
  compact?: boolean
}

/**
 * Animated English App mark: a liquid-gradient orb with a bold "E" (English) in the centre
 * that pops softly, and a small spark orbiting it (AI coach).
 * Motion lives in dashboard.css and stops for prefers-reduced-motion.
 */
export default function BrandLogo({ subtitle, compact = false }: BrandLogoProps) {
  const id = useId().replace(/:/g, '')
  const fillId = `brand-fill-${id}`
  const clipId = `brand-clip-${id}`

  return (
    <span className="brand-logo">
      <svg className="brand-logo-mark" viewBox="0 0 40 40" width="36" height="36" role="img" aria-label="English App">
        <defs>
          <linearGradient id={fillId} x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#ffb36b" />
            <stop offset="0.5" stopColor="#ff6a1a" />
            <stop offset="1" stopColor="#d63a00" />
          </linearGradient>
          <clipPath id={clipId}>
            <circle cx="20" cy="20" r="16.5" />
          </clipPath>
        </defs>

        <g clipPath={`url(#${clipId})`}>
          <g className="brand-logo-swirl">
            <rect x="-6" y="-6" width="52" height="52" fill={`url(#${fillId})`} />
            <circle cx="11" cy="9" r="11" fill="#ffd9b8" opacity="0.55" />
            <circle cx="31" cy="33" r="10" fill="#b82f00" opacity="0.45" />
          </g>
        </g>

        <text className="brand-logo-letter" x="20" y="27" textAnchor="middle">E</text>

        <g className="brand-logo-orbit">
          <circle cx="20" cy="1.9" r="1.9" fill="#ffe7d1" />
        </g>
      </svg>

      {!compact && (
        <span className="brand-logo-text">
          <strong>English<span className="brand-logo-shimmer">App</span></strong>
          <small>{subtitle}</small>
        </span>
      )}
    </span>
  )
}
