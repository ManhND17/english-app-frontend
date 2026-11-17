import EmptyIllustration from '../common/EmptyIllustration'

interface Props {
  text: string
}

export default function PanelEmpty({ text }: Props) {
  return <div className="ov-empty"><EmptyIllustration /><p>{text}</p></div>
}
