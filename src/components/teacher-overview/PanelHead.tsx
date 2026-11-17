interface Props {
  title: string
  note?: string
  actionLabel?: string
  onAction?: () => void
}

export default function PanelHead({ title, note, actionLabel, onAction }: Props) {
  return (
    <div className="ov-panel-head">
      <h2>{title}</h2>
      {actionLabel && onAction
        ? <button type="button" className="ov-link" onClick={onAction}>{actionLabel}</button>
        : note && <span className="ov-note">{note}</span>}
    </div>
  )
}
