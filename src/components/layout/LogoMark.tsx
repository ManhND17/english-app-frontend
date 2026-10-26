import { useId } from 'react'

export interface LogoMarkProps {
  size?: number
  className?: string
  /** Accessible name; leave empty when the "NexLingo" wordmark is right next to it. */
  label?: string
}

/**
 * The NexLingo mark: an orange squircle holding a white speech bubble (speaking a language) with an "N" drawn as one
 * stroke, and a small spark (the AI coach). Plain shapes, no text, so it looks the same everywhere without web fonts.
 * It is animated (dashboard.css): the bubble floats, the "N" redraws itself, a light sweeps the tile and the sparks
 * twinkle. public/favicon.svg is a static copy.
 */
export default function LogoMark({ size = 36, className, label }: LogoMarkProps) {
  const id = useId().replace(/:/g, '')
  const fill = `nl-mark-fill-${id}`
  const ink = `nl-mark-ink-${id}`
  const clip = `nl-mark-clip-${id}`
  return (
    <svg className={className} viewBox="0 0 40 40" width={size} height={size}
      role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <defs>
        <linearGradient id={fill} x1="4" y1="2" x2="36" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FF9A4D" />
          <stop offset="0.45" stopColor="#FF6A1A" />
          <stop offset="1" stopColor="#D23600" />
        </linearGradient>
        <linearGradient id={ink} x1="15" y1="12" x2="25" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FF7A2E" />
          <stop offset="1" stopColor="#C23300" />
        </linearGradient>
        <clipPath id={clip}><rect x="1" y="1" width="38" height="38" rx="11" /></clipPath>
      </defs>
      <rect x="1" y="1" width="38" height="38" rx="11" fill={`url(#${fill})`} />
      <g clipPath={`url(#${clip})`}>
        <ellipse cx="14" cy="7" rx="15" ry="7" fill="#fff" opacity="0.14" />
        <g transform="rotate(20 20 20)">
          <rect className="nl-mark-sweep" x="-14" y="-6" width="8" height="52" fill="#fff" opacity="0.22" />
        </g>
      </g>
      <g className="nl-mark-bubble">
        <path fill="#fff"
          d="M13 8h14a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4h-9l-4.6 4.2c-.64.58-1.4.2-1.4-.66V25.9A4 4 0 0 1 9 22V12a4 4 0 0 1 4-4Z" />
        <path className="nl-mark-n" pathLength={1} d="M15.5 21.5v-9l9 9v-9" fill="none" stroke={`url(#${ink})`}
          strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <path className="nl-mark-spark" fill="#FFF1D6"
        d="M32.5 3.6l1.05 2.85 2.85 1.05-2.85 1.05-1.05 2.85-1.05-2.85-2.85-1.05 2.85-1.05z" />
      <path className="nl-mark-spark nl-mark-spark--late" fill="#FFF1D6"
        d="M6 30.4l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6z" />
    </svg>
  )
}
