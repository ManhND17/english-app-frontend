import { useState } from 'react'
import { Check, Eye, EyeOff, Sparkles } from 'lucide-react'
import { PASSWORD_RULES, generatePassword } from './userFormRules'

export interface UserPasswordFieldProps {
  id: string
  label: string
  value: string
  hint?: string
  onChange: (value: string) => void
}

export default function UserPasswordField({ id, label, value, hint, onChange }: UserPasswordFieldProps) {
  const [visible, setVisible] = useState(false)

  return (
    <div className="modal-form-group full-width">
      <div className="um-label-row">
        <label className="modal-form-label" htmlFor={id}>{label} <span className="cf-required">*</span></label>
        <button type="button" className="um-link-btn" onClick={() => { onChange(generatePassword()); setVisible(true) }}>
          <Sparkles size={13} /> Tạo ngẫu nhiên
        </button>
      </div>
      <div className="profile-password">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          className="modal-form-input um-password-input"
          value={value}
          onChange={event => onChange(event.target.value)}
          autoComplete="new-password"
          required
        />
        <button type="button" className="profile-password-toggle" aria-label={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} onClick={() => setVisible(current => !current)}>
          {visible ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      </div>
      <ul className="um-password-rules">
        {PASSWORD_RULES.map(rule => {
          const ok = rule.test(value)
          return (
            <li key={rule.label} className={ok ? 'um-password-rule--ok' : undefined}>
              {ok ? <Check size={13} /> : <span className="um-rule-dot" aria-hidden="true" />}{rule.label}
            </li>
          )
        })}
      </ul>
      {hint && <span className="profile-form-hint">{hint}</span>}
    </div>
  )
}
