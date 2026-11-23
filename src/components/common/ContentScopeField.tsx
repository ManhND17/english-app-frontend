import type { ContentScope } from '../../types'

export const CONTENT_SCOPES: Array<{ value: ContentScope; label: string; hint: string }> = [
  { value: 'SYSTEM', label: 'Kho dùng chung', hint: 'Mọi học viên (kể cả tài khoản Free) tự học được' },
  { value: 'COURSE', label: 'Kho khóa học', hint: 'Chỉ học viên trong khóa học, qua bài tập của khóa học' },
]

export const contentScopeLabel = (scope?: ContentScope | null) =>
  CONTENT_SCOPES.find(item => item.value === (scope ?? 'SYSTEM'))?.label ?? 'Kho dùng chung'

/** Picks which library a content item belongs to. */
export default function ContentScopeField({ value, disabled = false, className = '', onChange }: {
  value: ContentScope; disabled?: boolean; className?: string; onChange: (scope: ContentScope) => void
}) {
  const hint = CONTENT_SCOPES.find(item => item.value === value)?.hint
  return (
    <label className={`content-scope-field ${className}`}>
      <span>Kho học liệu</span>
      <select value={value} disabled={disabled} onChange={event => onChange(event.target.value as ContentScope)}>
        {CONTENT_SCOPES.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
      </select>
      {hint && <small>{hint}</small>}
    </label>
  )
}

/** Small badge shown in lists: only the course library is marked, the shared library is the default. */
export function ContentScopeBadge({ scope }: { scope?: ContentScope | null }) {
  if (scope !== 'COURSE') return null
  return <span className="content-scope-badge" title="Chỉ dùng trong khóa học, qua bài tập của khóa học">Kho khóa học</span>
}
