import { FormEvent, KeyboardEvent, useState } from 'react'
import { ArrowRight, Eye, EyeOff, Lock, Mail, TriangleAlert } from 'lucide-react'
import LogoMark from '../layout/LogoMark'

/** Greeting by the user's clock: morning until 11, lunch 11–13, afternoon until 18, then evening. */
const greeting = (at = new Date()) => {
  const h = at.getHours()
  if (h >= 5 && h < 11) return 'Chào buổi sáng'
  if (h >= 11 && h < 13) return 'Chào buổi trưa'
  if (h >= 13 && h < 18) return 'Chào buổi chiều'
  return 'Chào buổi tối'
}

export interface LoginFormProps {
  onSubmit: (email: string, password: string, remember: boolean) => void | Promise<void>
  onForgotPassword: (email: string) => void | Promise<void>
  error?: string
  notice?: string
  loading?: boolean
  defaultEmail?: string
  defaultRemember?: boolean
}

/** Right half: the sign-in card. It only collects input; the page decides what happens next. */
export default function LoginForm({
  onSubmit, onForgotPassword, error, notice, loading = false, defaultEmail = '', defaultRemember = false,
}: LoginFormProps) {
  const [email, setEmail] = useState(defaultEmail)
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(defaultRemember)
  const [capsLock, setCapsLock] = useState(false)
  /** Field errors appear only after a submit, not while the user is still typing. */
  const [touched, setTouched] = useState(false)

  const missingEmail = touched && !email.trim()
  const missingPassword = touched && !password

  const submit = (event: FormEvent) => {
    event.preventDefault()
    setTouched(true)
    if (!email.trim() || !password) return
    void onSubmit(email.trim(), password, remember)
  }

  const trackCapsLock = (event: KeyboardEvent<HTMLInputElement>) => {
    try { setCapsLock(event.getModifierState('CapsLock')) } catch { /* not supported: no warning */ }
  }

  return (
    <section className="nl-right">
      <form className="nl-card" onSubmit={submit} noValidate>
        <div className="nl-card-brand">
          <LogoMark className="nl-brand-mark nl-brand-mark--sm" size={42} />
          <h2>Nex<b>Lingo</b></h2>
        </div>
        <p className="nl-greet">{greeting()}</p>
        <p className="nl-sub">Đăng nhập để quản lý khóa học, nội dung và học viên.</p>

        {error && <div className="nl-alert" role="alert">{error}</div>}
        {notice && <div className="nl-alert nl-alert--ok" role="status">{notice}</div>}

        <div className="nl-fg">
          <label htmlFor="nl-email">Email</label>
          <div className={`nl-inp ${missingEmail ? 'nl-bad' : ''}`}>
            <Mail aria-hidden="true" />
            <input id="nl-email" type="email" placeholder="ten@email.com" autoComplete="username email" value={email}
              onChange={event => setEmail(event.target.value)} disabled={loading}
              aria-invalid={missingEmail || undefined} aria-describedby={missingEmail ? 'nl-email-err' : undefined} />
          </div>
          {missingEmail && <p className="nl-err" id="nl-email-err">Chưa nhập email.</p>}
        </div>

        <div className="nl-fg">
          <label htmlFor="nl-password">Mật khẩu</label>
          <div className={`nl-inp ${missingPassword ? 'nl-bad' : ''}`}>
            <Lock aria-hidden="true" />
            <input id="nl-password" type={showPassword ? 'text' : 'password'} placeholder="Mật khẩu"
              autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)}
              onKeyUp={trackCapsLock} onKeyDown={trackCapsLock} onBlur={() => setCapsLock(false)} disabled={loading}
              aria-invalid={missingPassword || undefined}
              aria-describedby={missingPassword ? 'nl-password-err' : (capsLock ? 'nl-caps' : undefined)} />
            <button type="button" className="nl-eye" onClick={() => setShowPassword(value => !value)}
              aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} title={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}>
              {showPassword ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
            </button>
          </div>
          {missingPassword && <p className="nl-err" id="nl-password-err">Chưa nhập mật khẩu.</p>}
          {!missingPassword && capsLock && (
            <p className="nl-caps" id="nl-caps"><TriangleAlert size={13} aria-hidden="true" /> Caps Lock đang bật.</p>
          )}
        </div>

        <div className="nl-rowx">
          <label>
            <input type="checkbox" checked={remember} onChange={event => setRemember(event.target.checked)} disabled={loading} />
            Ghi nhớ đăng nhập
          </label>
          <button type="button" className="nl-link" disabled={loading} onClick={() => void onForgotPassword(email.trim())}>
            Quên mật khẩu?
          </button>
        </div>

        <button type="submit" className={`nl-sbm ${loading ? 'nl-load' : ''}`} disabled={loading}>
          <span className="nl-lb">
            {loading
              ? <><span className="nl-ring" aria-hidden="true" /> Đang xác thực…</>
              : <>Đăng nhập <ArrowRight aria-hidden="true" /></>}
          </span>
        </button>

        <div className="nl-note">
          Chưa có tài khoản? <b>Liên hệ quản trị hệ thống.</b>
        </div>
      </form>
    </section>
  )
}
