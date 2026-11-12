import { ReactNode, useEffect, useRef, useState } from 'react'
import { RotateCw, Search, X } from 'lucide-react'
import EmptyIllustration from '../common/EmptyIllustration'
import { useDebouncedSearch } from '../../hooks/useDebouncedSearch'
import { toast } from '../../lib/toast'
import { chatService } from '../../services/chatService'
import type { ChatConversation, ChatMessage } from '../../types'
import ChatAvatar from './ChatAvatar'
import { formatDateTime, messageSnippet } from './chatUtils'

interface Props {
  conversation: ChatConversation
  currentUserId: number | null
  activeResultId: number | null
  onClose: () => void
  onSelectResult: (messageId: number) => void
}

function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** Wraps every occurrence of the keyword in <mark>. */
function highlight(text: string, keyword: string): ReactNode {
  const q = keyword.trim()
  if (!q) return text
  const parts = text.split(new RegExp(`(${escapeRegExp(q)})`, 'gi'))
  return parts.map((part, i) =>
    part.toLowerCase() === q.toLowerCase() ? <mark key={i}>{part}</mark> : <span key={i}>{part}</span>
  )
}

export default function ChatSearchPanel({
  conversation,
  currentUserId,
  activeResultId,
  onClose,
  onSelectResult,
}: Props) {
  const [query, setQuery] = useState('')
  const [keyword, setKeyword] = useState('')
  const [results, setResults] = useState<ChatMessage[]>([])
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useDebouncedSearch(query, setKeyword)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  useEffect(() => {
    setQuery('')
    setKeyword('')
  }, [conversation.id])

  useEffect(() => {
    if (!keyword) {
      setResults([])
      setSearched(false)
      setLoading(false)
      return
    }
    let cancelled = false
    setLoading(true)
    chatService
      .searchMessages(conversation.id, keyword, 50)
      .then(found => {
        if (!cancelled) setResults(Array.isArray(found) ? found : [])
      })
      .catch(err => {
        if (cancelled) return
        setResults([])
        toast.error(err instanceof Error ? err.message : 'Không thể tìm kiếm tin nhắn')
      })
      .finally(() => {
        if (cancelled) return
        setSearched(true)
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [keyword, conversation.id])

  const typing = query.trim() !== keyword

  return (
    <aside className="chat-side-panel" aria-label="Tìm kiếm tin nhắn">
      <header className="chat-side-panel-header">
        <strong>Tìm trong cuộc trò chuyện</strong>
        <button type="button" className="chat-icon-btn" onClick={onClose} aria-label="Đóng tìm kiếm" title="Đóng">
          <X size={16} aria-hidden="true" />
        </button>
      </header>

      <div className="chat-side-panel-search">
        <div className="chat-search-wrap">
          <Search size={14} className="chat-search-icon" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            className="chat-search-input"
            placeholder="Nhập từ khóa…"
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Escape') onClose()
            }}
          />
          {query && (
            <button type="button" className="chat-search-clear" onClick={() => setQuery('')} aria-label="Xóa từ khóa">
              ×
            </button>
          )}
        </div>
        {searched && !loading && !typing && results.length > 0 && (
          <span className="chat-search-count">{results.length} kết quả</span>
        )}
      </div>

      <div className="chat-side-panel-body">
        {loading || typing ? (
          query.trim() ? (
            <div className="chat-sidebar-loading">
              <RotateCw size={18} className="chat-spin" aria-hidden="true" />
              <span>Đang tìm…</span>
            </div>
          ) : null
        ) : !keyword ? (
          <div className="chat-sidebar-empty">
            <Search size={22} aria-hidden="true" />
            <span>Tìm theo nội dung tin nhắn hoặc tên tệp. Bấm vào kết quả để xem lại đoạn chat.</span>
          </div>
        ) : results.length === 0 ? (
          <div className="chat-sidebar-empty">
            <EmptyIllustration />
            <strong>Không tìm thấy kết quả</strong>
            <span>Thử một từ khóa khác.</span>
          </div>
        ) : (
          results.map(msg => (
            <button
              type="button"
              key={msg.id}
              className={`chat-search-result ${activeResultId === msg.id ? 'active' : ''}`}
              onClick={() => onSelectResult(msg.id)}
            >
              <ChatAvatar src={msg.senderAvatar} size={30} />
              <span className="chat-search-result-body">
                <span className="chat-search-result-top">
                  <strong>{msg.senderId === currentUserId ? 'Bạn' : msg.senderName}</strong>
                  <span>{formatDateTime(msg.createdAt)}</span>
                </span>
                <span className="chat-search-result-text">{highlight(messageSnippet(msg), keyword)}</span>
              </span>
            </button>
          ))
        )}
      </div>
    </aside>
  )
}
