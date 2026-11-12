import { useMemo, useState } from 'react'
import { Check, Search } from 'lucide-react'
import type { ChatContact } from '../../types'
import ChatAvatar from './ChatAvatar'
import { roleLabel } from './chatUtils'

interface ChatMemberPickerProps {
  contacts: ChatContact[]
  selected: number[]
  onChange: (ids: number[]) => void
  /** Users already in the group; shown as disabled. */
  excludeIds?: number[]
}

export default function ChatMemberPicker({ contacts, selected, onChange, excludeIds = [] }: ChatMemberPickerProps) {
  const [query, setQuery] = useState('')

  const options = useMemo(() => {
    const q = query.trim().toLowerCase()
    return contacts
      .filter(c => c.canChat)
      .filter(c => !q || c.fullName.toLowerCase().includes(q) || (c.email || '').toLowerCase().includes(q))
  }, [contacts, query])

  const toggle = (id: number) => {
    onChange(selected.includes(id) ? selected.filter(x => x !== id) : [...selected, id])
  }

  return (
    <div className="chat-picker">
      <div className="chat-search-wrap">
        <Search size={14} className="chat-search-icon" aria-hidden="true" />
        <input
          type="text"
          className="chat-search-input"
          placeholder="Tìm theo tên hoặc email…"
          value={query}
          onChange={e => setQuery(e.target.value)}
        />
      </div>

      <div className="chat-picker-list">
        {options.length === 0 ? (
          <p className="chat-picker-empty">Không có người phù hợp.</p>
        ) : (
          options.map(c => {
            const already = excludeIds.includes(c.counterpartId)
            const checked = already || selected.includes(c.counterpartId)
            return (
              <button
                type="button"
                key={c.counterpartId}
                className={`chat-picker-item ${checked ? 'checked' : ''}`}
                onClick={() => !already && toggle(c.counterpartId)}
                disabled={already}
                aria-pressed={checked}
              >
                <ChatAvatar src={c.avatarUrl} size={34} />
                <span className="chat-picker-meta">
                  <strong>{c.fullName}</strong>
                  <span>{already ? 'Đã ở trong nhóm' : `${roleLabel(c.role)} · ${c.email}`}</span>
                </span>
                <span className="chat-picker-check" aria-hidden="true">
                  {checked && <Check size={14} />}
                </span>
              </button>
            )
          })
        )}
      </div>
    </div>
  )
}
