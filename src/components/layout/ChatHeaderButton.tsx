import { useEffect, useState } from 'react'
import { MessageSquare } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { chatService, CHAT_UNREAD_CHANGED } from '../../services/chatService'
import { realtimeService } from '../../services/realtimeService'

export default function ChatHeaderButton() {
  const navigate = useNavigate()
  const [unreadCount, setUnreadCount] = useState<number>(0)

  useEffect(() => {
    // Start realtime connection
    realtimeService.connect()

    let active = true
    const fetchUnread = async () => {
      try {
        const res = await chatService.getTotalUnreadCount()
        if (active) setUnreadCount(res.unreadCount || 0)
      } catch {
        // Fallback silently if not authorized or network issue
      }
    }

    fetchUnread()

    const onUnreadChanged = () => {
      fetchUnread()
    }

    window.addEventListener(CHAT_UNREAD_CHANGED, onUnreadChanged)
    const interval = window.setInterval(fetchUnread, 45_000)

    return () => {
      active = false
      window.removeEventListener(CHAT_UNREAD_CHANGED, onUnreadChanged)
      window.clearInterval(interval)
    }
  }, [])

  const displayCount = unreadCount > 99 ? '99+' : unreadCount

  return (
    <button
      type="button"
      className="topbar-chat-btn"
      title="Tin nhắn"
      aria-label={`Tin nhắn (${unreadCount} chưa đọc)`}
      onClick={() => navigate('/chat')}
    >
      <MessageSquare size={18} aria-hidden="true" />
      {unreadCount > 0 && (
        <span className="topbar-chat-badge" aria-hidden="true">
          {displayCount}
        </span>
      )}
    </button>
  )
}

