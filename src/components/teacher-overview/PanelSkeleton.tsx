interface Props {
  rows: number
  tall?: boolean
}

export default function PanelSkeleton({ rows, tall = false }: Props) {
  return (
    <div className="ov-skeleton" aria-hidden="true">
      {Array.from({ length: rows }, (_, index) => <span key={index} className={tall ? 'is-tall' : ''} />)}
    </div>
  )
}
