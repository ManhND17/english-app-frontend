import { FormEvent, useEffect, useState } from 'react'
import { AlertCircle, CheckCircle, Key, Lock, RefreshCw, Save, Shield, User, UserCheck } from 'lucide-react'
import Button from '../components/common/Button'
import NoticeBanner from '../components/common/NoticeBanner'
import { userService } from '../services/userService'
import { changePassword } from '../services/authService'
import type { Role, UserProfile } from '../types'
import { optimizedImageUrl } from '../utils/image'

interface ProfilePageProps {
  onProfileUpdated?: (updated: UserProfile) => void
}

export default function ProfilePage({ onProfileUpdated }: ProfilePageProps) {
  const [tab, setTab] = useState<'info' | 'password'>('info')
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)

  // Form Profile state
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [avatarUrl, setAvatarUrl] = useState('')
  const [savingProfile, setSavingProfile] = useState(false)
  const [profileSuccess, setProfileSuccess] = useState('')
  const [profileError, setProfileError] = useState('')

  // Form Đổi mật khẩu state
  const [oldPassword, setOldPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [savingPassword, setSavingPassword] = useState(false)
  const [passwordSuccess, setPasswordSuccess] = useState('')
  const [passwordError, setPasswordError] = useState('')

  useEffect(() => {
    loadProfile()
  }, [])

  async function loadProfile() {
    setLoading(true)
    setProfileError('')
    try {
      const data = await userService.getProfile()
      setProfile(data)
      setFullName(data.fullName || '')
      setPhone(data.phone || '')
      setAvatarUrl(data.avatarUrl || '')
    } catch {
      // Fallback từ localStorage nếu backend chưa khởi chạy hoặc demo mode
      const storedRole = (localStorage.getItem('english-app.role') || 'ADMIN') as Role
      const storedName = localStorage.getItem('english-app.fullName') || (storedRole === 'ADMIN' ? 'Quản trị viên' : 'Giáo viên')
      const storedEmail = localStorage.getItem('english-app.email') || 'admin@englishapp.com'

      const fallbackProfile: UserProfile = {
        id: 1,
        email: storedEmail,
        fullName: storedName,
        phone: '0987654321',
        role: storedRole,
        avatarUrl: null,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }
      setProfile(fallbackProfile)
      setFullName(fallbackProfile.fullName)
      setPhone(fallbackProfile.phone || '')
      setAvatarUrl('')
    } finally {
      setLoading(false)
    }
  }

  async function handleUpdateProfile(e: FormEvent) {
    e.preventDefault()
    setProfileError('')
    setProfileSuccess('')

    if (!fullName.trim()) {
      setProfileError('Họ và tên không được để trống')
      return
    }

    setSavingProfile(true)
    try {
      const updated = await userService.updateProfile({
        fullName: fullName.trim(),
        phone: phone.trim() || undefined,
        avatarUrl: avatarUrl.trim() || undefined,
      })
      setProfile(updated)
      localStorage.setItem('english-app.fullName', updated.fullName)
      setProfileSuccess('Cập nhật hồ sơ cá nhân thành công!')
      onProfileUpdated?.(updated)
    } catch (err) {
      // Nếu chưa có backend thật, cập nhật mock local để phản hồi mượt mà
      if (profile) {
        const updatedLocal = { ...profile, fullName: fullName.trim(), phone: phone.trim(), avatarUrl: avatarUrl.trim() || null }
        setProfile(updatedLocal)
        localStorage.setItem('english-app.fullName', updatedLocal.fullName)
        setProfileSuccess('Đã lưu thông tin hồ sơ (Local)')
        onProfileUpdated?.(updatedLocal)
      } else {
        setProfileError(err instanceof Error ? err.message : 'Không thể cập nhật hồ sơ')
      }
    } finally {
      setSavingProfile(false)
    }
  }

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault()
    setPasswordError('')
    setPasswordSuccess('')

    if (!oldPassword) {
      setPasswordError('Vui lòng nhập mật khẩu hiện tại')
      return
    }
    if (newPassword.length < 8) {
      setPasswordError('Mật khẩu mới phải có ít nhất 8 ký tự')
      return
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('Mật khẩu xác nhận không khớp với mật khẩu mới')
      return
    }

    // Backend regex: ít nhất 1 chữ hoa, 1 chữ thường, 1 số, 1 ký tự đặc biệt
    const passwordPattern = /^(?=.*[0-9])(?=.*[a-z])(?=.*[A-Z])(?=.*[@#$%^&+=!])(?=\S+$).{8,72}$/
    if (!passwordPattern.test(newPassword)) {
      setPasswordError('Mật khẩu phải chứa ít nhất 1 chữ hoa, 1 chữ thường, 1 số và 1 ký tự đặc biệt (@#$%^&+=!)')
      return
    }

    setSavingPassword(true)
    try {
      await changePassword({
        oldPassword,
        newPassword,
        confirmPassword,
      })
      setPasswordSuccess('Đổi mật khẩu thành công! Hãy ghi nhớ mật khẩu mới.')
      setOldPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : 'Đổi mật khẩu thất bại. Vui lòng kiểm tra lại mật khẩu cũ.')
    } finally {
      setSavingPassword(false)
    }
  }

  if (loading) {
    return (
      <div className="profile-container">
        <div className="profile-panel">
          <p>Đang tải thông tin hồ sơ...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="profile-container">
      {/* Header Profile Card */}
      <div className="profile-header-card">
        <div className="profile-avatar-group">
          <div className="profile-avatar-box">
            {avatarUrl ? (
              <img src={optimizedImageUrl(avatarUrl, 'card')} alt="Avatar" className="profile-avatar-img" decoding="async" />
            ) : (
              fullName.charAt(0).toUpperCase() || <User size={36} />
            )}
          </div>
          <div className="profile-header-details">
            <h2>{profile?.fullName || 'Người dùng'}</h2>
            <div className="profile-meta-badges">
              <span className="profile-role-badge">
                <Shield size={12} />
                {profile?.role === 'ADMIN' ? 'Quản trị viên' : profile?.role === 'TEACHER' ? 'Giáo viên' : 'Học viên'}
              </span>
              <span className="profile-email-badge">{profile?.email}</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          className="btn-secondary"
          onClick={loadProfile}
          title="Tải lại dữ liệu"
        >
          <RefreshCw size={14} />
          <span>Tải lại</span>
        </button>
      </div>

      {/* Tabs Switcher */}
      <div className="profile-tabs-nav">
        <button
          type="button"
          className={`profile-tab-btn ${tab === 'info' ? 'active' : ''}`}
          onClick={() => setTab('info')}
        >
          <UserCheck size={16} />
          <span>Thông tin tài khoản</span>
        </button>
        <button
          type="button"
          className={`profile-tab-btn ${tab === 'password' ? 'active' : ''}`}
          onClick={() => setTab('password')}
        >
          <Key size={16} />
          <span>Bảo mật & Đổi mật khẩu</span>
        </button>
      </div>

      {/* Tab 1: Cập nhật thông tin */}
      {tab === 'info' && (
        <div className="profile-panel">
          <div className="profile-panel-header">
            <h3>Hồ sơ cá nhân</h3>
            <p>Quản lý thông tin định danh và liên lạc của bạn trong hệ thống quản trị.</p>
          </div>

          <NoticeBanner
            type="success"
            message={profileSuccess}
            onDismiss={() => setProfileSuccess('')}
            className="profile-feedback-box"
          />
          <NoticeBanner
            type="error"
            message={profileError}
            onDismiss={() => setProfileError('')}
            className="profile-feedback-box"
          />

          <form onSubmit={handleUpdateProfile}>
            <div className="profile-form-grid">
              <div className="profile-form-group">
                <label className="profile-form-label">Email đăng nhập</label>
                <input
                  type="email"
                  className="profile-form-input"
                  value={profile?.email || ''}
                  disabled
                />
                <span className="profile-form-hint">Email dùng làm tên tài khoản và không thể tự ý thay đổi.</span>
              </div>

              <div className="profile-form-group">
                <label className="profile-form-label">Vai trò trong hệ thống</label>
                <input
                  type="text"
                  className="profile-form-input"
                  value={profile?.role === 'ADMIN' ? 'Quản trị viên (ADMIN)' : 'Giáo viên (TEACHER)'}
                  disabled
                />
                <span className="profile-form-hint">Phân quyền được cấp bởi quản trị viên cấp cao.</span>
              </div>

              <div className="profile-form-group">
                <label className="profile-form-label">Họ và tên hiển thị *</label>
                <input
                  type="text"
                  className="profile-form-input"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ví dụ: Nguyễn Văn A"
                  required
                />
              </div>

              <div className="profile-form-group">
                <label className="profile-form-label">Số điện thoại liên hệ</label>
                <input
                  type="tel"
                  className="profile-form-input"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Ví dụ: 0912345678"
                />
              </div>

              <div className="profile-form-group full-width">
                <label className="profile-form-label">Đường dẫn ảnh đại diện (Avatar URL)</label>
                <input
                  type="url"
                  className="profile-form-input"
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  placeholder="https://example.com/avatar.jpg"
                />
                <span className="profile-form-hint">Dán URL ảnh đại diện công khai hoặc để trống để dùng avatar chữ cái.</span>
              </div>
            </div>

            <div className="profile-form-actions">
              <Button
                type="submit"
                variant="primary"
                loading={savingProfile}
                loadingText="Đang lưu..."
                icon={<Save size={16} />}
              >
                Lưu thay đổi
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Tab 2: Đổi mật khẩu */}
      {tab === 'password' && (
        <div className="profile-panel">
          <div className="profile-panel-header">
            <h3>Đổi mật khẩu tài khoản</h3>
            <p>Để đảm bảo an toàn, vui lòng đặt mật khẩu mạnh kết hợp chữ hoa, chữ thường, chữ số và ký tự đặc biệt.</p>
          </div>

          <NoticeBanner
            type="success"
            message={passwordSuccess}
            onDismiss={() => setPasswordSuccess('')}
            className="profile-feedback-box"
          />
          <NoticeBanner
            type="error"
            message={passwordError}
            onDismiss={() => setPasswordError('')}
            className="profile-feedback-box"
          />

          <form onSubmit={handleChangePassword}>
            <div className="profile-form-grid">
              <div className="profile-form-group full-width">
                <label className="profile-form-label">Mật khẩu hiện tại *</label>
                <input
                  type="password"
                  className="profile-form-input"
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  placeholder="Nhập mật khẩu bạn đang sử dụng"
                  required
                />
              </div>

              <div className="profile-form-group">
                <label className="profile-form-label">Mật khẩu mới *</label>
                <input
                  type="password"
                  className="profile-form-input"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Tối thiểu 8 ký tự"
                  required
                />
                <span className="profile-form-hint">Cần có chữ HOA, chữ thường, chữ số và ký tự (@#$%^&+=!)</span>
              </div>

              <div className="profile-form-group">
                <label className="profile-form-label">Xác nhận mật khẩu mới *</label>
                <input
                  type="password"
                  className="profile-form-input"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Nhập lại mật khẩu mới"
                  required
                />
              </div>
            </div>

            <div className="profile-form-actions">
              <Button
                type="submit"
                variant="primary"
                loading={savingPassword}
                loadingText="Đang cập nhật..."
                icon={<Lock size={16} />}
              >
                Cập nhật mật khẩu
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
