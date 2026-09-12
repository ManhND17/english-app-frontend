import { FormEvent, useEffect, useState } from 'react'
import { BarChart3, BookOpen, Eye, EyeOff, GraduationCap } from 'lucide-react'
import { forgotPassword as requestPasswordReset, login } from './services/authService'
import MessageComponent from './components/MessageComponent'
import DashboardPage from './pages/DashboardPage'

const features = [
  { icon: GraduationCap, title: 'Lộ trình chuẩn CEFR', description: 'Cá nhân hóa theo trình độ và mục tiêu học tập.' },
  { icon: BookOpen, title: 'Luyện tập tương tác', description: 'Từ vựng, IPA, phát âm và bài tập thông minh.' },
  { icon: BarChart3, title: 'Theo dõi tiến độ', description: 'Dashboard và thống kê hiệu suất theo thời gian.' },
]

export default function App() {
  const [authenticated, setAuthenticated] = useState(Boolean(localStorage.getItem('english-app.accessToken')))
  const [email, setEmail] = useState(localStorage.getItem('english-app.rememberedEmail') || '')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(Boolean(localStorage.getItem('english-app.rememberedEmail')))
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (window.location.pathname === '/dashboard') window.history.replaceState(null, '', '/')
  }, [])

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
      setAuthenticated(false)
    }} />
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setNotice('')
    setBusy(true)
    try {
      if (remember) localStorage.setItem('english-app.rememberedEmail', email)
      else localStorage.removeItem('english-app.rememberedEmail')
      await login(email, password)
      setAuthenticated(true)
      window.location.href = '/'
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng nhập thất bại')
    } finally {
      setBusy(false)
    }
  }

  async function forgotPassword() {
    if (!email) {
      setError('Vui lòng nhập tên đăng nhập hoặc email trước')
      return
    }
    setError('')
    setNotice('')
    setBusy(true)
    try {
      await requestPasswordReset(email)
      setNotice('Nếu email tồn tại, hướng dẫn đặt lại mật khẩu đã được gửi.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể gửi email khôi phục')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="login-page">
      <section className="login-showcase" aria-labelledby="hero-title">
        <div className="showcase-orb showcase-orb--top" />
        <div className="showcase-orb showcase-orb--bottom" />
        <div className="showcase-grid" />

        <header className="showcase-header">
          <div className="brand-lockup">
            <span className="brand-mark" aria-hidden="true"><BookOpen size={18} /></span>
            <span className="brand-title">English App</span>
          </div>
          <span className="brand-subtitle">Enterprise English Learning Platform</span>
        </header>

        <div className="showcase-body">
          <p className="showcase-eyebrow">SMART ENGLISH LEARNING</p>
          <h1 id="hero-title" className="showcase-heading">
            Nâng tầm năng lực<br />tiếng Anh trên một<br /><span>nền tảng duy nhất.</span>
          </h1>
          <p className="showcase-desc">Xây dựng lộ trình cá nhân hóa, luyện từ vựng – phát âm, quản lý bài học và theo dõi tiến độ trên một nền tảng thống nhất.</p>

          <div className="feature-grid">
            {features.map(({ icon: Icon, title, description }, index) => (
              <article className={`feature-card feature-card--${index + 1}`} key={title}>
                <span className="feature-icon"><Icon size={19} strokeWidth={1.8} /></span>
                <div><h2>{title}</h2><p>{description}</p></div>
              </article>
            ))}
          </div>
        </div>

        <div className="showcase-bottom">
          <div className="showcase-proof" aria-label="Nền tảng hỗ trợ CEFR A1 đến C2, học thông minh và theo dõi tiến độ">
            <span>CEFR A1–C2</span><i /> <span>Smart Learning</span><i /> <span>Progress Tracking</span>
          </div>
        </div>
      </section>

      <section className="login-panel" aria-labelledby="login-title">
        <div className="login-card">
          <div className="login-card-heading">
            <p className="login-kicker">ENGLISH APP</p>
            <h2 id="login-title" className="login-card-title">Chào mừng trở lại</h2>
            <p>Đăng nhập để tiếp tục hành trình học tập của bạn.</p>
          </div>

          <form onSubmit={submit} className="login-form">
            <div className="form-group">
              <label htmlFor="account-input">Tài khoản</label>
              <div className="input-field-wrap"><input id="account-input" type="text" required autoComplete="username email" placeholder="Nhập tên đăng nhập hoặc email" value={email} onChange={e => setEmail(e.target.value)} /></div>
            </div>

            <div className="form-group">
              <label htmlFor="password-input">Mật khẩu</label>
              <div className="input-field-wrap">
                <input id="password-input" type={showPassword ? 'text' : 'password'} required autoComplete="current-password" placeholder="Nhập mật khẩu" value={password} onChange={e => setPassword(e.target.value)} />
                <button type="button" className="password-toggle-btn" aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} onClick={() => setShowPassword(value => !value)}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button>
              </div>
            </div>

            <div className="login-actions-row">
              <label className="remember-checkbox-label"><input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} /><span>Ghi nhớ đăng nhập</span></label>
              <button type="button" className="forgot-password-link" onClick={forgotPassword}>Quên mật khẩu?</button>
            </div>

            {error && <MessageComponent type="error" message={error} />}
            {notice && <MessageComponent type="success" message={notice} />}
            <button type="submit" className="login-primary-btn" disabled={busy}>{busy ? 'Đang đăng nhập...' : 'Đăng nhập'}</button>
          </form>
        </div>
      </section>
    </main>
  )
}
