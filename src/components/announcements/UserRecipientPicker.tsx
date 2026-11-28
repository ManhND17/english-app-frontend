import { useEffect, useState } from 'react'
import { Check, Search, X } from 'lucide-react'
import ChatAvatar from '../chat/ChatAvatar'
import { roleLabel } from '../chat/chatUtils'
import { adminService } from '../../services/adminService'
import { useDebouncedSearch } from '../../hooks/useDebouncedSearch'
import type { UserProfile } from '../../types'

const RESULT_SIZE = 8
export const MAX_RECIPIENTS = 500

interface UserRecipientPickerProps {
  selected: UserProfile[]
  onChange: (users: UserProfile[]) => void
  disabled?: boolean
}

/** Admin picks one person or a group of active users, searched by name or email across the whole system. */
export default function UserRecipientPicker({ selected, onChange, disabled = false }: Readonly<UserRecipientPickerProps>) {
  const [input, setInput] = useState('')
  const [keyword, setKeyword] = useState('')
  const [results, setResults] = useState<UserProfile[]>([])
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)
  useDebouncedSearch(input, setKeyword)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setFailed(false)
    adminService.listUsers({ keyword: keyword || undefined, isActive: true, size: RESULT_SIZE, sort: 'fullName,asc' })
      .then(page => { if (!cancelled) setResults(page.content) })
      .catch(() => { if (!cancelled) { setResults([]); setFailed(true) } })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [keyword])

  const isSelected = (id: number) => selected.some(user => user.id === id)
  const toggle = (user: UserProfile) => {
    if (isSelected(user.id)) onChange(selected.filter(item => item.id !== user.id))
    else if (selected.length < MAX_RECIPIENTS) onChange([...selected, user])
  }

  return (
    <div className="an-picker">
      {selected.length > 0 && (
        <ul className="an-picker-chips" aria-label="Người nhận đã chọn">
          {selected.map(user => (
            <li key={user.id} className="an-picker-chip">
              <span>{user.fullName}</span>
              <button type="button" aria-label={`Bỏ ${user.fullName}`} disabled={disabled} onClick={() => toggle(user)}>
                <X size={12} />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="chat-picker">
        <div className="chat-search-wrap">
          <Search size={14} className="chat-search-icon" aria-hidden="true" />
          <input
            type="search"
            className="chat-search-input"
            aria-label="Tìm người nhận theo tên hoặc email"
            placeholder="Tìm theo tên hoặc email…"
            value={input}
            disabled={disabled}
            onChange={event => setInput(event.target.value)}
          />
        </div>
        <div className="chat-picker-list an-picker-list">
          {loading && results.length === 0 && <p className="chat-picker-empty">Đang tìm…</p>}
          {!loading && failed && <p className="chat-picker-empty">Không tải được danh sách người dùng.</p>}
          {!loading && !failed && results.length === 0 && <p className="chat-picker-empty">Không có người phù hợp.</p>}
          {results.map(user => {
            const checked = isSelected(user.id)
            return (
              <button
                type="button"
                key={user.id}
                className={`chat-picker-item ${checked ? 'checked' : ''}`}
                disabled={disabled}
                aria-pressed={checked}
                onClick={() => toggle(user)}
              >
                <ChatAvatar src={user.avatarUrl} size={34} />
                <span className="chat-picker-meta">
                  <strong>{user.fullName}</strong>
                  <span>{roleLabel(user.role)} · {user.email}</span>
                </span>
                <span className="chat-picker-check" aria-hidden="true">{checked && <Check size={14} />}</span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
