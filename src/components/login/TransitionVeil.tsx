import { CSSProperties, useEffect, useState } from 'react'
import LogoMark from '../layout/LogoMark'

/** Shown only after a successful sign-in: a circle opens from the sign-in button while the workspace loads. */
const MESSAGES = [
  'xác thực tài khoản…',
  'thiết lập phiên làm việc bảo mật…',
  'nạp quyền truy cập…',
  'tải danh sách khóa học…',
  'tải khóa học và học viên…',
  'dựng bảng điều khiển…',
]

export default function TransitionVeil({ on, durationMs }: { on: boolean; durationMs: number }) {
  const [index, setIndex] = useState(0)
  useEffect(() => {
    if (!on) { setIndex(0); return }
    // Step through every message once over the wait, stopping on the last one.
    const step = durationMs / MESSAGES.length
    const timer = window.setInterval(() => setIndex(k => Math.min(k + 1, MESSAGES.length - 1)), step)
    return () => clearInterval(timer)
  }, [on, durationMs])

  return (
    <div className={`nl-veil ${on ? 'nl-on' : ''}`} aria-hidden={!on}
      style={{ '--nl-veil-ms': `${durationMs}ms` } as CSSProperties}>
      <div className="nl-msg">
        <div>
          <LogoMark className="nl-veil-mark" size={76} />
          <p role="status" aria-live="polite">Đang mở không gian làm việc</p>
          <span>{MESSAGES[index]}</span>
          <div className="nl-veil-bar" aria-hidden="true"><i /></div>
        </div>
      </div>
    </div>
  )
}
