import { ClipboardEvent, FormEvent, KeyboardEvent, useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Eye, EyeOff, Lock, Mail } from 'lucide-react'
import LogoMark from '../layout/LogoMark'
import { ApiError } from '../../lib/api'
import { forgotPassword, resetPassword, verifyResetOtp } from '../../services/authService'

const OTP_LENGTH = 6
/** Matches auth.password-reset.resend-cooldown on the server; the server's retryAfterSeconds wins when it answers. */
const RESEND_SECONDS = 60
/** Same rule as the backend's ResetPasswordRequest. */
/** Backend ErrorCode.INVALID_RESET_LINK. */
const RESET_SESSION_EXPIRED = 1006
const PASSWORD_RULE = /^(?=.*[0-9])(?=.*[a-z])(?=.*[A-Z])(?=.*[@#$%^&+=!])(?=\S+$).{8,72}$/

type Step = 'email' | 'otp' | 'password'

export interface ForgotPasswordCardProps {
  defaultEmail?: string
  /** Back to sign-in; `email` is set after a successful reset so the sign-in form can be filled. */
  onClose: (email?: string) => void
}

const messageOf = (err: unknown, fallback: string) => err instanceof Error ? err.message : fallback

/** Seconds to wait from a 429 answer (`data.retryAfterSeconds`), if any. */
const retryAfterOf = (err: unknown) => {
  if (!(err instanceof ApiError)) return undefined
  const seconds = (err.data as { retryAfterSeconds?: number } | undefined)?.retryAfterSeconds
  return typeof seconds === 'number' ? seconds : undefined
}

/**
 * Forgot password in place of the sign-in card: email → 6-digit code from the email → new password.
 * Same three API calls as the mobile app.
 */
export default function ForgotPasswordCard({ defaultEmail = '', onClose }: ForgotPasswordCardProps) {
  const [step, setStep] = useState<Step>('email')
  const [email, setEmail] = useState(defaultEmail)
  const [digits, setDigits] = useState<string[]>(() => Array(OTP_LENGTH).fill(''))
  const [resetToken, setResetToken] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [cooldown, setCooldown] = useState(0)
  const boxes = useRef<Array<HTMLInputElement | null>>([])

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = window.setTimeout(() => setCooldown(value => value - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [cooldown])

  useEffect(() => {
    if (step === 'otp') boxes.current[0]?.focus()
  }, [step])

  const otp = digits.join('')

  async function sendCode(event?: FormEvent) {
    event?.preventDefault()
    const target = email.trim()
    if (!target) { setError('Chưa nhập email.'); return }
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await forgotPassword(target)
      setDigits(Array(OTP_LENGTH).fill(''))
      setStep('otp')
      setCooldown(RESEND_SECONDS)
      setNotice(`Nếu ${target} đã đăng ký, mã 6 số đã được gửi tới email đó. Hãy kiểm tra cả thư rác.`)
    } catch (err) {
      const wait = retryAfterOf(err)
      if (wait) {
        setCooldown(wait)
        // A code was sent a moment ago: let the user type it instead of waiting on the email step.
        if (step === 'email') setStep('otp')
      }
      setError(messageOf(err, 'Không thể gửi mã. Vui lòng thử lại.'))
    } finally {
      setBusy(false)
    }
  }

  async function checkCode(event: FormEvent) {
    event.preventDefault()
    if (otp.length !== OTP_LENGTH) { setError('Nhập đủ 6 chữ số của mã.'); return }
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const result = await verifyResetOtp(email.trim(), otp)
      setResetToken(result.resetToken)
      setStep('password')
    } catch (err) {
      setError(messageOf(err, 'Mã không đúng.'))
      setDigits(Array(OTP_LENGTH).fill(''))
      boxes.current[0]?.focus()
    } finally {
      setBusy(false)
    }
  }

  async function savePassword(event: FormEvent) {
    event.preventDefault()
    if (!PASSWORD_RULE.test(password)) {
      setError('Mật khẩu phải từ 8-72 ký tự, không có khoảng trắng, gồm chữ hoa, chữ thường, số và ký tự đặc biệt (@#$%^&+=!).')
      return
    }
    if (password !== confirm) { setError('Mật khẩu nhập lại không khớp.'); return }
    setBusy(true)
    setError('')
    try {
      await resetPassword(resetToken, password)
      onClose(email.trim())
    } catch (err) {
      setError(messageOf(err, 'Không thể đặt lại mật khẩu.'))
      // INVALID_RESET_LINK: the 10 minutes after the code are over, so start again.
      if (err instanceof ApiError && err.code === RESET_SESSION_EXPIRED) setStep('email')
    } finally {
      setBusy(false)
    }
  }

  function typeDigit(index: number, value: string) {
    const digit = value.replace(/\D/g, '').slice(-1)
    setDigits(current => current.map((old, i) => (i === index ? digit : old)))
    if (digit && index < OTP_LENGTH - 1) boxes.current[index + 1]?.focus()
  }

  function onBoxKey(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Backspace' && !digits[index] && index > 0) boxes.current[index - 1]?.focus()
    if (event.key === 'ArrowLeft' && index > 0) boxes.current[index - 1]?.focus()
    if (event.key === 'ArrowRight' && index < OTP_LENGTH - 1) boxes.current[index + 1]?.focus()
  }

  function pasteCode(event: ClipboardEvent<HTMLInputElement>) {
    const pasted = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH)
    if (!pasted) return
    event.preventDefault()
    setDigits(Array.from({ length: OTP_LENGTH }, (_, i) => pasted[i] ?? ''))
    boxes.current[Math.min(pasted.length, OTP_LENGTH - 1)]?.focus()
  }

  const titles: Record<Step, [string, string]> = {
    email: ['Quên mật khẩu', 'Nhập email tài khoản, chúng tôi sẽ gửi mã xác minh 6 số.'],
    otp: ['Nhập mã xác minh', `Mã 6 số đã gửi tới ${email.trim()}. Mã có hiệu lực trong 10 phút.`],
    password: ['Đặt mật khẩu mới', 'Đặt xong, các thiết bị đang đăng nhập bằng mật khẩu cũ sẽ bị đăng xuất.'],
  }

  return (
    <section className="nl-right">
      <form className="nl-card" noValidate
        onSubmit={step === 'email' ? sendCode : step === 'otp' ? checkCode : savePassword}>
        <div className="nl-card-brand">
          <LogoMark className="nl-brand-mark nl-brand-mark--sm" size={42} />
          <h2>Nex<b>Lingo</b></h2>
        </div>
        <button type="button" className="nl-link nl-back" onClick={() => onClose()} disabled={busy}>
          <ArrowLeft size={14} aria-hidden="true" /> Quay lại đăng nhập
        </button>
        <p className="nl-greet">{titles[step][0]}</p>
        <p className="nl-sub">{titles[step][1]}</p>

        {error && <div className="nl-alert" role="alert">{error}</div>}
        {notice && !error && <div className="nl-alert nl-alert--ok" role="status">{notice}</div>}

        {step === 'email' && (
          <div className="nl-fg">
            <label htmlFor="nl-forgot-email">Email</label>
            <div className="nl-inp">
              <Mail aria-hidden="true" />
              <input id="nl-forgot-email" type="email" placeholder="ten@email.com" autoComplete="username email"
                value={email} onChange={event => setEmail(event.target.value)} disabled={busy} autoFocus />
            </div>
          </div>
        )}

        {step === 'otp' && (
          <>
            <div className="nl-otp" role="group" aria-label="Mã xác minh 6 số">
              {digits.map((digit, index) => (
                <input key={index} ref={element => { boxes.current[index] = element }}
                  inputMode="numeric" autoComplete={index === 0 ? 'one-time-code' : 'off'} maxLength={1}
                  aria-label={`Chữ số ${index + 1}`} value={digit} disabled={busy}
                  onChange={event => typeDigit(index, event.target.value)}
                  onKeyDown={event => onBoxKey(index, event)} onPaste={pasteCode}
                  onFocus={event => event.target.select()} />
              ))}
            </div>
            <p className="nl-resend">
              Chưa nhận được mã?{' '}
              {cooldown > 0
                ? <span>Gửi lại sau {cooldown}s</span>
                : <button type="button" className="nl-link" onClick={() => void sendCode()} disabled={busy}>Gửi lại mã</button>}
              {' · '}
              <button type="button" className="nl-link" onClick={() => { setStep('email'); setError(''); setNotice('') }}
                disabled={busy}>Đổi email</button>
            </p>
          </>
        )}

        {step === 'password' && (
          <>
            <div className="nl-fg">
              <label htmlFor="nl-new-password">Mật khẩu mới</label>
              <div className="nl-inp">
                <Lock aria-hidden="true" />
                <input id="nl-new-password" type={showPassword ? 'text' : 'password'} autoComplete="new-password"
                  placeholder="Mật khẩu mới" value={password} onChange={event => setPassword(event.target.value)}
                  disabled={busy} autoFocus />
                <button type="button" className="nl-eye" onClick={() => setShowPassword(value => !value)}
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}>
                  {showPassword ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
                </button>
              </div>
            </div>
            <div className="nl-fg">
              <label htmlFor="nl-confirm-password">Nhập lại mật khẩu mới</label>
              <div className="nl-inp">
                <Lock aria-hidden="true" />
                <input id="nl-confirm-password" type={showPassword ? 'text' : 'password'} autoComplete="new-password"
                  placeholder="Nhập lại mật khẩu" value={confirm} onChange={event => setConfirm(event.target.value)}
                  disabled={busy} />
              </div>
              <p className="nl-hint">8-72 ký tự, gồm chữ hoa, chữ thường, số và ký tự đặc biệt (@#$%^&amp;+=!).</p>
            </div>
          </>
        )}

        <button type="submit" className={`nl-sbm ${busy ? 'nl-load' : ''}`} disabled={busy}>
          <span className="nl-lb">
            {busy
              ? <><span className="nl-ring" aria-hidden="true" /> Đang xử lý…</>
              : <>{step === 'email' ? 'Gửi mã xác minh' : step === 'otp' ? 'Xác minh mã' : 'Đặt lại mật khẩu'}
                <ArrowRight aria-hidden="true" /></>}
          </span>
        </button>
      </form>
    </section>
  )
}
