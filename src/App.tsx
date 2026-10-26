import { useEffect, useState } from 'react'
import { forgotPassword as requestPasswordReset, hasWebSession, login } from './services/authService'
import BrandPanel from './components/login/BrandPanel'
import LoginForm from './components/login/LoginForm'
import TransitionVeil from './components/login/TransitionVeil'
import DashboardPage from './pages/DashboardPage'

const REMEMBERED_EMAIL = 'english-app.rememberedEmail'
/** How long the post-login veil stays before the dashboard shows; the progress bar and messages follow it. */
const VEIL_MS = 4000

const readRemembered = () => {
  try { return localStorage.getItem(REMEMBERED_EMAIL) || '' } catch { return '' }
}

export default function App() {
  const [authenticated, setAuthenticated] = useState(hasWebSession)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [veil, setVeil] = useState(false)

  useEffect(() => {
    const onSessionExpired = () => setAuthenticated(false)
    window.addEventListener('english-app:session-expired', onSessionExpired)
    return () => window.removeEventListener('english-app:session-expired', onSessionExpired)
  }, [])

  if (authenticated) {
    return <DashboardPage onLogout={() => {
      localStorage.removeItem('english-app.accessToken')
      localStorage.removeItem('english-app.refreshToken')
      localStorage.removeItem('english-app.role')
      localStorage.removeItem('english-app.fullName')
      localStorage.removeItem('english-app.email')
      setBusy(false)
      setVeil(false)
      setError('')
      setNotice('')
      setAuthenticated(false)
    }} />
  }

  async function submit(email: string, password: string, remember: boolean) {
    setError('')
    setNotice('')
    setBusy(true)
    try {
      await login(email, password)
      try {
        if (remember) localStorage.setItem(REMEMBERED_EMAIL, email)
        else localStorage.removeItem(REMEMBERED_EMAIL)
      } catch { /* storage blocked: signing in still goes on */ }
      // Only after the server accepted the account: a failed sign-in shows its error, never the veil.
      setVeil(true)
      window.setTimeout(() => {
        setAuthenticated(true)
        setBusy(false)
      }, VEIL_MS)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng nhập thất bại')
      setBusy(false)
    }
  }

  async function forgotPassword(email: string) {
    if (!email) {
      setNotice('')
      setError('Nhập email trước, rồi bấm "Quên mật khẩu?".')
      return
    }
    setError('')
    setNotice('')
    setBusy(true)
    try {
      await requestPasswordReset(email)
      setNotice('Nếu email đã đăng ký, hướng dẫn đặt lại mật khẩu đã được gửi. Hãy kiểm tra hộp thư (cả thư rác).')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể gửi email khôi phục')
    } finally {
      setBusy(false)
    }
  }

  const remembered = readRemembered()
  return (
    <>
      <main className="nl-stage">
        <BrandPanel />
        <LoginForm onSubmit={submit} onForgotPassword={forgotPassword} error={error} notice={notice}
          loading={busy} defaultEmail={remembered} defaultRemember={Boolean(remembered)} />
      </main>
      <TransitionVeil on={veil} durationMs={VEIL_MS} />
    </>
  )
}
