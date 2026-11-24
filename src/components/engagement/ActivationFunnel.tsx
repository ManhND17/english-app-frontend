import type { AdminEngagement } from '../../types'
import { formatNumber } from '../../utils/format'

interface Props {
  funnel: AdminEngagement['funnel']
}

const percentOf = (part: number, total: number) => (total > 0 ? Math.round((part / total) * 100) : 0)

export default function ActivationFunnel({ funnel }: Props) {
  const steps = [
    { key: 'signups', label: 'Đăng ký tài khoản', value: funnel.signups, note: '' },
    {
      key: 'placement',
      label: 'Làm bài kiểm tra đầu vào',
      value: funnel.placementDone,
      note: funnel.placementSkipped > 0 ? `${formatNumber(funnel.placementSkipped)} người bỏ qua bài kiểm tra` : '',
    },
    { key: 'onboarded', label: 'Hoàn tất onboarding', value: funnel.onboarded, note: '' },
    { key: 'studied', label: 'Có buổi học đầu tiên', value: funnel.studied, note: '' },
    { key: 'paid', label: 'Mua gói trên Google Play', value: funnel.paid, note: '' },
  ]

  if (funnel.signups === 0) {
    return <p className="cm-muted">Không có học viên nào đăng ký trong khoảng này.</p>
  }

  return (
    <ol className="eg-funnel">
      {steps.map(step => {
        const percent = percentOf(step.value, funnel.signups)
        return (
          <li key={step.key}>
            <span className="ov-readiness-head">
              <strong>{step.label}</strong>
              <b>{formatNumber(step.value)} · {percent}%</b>
            </span>
            <span className="ov-meter"><i style={{ width: `${percent}%` }} /></span>
            {step.note && <small>{step.note}</small>}
          </li>
        )
      })}
    </ol>
  )
}
