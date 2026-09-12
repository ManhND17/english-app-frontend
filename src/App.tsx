import { FormEvent, useEffect, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { forgotPassword as requestPasswordReset, login } from './services/authService'
import MessageComponent from './components/MessageComponent'
import DashboardPage from './pages/DashboardPage'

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
    if (window.location.pathname === '/dashboard') {
      window.history.replaceState(null, '', '/')
    }
  }, [])

  useEffect(() => {
    const onSessionExpired = () => setAuthenticated(false)
    window.addEventListener('english-app:session-expired', onSessionExpired)
    return () => window.removeEventListener('english-app:session-expired', onSessionExpired)
  }, [])

  if (authenticated) return <DashboardPage onLogout={() => { localStorage.removeItem('english-app.accessToken'); localStorage.removeItem('english-app.refreshToken'); localStorage.removeItem('english-app.role'); localStorage.removeItem('english-app.fullName'); localStorage.removeItem('english-app.email'); setAuthenticated(false) }} />

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setNotice('')
    setBusy(true)
    try {
      if (remember) {
        localStorage.setItem('english-app.rememberedEmail', email)
      } else {
        localStorage.removeItem('english-app.rememberedEmail')
      }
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
      {/* Cột trái: Khối giới thiệu thương hiệu phong cách DigiWorld */}
      <section className="login-showcase">
        <header className="showcase-header">
          <span className="brand-title">English App</span>
          <span className="brand-subtitle">Enterprise English Learning Platform</span>
        </header>

        <div className="showcase-body">
          <h1 className="showcase-heading">
            Hệ thống quản lý và học tiếng Anh thông minh
          </h1>
          <p className="showcase-desc">
            Xây dựng lộ trình học tập cá nhân hóa, quản lý bài giảng, luyện từ vựng - phát âm và theo dõi tiến độ học tập toàn diện — trên một nền tảng thống nhất.
          </p>

          <ul className="showcase-bullets">
            <li>
              <span className="bullet-dot" />
              <span>Khóa học và lộ trình chuẩn hóa theo khung tham chiếu CEFR</span>
            </li>
            <li>
              <span className="bullet-dot" />
              <span>Ngân hàng từ vựng, phát âm IPA và bài tập tương tác thông minh</span>
            </li>
            <li>
              <span className="bullet-dot" />
              <span>Giao bài tập, kiểm tra và đánh giá năng lực học viên tự động</span>
            </li>
            <li>
              <span className="bullet-dot" />
              <span>Theo dõi tiến độ, thống kê hiệu suất học tập theo thời gian thực</span>
            </li>
          </ul>
        </div>

        <footer className="showcase-footer">
          © English App Enterprise Platform — All rights reserved.
        </footer>
      </section>

      {/* Cột phải: Thẻ Form Đăng nhập màu trắng nổi bật */}
      <section className="login-panel">
        <div className="login-card">
          <h2 className="login-card-title">Đăng nhập</h2>

          <form onSubmit={submit} className="login-form">
            <div className="form-group">
              <label htmlFor="account-input">Tài khoản</label>
              <div className="input-field-wrap">
                <input
                  id="account-input"
                  type="text"
                  required
                  autoComplete="username email"
                  placeholder="Nhập tên đăng nhập"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="password-input">Mật khẩu</label>
              <div className="input-field-wrap">
                <input
                  id="password-input"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  placeholder="Nhập mật khẩu"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  onClick={() => setShowPassword(v => !v)}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div className="login-actions-row">
              <label className="remember-checkbox-label">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={e => setRemember(e.target.checked)}
                />
                <span>Ghi nhớ đăng nhập</span>
              </label>

              <button
                type="button"
                className="forgot-password-link"
                onClick={forgotPassword}
              >
                Quên mật khẩu?
              </button>
            </div>

            {error && <MessageComponent type="error" message={error} />}
            {notice && <MessageComponent type="success" message={notice} />}

            <button
              type="submit"
              className="login-primary-btn"
              disabled={busy}
            >
              {busy ? 'Đang đăng nhập...' : 'Đăng nhập'}
            </button>
          </form>
        </div>
      </section>
    </main>
  )
}
