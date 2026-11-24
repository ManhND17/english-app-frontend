import { FormEvent, useEffect, useState } from 'react'
import { Clock, Info, RotateCcw, Save, Sparkles } from 'lucide-react'
import Button from '../common/Button'
import Formula from './Formula'
import { ApiError } from '../../lib/api'
import { toast } from '../../lib/toast'
import { systemSettingService } from '../../services/systemSettingService'
import type { AnySystemSetting, LeagueRules, SettingFieldError } from '../../types'
import { formatDateTime } from '../../utils/format'
import ConfirmResetModal from './ConfirmResetModal'
import { buildValue, Draft, GROUP_META, isDirty, toDraft } from './settingsMeta'

export interface SettingGroupCardProps {
  setting: AnySystemSetting
  /** League only: the rules this week actually runs under (a saved change applies from next week). */
  activeLeagueRules?: LeagueRules | null
  onSaved: (updated: AnySystemSetting) => void
  onStale: () => void
}

function isFieldErrors(data: unknown): data is SettingFieldError[] {
  return Array.isArray(data) && data.every(item => typeof item === 'object' && item !== null
    && typeof (item as SettingFieldError).field === 'string' && typeof (item as SettingFieldError).message === 'string')
}

export default function SettingGroupCard({ setting, activeLeagueRules, onSaved, onStale }: SettingGroupCardProps) {
  const group = setting.group
  const meta = GROUP_META[group]
  const [draft, setDraft] = useState<Draft>(() => toDraft(group, setting.value))
  const [errors, setErrors] = useState<SettingFieldError[]>([])
  const [saving, setSaving] = useState(false)
  const [confirmingReset, setConfirmingReset] = useState(false)
  const [resetting, setResetting] = useState(false)

  // Keyed on the version, not the value object: a reload that brings the same data must not wipe what the admin is typing.
  useEffect(() => {
    setDraft(toDraft(group, setting.value))
    setErrors([])
  }, [group, setting.version, setting.customized])

  const dirty = isDirty(group, draft, setting.value)
  const defaults = toDraft(group, setting.defaultValue)
  const fieldKeys = meta.fields.map(field => field.key)
  const errorOf = (key: string) => errors.find(error => error.field === key)?.message
  const generalErrors = errors.filter(error => !fieldKeys.includes(error.field))

  async function submit(event: FormEvent) {
    event.preventDefault()
    const built = buildValue(group, draft)
    if ('errors' in built) {
      setErrors(built.errors)
      return
    }
    setSaving(true)
    setErrors([])
    try {
      const updated = await systemSettingService.update(group, setting.version, built.value)
      toast.success(`Đã lưu "${meta.title}"`)
      onSaved(updated)
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        toast.error(err.message)
        onStale()
      } else if (err instanceof ApiError && err.status === 400 && isFieldErrors(err.data)) {
        setErrors(err.data)
      } else {
        toast.error(err instanceof Error ? err.message : 'Không lưu được cấu hình.')
      }
    } finally {
      setSaving(false)
    }
  }

  async function reset() {
    setResetting(true)
    try {
      const updated = await systemSettingService.reset(group)
      toast.success(`Đã khôi phục mặc định "${meta.title}"`)
      setConfirmingReset(false)
      onSaved(updated)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không khôi phục được cấu hình.')
    } finally {
      setResetting(false)
    }
  }

  return (
    <section className="ss-card" aria-labelledby={`ss-${group}-title`}>
      <header className="ss-card-header ss-card-header--divided">
        <div className="ss-card-heading">
          <h3 id={`ss-${group}-title`}>{meta.title}</h3>
          <p className="ss-muted">{meta.description}</p>
        </div>
        <span className={`ss-badge${setting.customized ? ' ss-badge--custom' : ''}`}>
          <i className="ss-badge-dot" aria-hidden="true" />
          <span>{setting.customized ? 'Đã tùy chỉnh' : 'Mặc định'}</span>
        </span>
      </header>

      <Formula formula={meta.formula(draft)} />

      {group === 'LEAGUE' && (
        <div className="ss-callout ss-callout--info">
          <Info size={16} aria-hidden="true" />
          <p>
            {activeLeagueRules
              ? `Tuần này đang chạy với: ${activeLeagueRules.cohortSize} người/nhóm · ${activeLeagueRules.promoteCount} lên hạng · ${activeLeagueRules.demoteCount} xuống hạng · tối thiểu ${activeLeagueRules.minXpToPromote} XP. Giá trị lưu ở đây áp dụng từ tuần sau.`
              : 'Tuần này chưa chốt quy tắc (giải đấu đang tắt hoặc job hằng ngày chưa chạy). Giá trị lưu ở đây áp dụng từ tuần sau.'}
          </p>
        </div>
      )}

      <form className="ss-form" onSubmit={submit} noValidate>
        <div className={`ss-fields${meta.list ? ' ss-fields--single' : ''}`}>
          {meta.fields.map(field => {
            const id = `ss-${group}-${field.key}`
            const error = errorOf(field.key)
            return (
              <div className="cf-field ss-field" key={field.key}>
                <label htmlFor={id}>
                  {field.label}
                  {field.unit && <span className="ss-unit"> ({field.unit})</span>}
                </label>
                <input
                  id={id}
                  className="cf-input"
                  disabled={saving}
                  value={draft[field.key] ?? ''}
                  inputMode={meta.list ? 'text' : 'numeric'}
                  {...(meta.list ? {} : { type: 'number', min: field.min, max: field.max, step: 1 })}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? `${id}-error` : `${id}-hint`}
                  onChange={event => setDraft(current => ({ ...current, [field.key]: event.target.value }))}
                />
                {error
                  ? <span id={`${id}-error`} className="ss-field-error" role="alert">{error}</span>
                  : <span id={`${id}-hint`} className="cf-hint">Mặc định: {defaults[field.key]}</span>}
              </div>
            )
          })}
        </div>

        {generalErrors.length > 0 && (
          <ul className="ss-errors" role="alert">
            {generalErrors.map(error => <li key={error.message}>{error.message}</li>)}
          </ul>
        )}

        <div className="ss-callout">
          <Sparkles size={15} aria-hidden="true" />
          <p>{meta.effect}</p>
        </div>

        <footer className="ss-card-footer">
          <span className="ss-updated-meta">
            <Clock size={14} aria-hidden="true" />
            <span>
              {setting.customized
                ? `Cập nhật bởi ${setting.updatedByName ?? 'quản trị viên đã xóa'} lúc ${formatDateTime(setting.updatedAt)}`
                : 'Đang dùng giá trị mặc định của hệ thống.'}
            </span>
          </span>
          <div className="ss-actions">
            <Button
              variant="outline"
              icon={<RotateCcw size={15} />}
              disabled={!setting.customized || saving}
              onClick={() => setConfirmingReset(true)}
            >
              Khôi phục mặc định
            </Button>
            <Button
              type="submit"
              icon={<Save size={15} />}
              loading={saving}
              loadingText="Đang lưu…"
              disabled={!dirty}
            >
              Lưu thay đổi
            </Button>
          </div>
        </footer>
      </form>

      <ConfirmResetModal
        isOpen={confirmingReset}
        groupTitle={meta.title}
        isResetting={resetting}
        onConfirm={reset}
        onCancel={() => setConfirmingReset(false)}
      />
    </section>
  )
}
