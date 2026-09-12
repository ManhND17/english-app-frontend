export interface KpiCardProps {
  label: string
  value: string | number
  sub: string
}

export default function KpiCard({ label, value, sub }: KpiCardProps) {
  return (
    <div className="kpi-card">
      <span className="kpi-label">{label}</span>
      <strong className="kpi-value">{value}</strong>
      <span className="kpi-sub">{sub}</span>
    </div>
  )
}
