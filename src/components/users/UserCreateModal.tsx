import { FormEvent, useEffect, useState } from 'react'
import { GraduationCap, Shield, UserCheck, UserPlus, X } from 'lucide-react'
import Button from '../common/Button'
import UserPasswordField from './UserPasswordField'
import { FULL_NAME_MAX, FULL_NAME_MIN, PHONE_ERROR, PHONE_PATTERN, isPasswordValid } from './userFormRules'
import type { Role, UserCreateParams } from '../../types'

const ROLE_CARDS: { value: Role; label: string; hint: string; icon: typeof Shield }[] = [
  { value: 'TEACHER', label: 'Giáo viên', hint: 'Quản lý khóa học, giao bài, xem tiến độ', icon: UserCheck },
  { value: 'STUDENT', label: 'Học viên', hint: 'Học trên ứng dụng di động', icon: GraduationCap },
  { value: 'ADMIN', label: 'Quản trị viên', hint: 'Toàn quyền hệ thống', icon: Shield },
]

export interface UserCreateModalProps {
  onClose: () => void
  /** Resolves true when the account was created; the page then closes the modal. */
  onSubmit: (params: UserCreateParams) => Promise<boolean>
}

export default function UserCreateModal({ onClose, onSubmit }: UserCreateModalProps) {
  const [form, setForm] = useState<UserCreateParams>({ email: '', password: '', fullName: '', phone: '', role: 'TEACHER' })
  const [creating, setCreating] = useState(false)
  const phoneInvalid = !!form.phone?.trim() && !PHONE_PATTERN.test(form.phone.trim())
  const nameTooShort = form.fullName.trim().length < FULL_NAME_MIN
  const passwordValid = isPasswordValid(form.password)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape' && !creating) onClose() }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [creating, onClose])

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (phoneInvalid || nameTooShort || !passwordValid) return
    setCreating(true)
    try {
      await onSubmit({ ...form, email: form.email.trim(), fullName: form.fullName.trim(), phone: form.phone?.trim() })
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className="tm-overlay" role="dialog" aria-modal="true" aria-labelledby="um-create-title">
      <div className="tm-modal um-edit-modal">
        <div className="tm-modal-header">
          <h2 className="tm-modal-title" id="um-create-title">Thêm người dùng mới</h2>
          <button type="button" className="tm-icon-btn" aria-label="Đóng" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="tm-modal-body">
            <span className="modal-form-label">Vai trò <span className="cf-required">*</span></span>
            <div className="um-role-cards" role="radiogroup" aria-label="Vai trò">
              {ROLE_CARDS.map(({ value, label, hint, icon: Icon }) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={form.role === value}
                  className={`um-role-card${form.role === value ? ' um-role-card--active' : ''}`}
                  onClick={() => setForm(prev => ({ ...prev, role: value }))}
                >
                  <Icon size={18} />
                  <strong>{label}</strong>
                  <small>{hint}</small>
                </button>
              ))}
            </div>

            <div className="modal-form-grid">
              <div className="modal-form-group">
                <label className="modal-form-label" htmlFor="um-create-name">Họ và tên <span className="cf-required">*</span></label>
                <input
                  id="um-create-name"
                  type="text"
                  className="modal-form-input"
                  placeholder="Ví dụ: Nguyễn Văn A"
                  value={form.fullName}
                  onChange={event => setForm(prev => ({ ...prev, fullName: event.target.value }))}
                  maxLength={FULL_NAME_MAX}
                  required
                />
              </div>

              <div className="modal-form-group">
                <label className="modal-form-label" htmlFor="um-create-phone">Số điện thoại</label>
                <input
                  id="um-create-phone"
                  type="tel"
                  className={`modal-form-input${phoneInvalid ? ' modal-form-input--invalid' : ''}`}
                  placeholder="Ví dụ: 0912345678"
                  value={form.phone || ''}
                  aria-invalid={phoneInvalid}
                  onChange={event => setForm(prev => ({ ...prev, phone: event.target.value }))}
                />
                {phoneInvalid && <span className="profile-form-hint profile-form-hint--error">{PHONE_ERROR}</span>}
              </div>

              <div className="modal-form-group full-width">
                <label className="modal-form-label" htmlFor="um-create-email">Email đăng nhập <span className="cf-required">*</span></label>
                <input
                  id="um-create-email"
                  type="email"
                  className="modal-form-input"
                  placeholder="ten@truong.edu.vn"
                  value={form.email}
                  onChange={event => setForm(prev => ({ ...prev, email: event.target.value }))}
                  maxLength={100}
                  autoComplete="off"
                  required
                />
              </div>

              <UserPasswordField
                id="um-create-password"
                label="Mật khẩu khởi tạo"
                value={form.password}
                hint="Gửi mật khẩu này cho người dùng; họ có thể đổi sau khi đăng nhập."
                onChange={password => setForm(prev => ({ ...prev, password }))}
              />
            </div>
          </div>

          <div className="modal-actions">
            <Button type="button" variant="secondary" onClick={onClose} disabled={creating}>Hủy</Button>
            <Button type="submit" variant="primary" icon={<UserPlus size={16} />} loading={creating} loadingText="Đang tạo..." disabled={phoneInvalid || nameTooShort || !passwordValid}>
              Tạo người dùng
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
