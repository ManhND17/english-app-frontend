import { useEffect, useRef, useState } from 'react'
import { Lock, MoreHorizontal, Trash2 } from 'lucide-react'
import type { ChatConversation } from '../../types'
import ChatAvatar from './ChatAvatar'
import { conversationAvatar, conversationTitle, isGroupConversation } from './chatUtils'

interface Props {
  conversation: ChatConversation
  active: boolean
  onSelect: (conversation: ChatConversation) => void
  onRequestClear: (conversation: ChatConversation) => void
}

function formatMessageTime(dateStr: string | null): string {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return ''
  if (d.toDateString() === new Date().toDateString()) {
    return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
  }
  return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })
}

export default function ChatConversationItem({ conversation: conv, active, onSelect, onRequestClear }: Props) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [openUp, setOpenUp] = useState(false)
  const anchorRef = useRef<HTMLDivElement>(null)
  const unread = (conv.unreadCount || 0) > 0

  const toggleMenu = () => {
    if (!menuOpen) {
      const list = anchorRef.current?.closest('.chat-sidebar-list')
      const anchor = anchorRef.current?.getBoundingClientRect()
      // Room needed below the button for the one-item menu (px).
      setOpenUp(!!list && !!anchor && list.getBoundingClientRect().bottom - anchor.bottom < 64)
    }
    setMenuOpen(open => !open)
  }

  useEffect(() => {
    if (!menuOpen) return
    const onPointer = (e: MouseEvent) => {
      if (!anchorRef.current?.contains(e.target as Node)) setMenuOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('mousedown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [menuOpen])

  return (
    <div className={`chat-conv-item ${menuOpen ? 'menu-open' : ''}`}>
      <button
        type="button"
        className={`chat-conv-card ${active ? 'active' : ''} ${unread ? 'unread' : ''}`}
        onClick={() => onSelect(conv)}
      >
        <div className="chat-avatar-wrap">
          <ChatAvatar src={conversationAvatar(conv)} group={isGroupConversation(conv)} />
        </div>
        <div className="chat-conv-info">
          <div className="chat-conv-top">
            <strong className="chat-conv-name">{conversationTitle(conv)}</strong>
            <span className="chat-conv-time">{formatMessageTime(conv.lastMessageAt)}</span>
          </div>
          <div className="chat-conv-bottom">
            <p className="chat-conv-preview">{conv.lastMessageContent || 'Chưa có tin nhắn'}</p>
            <div className="chat-conv-badges">
              {!conv.canSend && (
                <span className="chat-badge-readonly" title="Cuộc trò chuyện chỉ đọc">
                  <Lock size={10} aria-hidden="true" /> Chỉ đọc
                </span>
              )}
              {unread && <span className="chat-conv-unread-pill">{conv.unreadCount}</span>}
            </div>
          </div>
        </div>
      </button>

      <div className="chat-conv-more" ref={anchorRef}>
        <button
          type="button"
          className="chat-conv-more-btn"
          title="Tùy chọn"
          aria-label={`Tùy chọn cho ${conversationTitle(conv)}`}
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          onClick={toggleMenu}
        >
          <MoreHorizontal size={16} aria-hidden="true" />
        </button>
        {menuOpen && (
          <div className={`chat-msg-menu chat-conv-menu ${openUp ? 'up' : ''}`} role="menu">
            <button
              type="button"
              role="menuitem"
              className="danger"
              onClick={() => {
                setMenuOpen(false)
                onRequestClear(conv)
              }}
            >
              <Trash2 size={14} aria-hidden="true" /> Xóa đoạn chat
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
