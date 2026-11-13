import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react'
import { AlertTriangle, ImageUp, KeyRound, Trash2, X } from 'lucide-react'
import Button from '../common/Button'
import SelectMenu from '../common/SelectMenu'
import UserPasswordField from './UserPasswordField'
import { uploadService } from '../../services/uploadService'
import { optimizedImageUrl } from '../../utils/image'
import { FULL_NAME_MAX, FULL_NAME_MIN, MAX_AVATAR_BYTES, PHONE_ERROR, PHONE_PATTERN, ROLE_OPTIONS, STATUS_OPTIONS, isPasswordValid } from './userFormRules'
import type { UserProfile, UserUpdateParams } from '../../types'

export interface UserEditModalProps {
  user: UserProfile
  /** The signed-in admin: the backend refuses role/lock/password changes on one's own account. */
  isSelf: boolean
  onClose: () => void
  /** Resolves true when the changes were saved; the page then closes the modal. */
  onSubmit: (payload: UserUpdateParams) => Promise<boolean>
  onResetPassword: (password: string) => Promise<boolean>
}

export default function UserEditModal({ user, isSelf, onClose, onSubmit, onResetPassword }: UserEditModalProps) {
  const [form, setForm] = useState<UserUpdateParams>({
    fullName: user.fullName,
    phone: user.phone || '',
    avatarUrl: user.avatarUrl || '',
    role: user.role,
    isActive: user.isActive,
  })
  const [updating, setUpdating] = useState(false)
  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  const [avatarError, setAvatarError] = useState('')
  const avatarInput = useRef<HTMLInputElement>(null)

  const [newPassword, setNewPassword] = useState('')
  const [resetting, setResetting] = useState(false)
  const canResetPassword = !isSelf && user.provider !== 'GOOGLE'

  const busy = updating || resetting
  const phoneInvalid = !!form.phone?.trim() && !PHONE_PATTERN.test(form.phone.trim())
  const nameTooShort = (form.fullName ?? '').trim().length < FULL_NAME_MIN

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape' && !busy) onClose() }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [busy, onClose])

  async function handleAvatarPicked(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setAvatarError('')
    if (!file.type.startsWith('image/')) {
      setAvatarError('Vui lòng chọn file ảnh (JPG, PNG, WebP…).')
      return
    }
    if (file.size > MAX_AVATAR_BYTES) {
      setAvatarError('Ảnh tối đa 5 MB.')
      return
    }
    setUploadingAvatar(true)
    try {
      const { url } = await uploadService.image(file)
      setForm(prev => ({ ...prev, avatarUrl: url }))
    } catch (err) {
      setAvatarError(err instanceof Error ? err.message : 'Không tải được ảnh lên.')
    } finally {
      setUploadingAvatar(false)
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (phoneInvalid || nameTooShort || uploadingAvatar) return
    setUpdating(true)
    try {
      await onSubmit({ ...form, fullName: (form.fullName ?? '').trim(), phone: form.phone?.trim() })
    } finally {
      setUpdating(false)
    }
  }

  async function handleResetPassword() {
    if (!isPasswordValid(newPassword)) return
    setResetting(true)
    try {
      if (await onResetPassword(newPassword)) setNewPassword('')
    } finally {
      setResetting(false)
    }
  }

  const displayName = form.fullName?.trim() || user.fullName

  return (
    <div className="tm-overlay" role="dialog" aria-modal="true" aria-labelledby="um-edit-title">
      <div className="tm-modal um-edit-modal">
        <div className="tm-modal-header">
          <h2 className="tm-modal-title" id="um-edit-title">Chỉnh sửa người dùng</h2>
          <button type="button" className="tm-icon-btn" aria-label="Đóng" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="tm-modal-body">
            <div className="um-edit-identity">
              {form.avatarUrl
                ? <img className="sd-avatar-img um-edit-avatar" src={optimizedImageUrl(form.avatarUrl, 'card')} alt="Ảnh đại diện" decoding="async" />
                : <span className="sm-avatar sd-avatar um-edit-avatar" aria-hidden="true">{displayName.charAt(0).toUpperCase()}</span>}
              <div className="um-edit-identity-meta">
                <strong>{displayName}</strong>
                <span>{user.email}</span>
                {user.createdAt && <span className="um-edit-since">Tạo ngày {new Date(user.createdAt).toLocaleDateString('vi-VN')}</span>}
                <div className="profile-avatar-actions">
                  <input ref={avatarInput} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={event => void handleAvatarPicked(event)} />
                  <Button type="button" variant="outline" size="sm" icon={<ImageUp size={14} />} loading={uploadingAvatar} loadingText="Đang tải ảnh…"
                    onClick={() => avatarInput.current?.click()}>{form.avatarUrl ? 'Đổi ảnh' : 'Tải ảnh lên'}</Button>
                  {form.avatarUrl && !uploadingAvatar && (
                    <Button type="button" variant="ghost" size="sm" className="cc-danger-button" icon={<Trash2 size={14} />}
                      onClick={() => setForm(prev => ({ ...prev, avatarUrl: '' }))}>Bỏ ảnh</Button>
                  )}
                </div>
                {avatarError
                  ? <span className="profile-form-hint profile-form-hint--error" role="alert">{avatarError}</span>
                  : <span className="profile-form-hint">JPG, PNG hoặc WebP, tối đa 5 MB.</span>}
              </div>
            </div>

            <div className="modal-form-grid">
              <div className="modal-form-group">
                <label className="modal-form-label" htmlFor="um-edit-name">Họ và tên <span className="cf-required">*</span></label>
                <input
                  id="um-edit-name"
                  type="text"
                  className="modal-form-input"
                  value={form.fullName || ''}
                  onChange={event => setForm(prev => ({ ...prev, fullName: event.target.value }))}
                  maxLength={FULL_NAME_MAX}
                  required
                />
              </div>

              <div className="modal-form-group">
                <label className="modal-form-label" htmlFor="um-edit-phone">Số điện thoại</label>
                <input
                  id="um-edit-phone"
                  type="tel"
                  className={`modal-form-input${phoneInvalid ? ' modal-form-input--invalid' : ''}`}
                  placeholder="Ví dụ: 0912345678"
                  value={form.phone || ''}
                  aria-invalid={phoneInvalid}
                  aria-describedby={phoneInvalid ? 'um-edit-phone-error' : undefined}
                  onChange={event => setForm(prev => ({ ...prev, phone: event.target.value }))}
                />
                {phoneInvalid && <span id="um-edit-phone-error" className="profile-form-hint profile-form-hint--error">{PHONE_ERROR}</span>}
              </div>

              <div className="modal-form-group">
                <span className="modal-form-label">Vai trò</span>
                <SelectMenu
                  block
                  label="Vai trò"
                  options={ROLE_OPTIONS}
                  value={form.role ?? ''}
                  disabled={isSelf}
                  onChange={value => { if (value) setForm(prev => ({ ...prev, role: value })) }}
                />
              </div>

              <div className="modal-form-group">
                <span className="modal-form-label">Trạng thái tài khoản</span>
                <SelectMenu
                  block
                  label="Trạng thái tài khoản"
                  options={STATUS_OPTIONS}
                  value={form.isActive ? 'active' : 'locked'}
                  disabled={isSelf}
                  icon={<span className={`um-status-dot${form.isActive ? '' : ' um-status-dot--locked'}`} />}
                  onChange={value => { if (value) setForm(prev => ({ ...prev, isActive: value === 'active' })) }}
                />
              </div>
            </div>

            {isSelf && <span className="profile-form-hint">Đây là tài khoản của bạn: không thể tự đổi vai trò hoặc tự khóa.</span>}

            {(form.role !== user.role || (user.isActive && !form.isActive)) && (
              <div className="um-edit-warnings" role="status">
                {form.role !== user.role && (
                  <p><AlertTriangle size={15} /> Đổi vai trò từ <b>{ROLE_OPTIONS.find(o => o.value === user.role)?.label}</b> sang{' '}
                    <b>{ROLE_OPTIONS.find(o => o.value === form.role)?.label}</b> sẽ thay đổi quyền truy cập của tài khoản này.</p>
                )}
                {user.isActive && !form.isActive && (
                  <p><AlertTriangle size={15} /> Khóa tài khoản: người dùng sẽ không đăng nhập được cho đến khi được mở lại.</p>
                )}
              </div>
            )}

            <section className="um-reset-section" aria-labelledby="um-reset-title">
              <h3 className="um-reset-title" id="um-reset-title"><KeyRound size={15} /> Đặt lại mật khẩu</h3>
              {canResetPassword ? (
                <>
                  <UserPasswordField
                    id="um-reset-password"
                    label="Mật khẩu mới"
                    value={newPassword}
                    hint="Người dùng sẽ bị đăng xuất khỏi mọi thiết bị. Hãy gửi mật khẩu mới cho họ."
                    onChange={setNewPassword}
                  />
                  <Button type="button" variant="outline" size="sm" icon={<KeyRound size={14} />} loading={resetting} loadingText="Đang đặt lại..."
                    disabled={!isPasswordValid(newPassword) || updating} onClick={() => void handleResetPassword()}>
                    Đặt lại mật khẩu
                  </Button>
                </>
              ) : (
                <span className="profile-form-hint">
                  {isSelf ? 'Dùng chức năng đổi mật khẩu trong trang thông tin cá nhân.' : 'Tài khoản đăng nhập bằng Google, không có mật khẩu để đặt lại.'}
                </span>
              )}
            </section>
          </div>

          <div className="modal-actions">
            <Button type="button" variant="secondary" onClick={onClose} disabled={busy}>Hủy</Button>
            <Button type="submit" variant="primary" loading={updating} loadingText="Đang lưu..." disabled={uploadingAvatar || phoneInvalid || nameTooShort || resetting}>
              Lưu thay đổi
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
