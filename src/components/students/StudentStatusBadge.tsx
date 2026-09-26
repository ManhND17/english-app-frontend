export interface StudentStatusBadgeProps {
  active: boolean
}

export default function StudentStatusBadge({ active }: StudentStatusBadgeProps) {
  return (
    <span className={`sm-status ${active ? 'sm-status--active' : 'sm-status--inactive'}`}>
      <i aria-hidden="true" />
      {active ? 'Đang học' : 'Tạm ngưng'}
    </span>
  )
}
