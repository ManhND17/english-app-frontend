import { useEffect, useState } from 'react'
import { ApiError } from '../../lib/api'
import { tutorService } from '../../services/tutorService'
import type { TutorUsage } from '../../types'
import { formatNumber } from '../../utils/format'

interface Props {
  onOpen: () => void
}

const TUTOR_DISABLED = 9512
const ROLE_LABELS: Record<string, string> = { STUDENT: 'Học viên', TEACHER: 'Giáo viên', ADMIN: 'Quản trị' }

/** AI tutor usage of the last 30 days on the admin overview. */
export default function TutorUsagePanel({ onOpen }: Props) {
  const [usage, setUsage] = useState<TutorUsage | null>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'disabled' | 'error'>('loading')

  useEffect(() => {
    let cancelled = false
    tutorService.usage()
      .then(result => {
        if (cancelled) return
        setUsage(result)
        setState('ready')
      })
      .catch(err => {
        if (!cancelled) setState(err instanceof ApiError && err.code === TUTOR_DISABLED ? 'disabled' : 'error')
      })
    return () => { cancelled = true }
  }, [])

  const total = (pick: (day: TutorUsage['days'][number]) => number) => usage?.days.reduce((sum, day) => sum + pick(day), 0) ?? 0
  const unreadable = (usage?.documents.NO_TEXT ?? 0) + (usage?.documents.FAILED ?? 0)

  return (
    <section className="ov-panel ov-span-12">
      <div className="ov-panel-head">
        <h2>Gia sư AI · 30 ngày qua</h2>
        <button type="button" className="ov-link" onClick={onOpen}>Mở gia sư AI</button>
      </div>
      {state === 'loading' ? (
        <div className="ov-skeleton" aria-hidden="true"><span /><span /></div>
      ) : state === 'disabled' ? (
        <p className="ov-note">Gia sư AI đang tắt (biến môi trường TUTOR_ENABLED).</p>
      ) : state === 'error' || !usage ? (
        <p className="ov-note">Không tải được thống kê gia sư AI.</p>
      ) : (
        <>
          <ul className="ov-learners" aria-label="Thống kê gia sư AI">
            <li><span className="ov-kpi-label">Câu hỏi</span><b>{formatNumber(total(day => day.questions))}</b><small>{formatNumber(total(day => day.summaries))} lần tóm tắt tài liệu</small></li>
            <li><span className="ov-kpi-label">Token</span><b>{formatNumber(total(day => day.inputTokens + day.outputTokens))}</b><small>{formatNumber(total(day => day.outputTokens))} token trả lời</small></li>
            <li><span className="ov-kpi-label">Tỉ lệ trả lời lỗi</span><b>{(usage.failureRate * 100).toFixed(1)}%</b><small>{formatNumber(unreadable)} tài liệu không đọc được</small></li>
          </ul>
          {usage.byRole.length > 0 && (
            <div className="tutor-usage-roles">
              {usage.byRole.map(role => (
                <span key={role.role}>{ROLE_LABELS[role.role] ?? role.role}: {formatNumber(role.questions)} câu</span>
              ))}
              {usage.topUsers[0] && <span>Hỏi nhiều nhất: {usage.topUsers[0].fullName} ({formatNumber(usage.topUsers[0].questions)} câu)</span>}
            </div>
          )}
        </>
      )}
    </section>
  )
}
