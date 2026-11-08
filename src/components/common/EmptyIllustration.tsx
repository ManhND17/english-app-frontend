/** The "no data yet" drawing (an open box with a sheet), in the brand colour; decorative only. */
export default function EmptyIllustration({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 110" width="120" height="83" className={`empty-illustration ${className}`.trim()} aria-hidden="true">
      <ellipse cx="80" cy="56" rx="46" ry="34" fill="var(--brand)" fillOpacity=".1" />
      <circle cx="22" cy="35" r="3" fill="var(--brand)" fillOpacity=".35" />
      <circle cx="128" cy="43" r="2.5" fill="#fdba74" />
      <circle cx="126" cy="84" r="1.5" fill="var(--brand)" fillOpacity=".35" />
      <rect x="56" y="34" width="48" height="30" rx="3" fill="var(--brand)" fillOpacity=".35" />
      <rect x="61" y="28" width="38" height="34" rx="4" fill="#fff" stroke="var(--border)" />
      <rect x="68" y="36" width="24" height="2.5" rx="1.25" fill="var(--muted)" fillOpacity=".3" />
      <rect x="68" y="43" width="18" height="2.5" rx="1.25" fill="var(--muted)" fillOpacity=".3" />
      <rect x="52" y="58" width="56" height="38" rx="4" fill="var(--brand)" />
      <rect x="72" y="75" width="16" height="3" rx="1.5" fill="#fff" />
      <ellipse cx="80" cy="103" rx="30" ry="3.5" fill="#f1f0ee" />
    </svg>
  )
}
