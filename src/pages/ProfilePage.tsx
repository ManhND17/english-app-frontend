import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react'
import { CalendarDays, Clock, Eye, EyeOff, ImageUp, Key, Lock, Mail, Phone, RefreshCw, Save, Shield, Trash2, UserCheck } from 'lucide-react'
import Button from '../components/common/Button'
import NoticeBanner from '../components/common/NoticeBanner'
import { uploadService } from '../services/uploadService'
import { userService } from '../services/userService'
import { changePassword } from '../services/authService'
import type { UserProfile } from '../types'
import { formatDate } from '../utils/format'
import { optimizedImageUrl } from '../utils/image'

interface ProfilePageProps {
  onProfileUpdated?: (updated: UserProfile) => void
}

const MAX_AVATAR_BYTES = 5 * 1024 * 1024

/** Password input with an eye button that shows / hides what was typed. */
function PasswordInput({ id, value, onChange, placeholder, autoComplete }: {
  id: string
  value: string
  onChange: (value: string) => void
  placeholder: string
  autoComplete: string
}) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="profile-password">
      <input id={id} type={visible ? 'text' : 'password'} className="cf-input" value={value} onChange={event => onChange(event.target.value)}
        placeholder={placeholder} autoComplete={autoComplete} required />
      <button type="button" className="profile-password-toggle" aria-label={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
        title={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} onClick={() => setVisible(current => !current)}>
        {visible ? <EyeOff size={17} /> : <Eye size={17} />}
      </button>
    </div>
  )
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
  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  const avatarInput = useRef<HTMLInputElement>(null)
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
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Không tải được thông tin cá nhân.')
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
      setProfileSuccess('Đã cập nhật thông tin cá nhân.')
      onProfileUpdated?.(updated)
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Không thể cập nhật thông tin cá nhân')
    } finally {
      setSavingProfile(false)
    }
  }

  /** Uploads the picked image (the backend takes images up to 5 MB); the URL is saved with "Lưu thay đổi". */
  async function handleAvatarPicked(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setProfileError('')
    setProfileSuccess('')
    if (!file.type.startsWith('image/')) {
      setProfileError('Vui lòng chọn file ảnh (JPG, PNG, WebP…).')
      return
    }
    if (file.size > MAX_AVATAR_BYTES) {
      setProfileError('Ảnh tối đa 5 MB.')
      return
    }
    setUploadingAvatar(true)
    try {
      setAvatarUrl((await uploadService.image(file)).url)
      setProfileSuccess('Đã tải ảnh lên. Bấm "Lưu thay đổi" để dùng làm ảnh đại diện.')
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Không tải được ảnh lên.')
    } finally {
      setUploadingAvatar(false)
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
      setPasswordSuccess('Đổi mật khẩu thành công! Các thiết bị khác đã bị đăng xuất.')
      setOldPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : 'Đổi mật khẩu thất bại. Vui lòng kiểm tra lại mật khẩu cũ.')
    } finally {
      setSavingPassword(false)
    }
  }

  const roleLabel = profile?.role === 'ADMIN' ? 'Quản trị viên' : profile?.role === 'TEACHER' ? 'Giáo viên' : 'Học viên'
  const initials = (profile?.fullName || fullName || '?').trim().split(/\s+/).slice(-2).map(word => word.charAt(0)).join('').toUpperCase()

  if (loading) {
    return <div className="cf-page cf-page--wide sd-page"><div className="cc-loading">Đang tải thông tin cá nhân…</div></div>
  }

  return (
    <div className="cf-page cf-page--wide sd-page">
      <section className="cm-hero sd-hero">
        <div className="sd-hero-top">
          {profile?.avatarUrl
            ? <img className="sd-avatar-img" src={optimizedImageUrl(profile.avatarUrl, 'card')} alt="" decoding="async" />
            : <span className="sm-avatar sd-avatar" aria-hidden="true">{initials}</span>}
          <div className="cm-hero-info">
            <h1>{profile?.fullName || 'Người dùng'}</h1>
            <span className="cm-drawer-tags">
              <span className="cm-level"><Shield size={12} /> {roleLabel}</span>
              {profile && (
                <span className={`sm-status ${profile.isActive ? 'sm-status--active' : 'sm-status--inactive'}`}>
                  <i aria-hidden="true" />{profile.isActive ? 'Đang hoạt động' : 'Đã khóa'}
                </span>
              )}
            </span>
            <ul className="sd-contact">
              <li><Mail size={14} /> {profile?.email || '—'}</li>
              <li><Phone size={14} /> {profile?.phone || 'Chưa có số điện thoại'}</li>
            </ul>
          </div>
          <div className="sd-hero-actions">
            <Button variant="outline" icon={<RefreshCw size={15} />} onClick={() => void loadProfile()}>Tải lại</Button>
          </div>
        </div>
        <div className="sd-hero-details">
          <dl className="sd-hero-meta">
            <div><dt><Shield size={14} /> Vai trò</dt><dd>{roleLabel}</dd></div>
            <div><dt><CalendarDays size={14} /> Tạo tài khoản</dt><dd>{formatDate(profile?.createdAt)}</dd></div>
            <div><dt><Clock size={14} /> Cập nhật gần nhất</dt><dd>{formatDate(profile?.updatedAt)}</dd></div>
          </dl>
        </div>
      </section>

      <div className="sd-tabs-bar">
        <div className="rs-tabs sd-tabs" role="tablist" aria-label="Thông tin cá nhân">
          <button type="button" role="tab" aria-selected={tab === 'info'} className={`rs-tab${tab === 'info' ? ' rs-tab--active' : ''}`} onClick={() => setTab('info')}>
            <UserCheck size={15} /> Thông tin tài khoản
          </button>
          <button type="button" role="tab" aria-selected={tab === 'password'} className={`rs-tab${tab === 'password' ? ' rs-tab--active' : ''}`} onClick={() => setTab('password')}>
            <Key size={15} /> Đổi mật khẩu
          </button>
        </div>
      </div>

      {tab === 'info' && (
        <section className="cc-form-card sd-card">
          <div className="sd-card-head">
            <h2 className="cm-section-title"><UserCheck size={17} /> Thông tin tài khoản</h2>
          </div>
          <NoticeBanner type="success" message={profileSuccess} onDismiss={() => setProfileSuccess('')} />
          <NoticeBanner type="error" message={profileError} onDismiss={() => setProfileError('')} />

          <form className="cf-form" onSubmit={handleUpdateProfile}>
            <div className="cf-field">
              <label htmlFor="pf-email">Email đăng nhập</label>
              <input id="pf-email" type="email" className="cf-input" value={profile?.email || ''} disabled />
            </div>
            <div className="cf-field">
              <label htmlFor="pf-role">Vai trò</label>
              <input id="pf-role" type="text" className="cf-input" value={roleLabel} disabled />
            </div>
            <div className="cf-field">
              <label htmlFor="pf-name">Họ và tên <span className="cf-required">*</span></label>
              <input id="pf-name" type="text" className="cf-input" value={fullName} onChange={event => setFullName(event.target.value)}
                placeholder="Ví dụ: Nguyễn Văn A" required />
            </div>
            <div className="cf-field">
              <label htmlFor="pf-phone">Số điện thoại</label>
              <input id="pf-phone" type="tel" className="cf-input" value={phone} onChange={event => setPhone(event.target.value)} placeholder="Ví dụ: 0912345678" />
            </div>
            <div className="cf-field cf-span-2">
              <span className="cf-label">Ảnh đại diện</span>
              <div className="profile-avatar-picker">
                {avatarUrl
                  ? <img className="sd-avatar-img" src={optimizedImageUrl(avatarUrl, 'card')} alt="Ảnh đại diện" decoding="async" />
                  : <span className="sm-avatar sd-avatar" aria-hidden="true">{initials}</span>}
                <div className="profile-avatar-actions">
                  <input ref={avatarInput} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={event => void handleAvatarPicked(event)} />
                  <Button type="button" variant="outline" icon={<ImageUp size={15} />} loading={uploadingAvatar} loadingText="Đang tải ảnh…"
                    onClick={() => avatarInput.current?.click()}>{avatarUrl ? 'Đổi ảnh' : 'Chọn ảnh'}</Button>
                  {avatarUrl && !uploadingAvatar && (
                    <Button type="button" variant="ghost" className="cc-danger-button" icon={<Trash2 size={15} />} onClick={() => setAvatarUrl('')}>Bỏ ảnh</Button>
                  )}
                  <span className="profile-form-hint">JPG, PNG hoặc WebP, tối đa 5 MB. Không có ảnh thì dùng chữ cái đầu của tên.</span>
                </div>
              </div>
            </div>
            <div className="cf-span-2 profile-form-actions">
              <Button type="submit" variant="primary" loading={savingProfile} loadingText="Đang lưu..." disabled={uploadingAvatar} icon={<Save size={16} />}>Lưu thay đổi</Button>
            </div>
          </form>
        </section>
      )}

      {tab === 'password' && (
        <section className="cc-form-card sd-card">
          <div className="sd-card-head">
            <h2 className="cm-section-title"><Lock size={17} /> Đổi mật khẩu</h2>
          </div>
          <NoticeBanner type="success" message={passwordSuccess} onDismiss={() => setPasswordSuccess('')} />
          <NoticeBanner type="error" message={passwordError} onDismiss={() => setPasswordError('')} />

          <form className="cf-form" onSubmit={handleChangePassword}>
            <div className="cf-field cf-span-2">
              <label htmlFor="pf-old">Mật khẩu hiện tại <span className="cf-required">*</span></label>
              <PasswordInput id="pf-old" value={oldPassword} onChange={setOldPassword} placeholder="Mật khẩu bạn đang dùng" autoComplete="current-password" />
            </div>
            <div className="cf-field">
              <label htmlFor="pf-new">Mật khẩu mới <span className="cf-required">*</span></label>
              <PasswordInput id="pf-new" value={newPassword} onChange={setNewPassword} placeholder="Tối thiểu 8 ký tự" autoComplete="new-password" />
              <span className="profile-form-hint">Mật khẩu tối thiểu 8 ký tự, gồm chữ hoa, chữ thường, chữ số và ký tự đặc biệt (@#$%^&amp;+=!).</span>
            </div>
            <div className="cf-field">
              <label htmlFor="pf-confirm">Nhập lại mật khẩu mới <span className="cf-required">*</span></label>
              <PasswordInput id="pf-confirm" value={confirmPassword} onChange={setConfirmPassword} placeholder="Nhập lại mật khẩu mới" autoComplete="new-password" />
            </div>
            <div className="cf-span-2 profile-form-actions">
              <Button type="submit" variant="primary" loading={savingPassword} loadingText="Đang cập nhật..." icon={<Lock size={16} />}>Cập nhật mật khẩu</Button>
            </div>
          </form>
        </section>
      )}
    </div>
  )
}
