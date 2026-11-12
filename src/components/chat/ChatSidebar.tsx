import { useMemo, useState } from 'react'
import { Lock, MessageSquare, RotateCw, Search, Sparkles, User, Users } from 'lucide-react'
import type { ChatContact, ChatConversation } from '../../types'

export interface ChatSidebarProps {
  conversations: ChatConversation[]
  activeConversationId: number | null
  contacts: ChatContact[]
  loading: boolean
  currentUserId: number | null
  onSelectConversation: (conversation: ChatConversation) => void
  onSelectContact: (contact: ChatContact) => void
  onRefresh: () => void
}

type SidebarTab = 'conversations' | 'contacts'

function formatMessageTime(dateStr: string | null): string {
  if (!dateStr) return ''
  try {
    const d = new Date(dateStr)
    const now = new Date()
    const isToday = d.toDateString() === now.toDateString()
    if (isToday) {
      return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
    }
    return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })
  } catch {
    return ''
  }
}

export default function ChatSidebar({
  conversations = [],
  activeConversationId,
  contacts = [],
  loading,
  onSelectConversation,
  onSelectContact,
  onRefresh,
}: ChatSidebarProps) {
  const [tab, setTab] = useState<SidebarTab>('conversations')
  const [search, setSearch] = useState('')

  const safeConversations = Array.isArray(conversations) ? conversations : []
  const safeContacts = Array.isArray(contacts) ? contacts : []

  const totalUnread = useMemo(
    () => safeConversations.reduce((sum, c) => sum + (c.unreadCount || 0), 0),
    [safeConversations]
  )

  const filteredConversations = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return safeConversations
    return safeConversations.filter(c => {
      const name = (c.counterpartName || '').toLowerCase()
      const lastMsg = (c.lastMessageContent || '').toLowerCase()
      return name.includes(q) || lastMsg.includes(q)
    })
  }, [safeConversations, search])

  const filteredContacts = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return safeContacts
    return safeContacts.filter(c => {
      const name = (c.fullName || '').toLowerCase()
      const email = (c.email || '').toLowerCase()
      const courses = Array.isArray(c.courseNames)
        ? c.courseNames.some(cName => (cName || '').toLowerCase().includes(q))
        : false
      return name.includes(q) || email.includes(q) || courses
    })
  }, [safeContacts, search])

  return (
    <aside className="chat-sidebar">
      <div className="chat-sidebar-header">
        <div className="chat-sidebar-title-row">
          <div className="chat-sidebar-brand-badge">
            <MessageSquare size={14} aria-hidden="true" />
            <span>Tin nhắn trao đổi</span>
          </div>
          <button
            type="button"
            className="chat-sidebar-refresh-btn"
            title="Làm mới"
            aria-label="Làm mới danh sách"
            onClick={onRefresh}
            disabled={loading}
          >
            <RotateCw size={14} className={loading ? 'chat-spin' : ''} aria-hidden="true" />
          </button>
        </div>

        <div className="chat-sidebar-tabs">
          <button
            type="button"
            className={`chat-tab-btn ${tab === 'conversations' ? 'active' : ''}`}
            onClick={() => setTab('conversations')}
          >
            <MessageSquare size={14} aria-hidden="true" />
            <span>Hội thoại</span>
            {totalUnread > 0 && <span className="chat-tab-badge">{totalUnread}</span>}
          </button>
          <button
            type="button"
            className={`chat-tab-btn ${tab === 'contacts' ? 'active' : ''}`}
            onClick={() => setTab('contacts')}
          >
            <Users size={14} aria-hidden="true" />
            <span>Danh bạ</span>
            <span className="chat-tab-count">{safeContacts.length}</span>
          </button>
        </div>

        <div className="chat-search-wrap">
          <Search size={14} className="chat-search-icon" aria-hidden="true" />
          <input
            type="text"
            className="chat-search-input"
            placeholder={tab === 'conversations' ? 'Tìm tin nhắn hoặc tên…' : 'Tìm học viên, giáo viên…'}
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          {search && (
            <button
              type="button"
              className="chat-search-clear"
              onClick={() => setSearch('')}
              aria-label="Xóa tìm kiếm"
            >
              ×
            </button>
          )}
        </div>
      </div>

      <div className="chat-sidebar-list">
        {loading && safeConversations.length === 0 && safeContacts.length === 0 ? (
          <div className="chat-sidebar-loading">
            <RotateCw size={18} className="chat-spin" aria-hidden="true" />
            <span>Đang tải danh bạ…</span>
          </div>
        ) : tab === 'conversations' ? (
          filteredConversations.length === 0 ? (
            <div className="chat-sidebar-empty">
              <MessageSquare size={24} aria-hidden="true" />
              <strong>{search ? 'Không tìm thấy cuộc trò chuyện' : 'Chưa có cuộc trò chuyện nào'}</strong>
              <span>
                {search ? 'Thử tìm với từ khóa khác' : 'Chọn mục "Danh bạ" để bắt đầu nhắn tin với học viên.'}
              </span>
            </div>
          ) : (
            filteredConversations.map(conv => {
              const isActive = conv.id === activeConversationId
              const isUnread = (conv.unreadCount || 0) > 0

              return (
                <button
                  key={conv.id}
                  type="button"
                  className={`chat-conv-card ${isActive ? 'active' : ''} ${isUnread ? 'unread' : ''}`}
                  onClick={() => onSelectConversation(conv)}
                >
                  <div className="chat-avatar-wrap">
                    {conv.counterpartAvatar ? (
                      <img src={conv.counterpartAvatar} alt="" className="chat-avatar-img" />
                    ) : (
                      <div className="chat-avatar-placeholder">
                        <User size={16} aria-hidden="true" />
                      </div>
                    )}
                  </div>

                  <div className="chat-conv-info">
                    <div className="chat-conv-top">
                      <strong className="chat-conv-name">{conv.counterpartName || 'Người dùng'}</strong>
                      <span className="chat-conv-time">{formatMessageTime(conv.lastMessageAt)}</span>
                    </div>

                    <div className="chat-conv-bottom">
                      <p className="chat-conv-preview">
                        {conv.lastMessageContent || 'Chưa có tin nhắn'}
                      </p>
                      <div className="chat-conv-badges">
                        {!conv.canSend && (
                          <span className="chat-badge-readonly" title="Cuộc trò chuyện chỉ đọc">
                            <Lock size={10} aria-hidden="true" /> Chỉ đọc
                          </span>
                        )}
                        {conv.unreadCount > 0 && (
                          <span className="chat-conv-unread-pill">{conv.unreadCount}</span>
                        )}
                      </div>
                    </div>
                  </div>
                </button>
              )
            })
          )
        ) : filteredContacts.length === 0 ? (
          <div className="chat-sidebar-empty">
            <Users size={24} aria-hidden="true" />
            <strong>{search ? 'Không tìm thấy liên hệ' : 'Chưa có liên hệ nào'}</strong>
            <span>Học viên thuộc các lớp học đang hoạt động sẽ xuất hiện ở đây.</span>
          </div>
        ) : (
          filteredContacts.map(contact => {
            const courseDisplay = Array.isArray(contact.courseNames)
              ? contact.courseNames.join(', ')
              : ''

            return (
              <button
                key={contact.counterpartId}
                type="button"
                className={`chat-contact-card ${!contact.canChat ? 'disabled' : ''}`}
                onClick={() => onSelectContact(contact)}
                title={!contact.canChat ? 'Chưa đủ điều kiện nhắn tin' : undefined}
              >
                <div className="chat-avatar-wrap">
                  {contact.avatarUrl ? (
                    <img src={contact.avatarUrl} alt="" className="chat-avatar-img" />
                  ) : (
                    <div className="chat-avatar-placeholder">
                      <User size={16} aria-hidden="true" />
                    </div>
                  )}
                </div>

                <div className="chat-contact-info">
                  <div className="chat-contact-top">
                    <strong className="chat-contact-name">{contact.fullName}</strong>
                    <span className="chat-contact-role">
                      {contact.role === 'TEACHER'
                        ? 'Giáo viên'
                        : contact.role === 'ADMIN'
                          ? 'Quản trị viên'
                          : 'Học viên'}
                    </span>
                  </div>
                  <div className="chat-contact-meta">
                    <span className="chat-contact-courses">{courseDisplay || contact.email}</span>
                  </div>
                  {!contact.canChat && (
                    <span className="chat-badge-plan-required">
                      {contact.cannotChatReason === 'PLAN_REQUIRED' ? 'Cần nâng cấp gói' : 'Chưa mở quyền'}
                    </span>
                  )}
                </div>
              </button>
            )
          })
        )}
      </div>
    </aside>
  )
}
