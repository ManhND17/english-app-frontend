import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowLeft, Lock, MessageSquare, RotateCw, Sparkles, User, X } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import ChatInputBar from '../components/chat/ChatInputBar'
import ChatMessageList from '../components/chat/ChatMessageList'
import ChatSidebar from '../components/chat/ChatSidebar'
import { toast } from '../lib/toast'
import { chatService } from '../services/chatService'
import {
  REALTIME_CHAT_MESSAGE_EVENT,
  REALTIME_CHAT_READ_EVENT,
  realtimeService,
} from '../services/realtimeService'
import type {
  ChatAttachmentUpload,
  ChatContact,
  ChatConversation,
  ChatMessage,
  ChatMessageEventData,
  ChatReadEventData,
} from '../types'
import { generateClientMessageId } from '../utils/uuid'

function decodeJwtUserId(): number | null {
  try {
    const token = localStorage.getItem('english-app.accessToken')
    if (!token) return null
    const parts = token.split('.')
    if (parts.length < 2) return null
    const payload = JSON.parse(atob(parts[1]))
    if (typeof payload.userId === 'number') return payload.userId
    if (typeof payload.sub === 'string' && !isNaN(Number(payload.sub))) return Number(payload.sub)
    return null
  } catch {
    return null
  }
}

export default function ChatPage() {
  const [searchParams, setSearchParams] = useSearchParams()

  const [conversations, setConversations] = useState<ChatConversation[]>([])
  const [activeConversation, setActiveConversation] = useState<ChatConversation | null>(null)
  const [contacts, setContacts] = useState<ChatContact[]>([])
  const [messages, setMessages] = useState<ChatMessage[]>([])

  const [loading, setLoading] = useState(true)
  const [messagesLoading, setMessagesLoading] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMoreBefore, setHasMoreBefore] = useState(false)
  const [sending, setSending] = useState(false)
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null)
  const [showMobileChat, setShowMobileChat] = useState(false)

  const currentUserId = decodeJwtUserId()
  const activeConversationRef = useRef<ChatConversation | null>(null)
  activeConversationRef.current = activeConversation
  const messagesRef = useRef<ChatMessage[]>([])
  messagesRef.current = messages

  // 1. Load conversations & contacts
  const loadSidebarData = useCallback(async () => {
    setLoading(true)
    try {
      const [convRes, contactsRes] = await Promise.all([
        chatService.getConversations(0, 50).catch(() => ({ content: [] as ChatConversation[] })),
        chatService.getContacts().catch(() => [] as ChatContact[]),
      ])
      const convList = Array.isArray(convRes?.content) ? convRes.content : []
      const contactList = Array.isArray(contactsRes) ? contactsRes : []
      setConversations(convList)
      setContacts(contactList)
      return { convList, contactsRes: contactList }
    } catch {
      toast.error('Không thể tải danh sách cuộc trò chuyện')
      return { convList: [], contactsRes: [] }
    } finally {
      setLoading(false)
    }
  }, [])

  // 2. Select conversation and load messages
  const handleSelectConversation = useCallback(
    async (conv: ChatConversation) => {
      setActiveConversation(conv)
      setShowMobileChat(true)
      setSearchParams({ conversationId: String(conv.id) }, { replace: true })
      setMessagesLoading(true)

      try {
        const history = await chatService.getMessages(conv.id, { size: 30 })
        const safeHistory = Array.isArray(history) ? history : []
        setMessages(safeHistory)
        setHasMoreBefore(safeHistory.length >= 30)

        // Mark read if there are unread messages
        if (safeHistory.length > 0) {
          const newest = safeHistory[safeHistory.length - 1]
          chatService.markRead(conv.id, newest.id).catch(() => {})
          setConversations(prev =>
            prev.map(c => (c.id === conv.id ? { ...c, unreadCount: 0 } : c))
          )
        }
      } catch {
        toast.error('Không thể tải tin nhắn')
      } finally {
        setMessagesLoading(false)
      }
    },
    [setSearchParams]
  )

  // 3. Select contact -> start/get conversation
  const handleSelectContact = useCallback(
    async (contact: ChatContact) => {
      if (!contact.canChat) {
        toast.warning(
          contact.cannotChatReason === 'PLAN_REQUIRED'
            ? 'Học viên cần nâng cấp gói để sử dụng tính năng Chat'
            : 'Chưa đủ điều kiện chat với người dùng này'
        )
        return
      }

      try {
        const conv = await chatService.startConversation(contact.counterpartId)
        setConversations(prev => {
          const exists = prev.some(c => c.id === conv.id)
          return exists ? prev : [conv, ...prev]
        })
        handleSelectConversation(conv)
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Không thể mở cuộc trò chuyện')
      }
    },
    [handleSelectConversation]
  )

  // 4. Initial mount: load data & handle URL parameters
  useEffect(() => {
    realtimeService.connect()

    loadSidebarData().then(({ convList, contactsRes }) => {
      const convIdParam = searchParams.get('conversationId')
      const studentIdParam = searchParams.get('studentId')

      if (convIdParam) {
        const target = convList.find(c => c.id === Number(convIdParam))
        if (target) {
          handleSelectConversation(target)
          return
        }
      }

      if (studentIdParam) {
        const studentId = Number(studentIdParam)
        const matchedConv = convList.find(c => c.counterpartId === studentId)
        if (matchedConv) {
          handleSelectConversation(matchedConv)
          return
        }
        const matchedContact = contactsRes.find(c => c.counterpartId === studentId)
        if (matchedContact) {
          handleSelectContact(matchedContact)
          return
        }
      }

      // Default: select first conversation if available
      if (convList.length > 0 && !activeConversationRef.current) {
        handleSelectConversation(convList[0])
      }
    })
  }, [loadSidebarData, searchParams, handleSelectConversation, handleSelectContact])

  // 5. Realtime WebSocket events
  useEffect(() => {
    const handleNewMessage = (e: Event) => {
      const customEvent = e as CustomEvent<ChatMessageEventData>
      const { conversationId, message } = customEvent.detail || {}
      if (!conversationId || !message) return
      const currentActive = activeConversationRef.current

      // Update sidebar conversation preview & unread count
      setConversations(prev => {
        const index = prev.findIndex(c => c.id === conversationId)
        if (index === -1) {
          loadSidebarData()
          return prev
        }
        const target = prev[index]
        const isCurrentActive = currentActive?.id === conversationId
        const updated: ChatConversation = {
          ...target,
          lastMessageId: message.id,
          lastMessageContent: message.content,
          lastMessageAt: message.createdAt,
          unreadCount: isCurrentActive ? 0 : (target.unreadCount || 0) + 1,
        }
        const copy = [...prev]
        copy.splice(index, 1)
        return [updated, ...copy]
      })

      // If this message belongs to currently open conversation:
      if (currentActive?.id === conversationId) {
        setMessages(prev => {
          if (
            prev.some(
              m =>
                m.id === message.id ||
                (m.clientMessageId && m.clientMessageId === message.clientMessageId)
            )
          ) {
            return prev.map(m =>
              m.clientMessageId === message.clientMessageId ? { ...message, status: 'SENT' } : m
            )
          }
          return [...prev, message]
        })

        if (message.senderId !== currentUserId) {
          chatService.markRead(conversationId, message.id).catch(() => {})
        }
      }
    }

    const handleReadEvent = (e: Event) => {
      const customEvent = e as CustomEvent<ChatReadEventData>
      const { conversationId, lastReadMessageId } = customEvent.detail || {}
      if (!conversationId || !lastReadMessageId) return
      const currentActive = activeConversationRef.current

      if (currentActive?.id === conversationId) {
        setMessages(prev =>
          prev.map(m =>
            m.id <= lastReadMessageId ? { ...m, isReadByCounterpart: true } : m
          )
        )
      }
    }

    window.addEventListener(REALTIME_CHAT_MESSAGE_EVENT, handleNewMessage)
    window.addEventListener(REALTIME_CHAT_READ_EVENT, handleReadEvent)

    return () => {
      window.removeEventListener(REALTIME_CHAT_MESSAGE_EVENT, handleNewMessage)
      window.removeEventListener(REALTIME_CHAT_READ_EVENT, handleReadEvent)
    }
  }, [currentUserId, loadSidebarData])

  // 5b. Polling fallback: keeps the UI live even when the WebSocket push is unavailable
  // (e.g. WebSockets disabled on the host). When realtime works, this finds nothing new.
  useEffect(() => {
    const POLL_MS = 4000
    let cancelled = false
    let tick = 0

    const poll = async () => {
      tick += 1
      const active = activeConversationRef.current

      // (a) Pull new messages for the open conversation.
      if (active) {
        const realMessages = messagesRef.current.filter(
          m => m.status !== 'SENDING' && m.status !== 'FAILED'
        )
        const lastId = realMessages.length ? realMessages[realMessages.length - 1].id : 0
        try {
          const newer = await chatService.getMessages(active.id, { after: lastId, size: 50 })
          if (!cancelled && Array.isArray(newer) && newer.length > 0) {
            let newestAppended: ChatMessage | null = null
            setMessages(prev => {
              const existingIds = new Set(prev.map(m => m.id))
              const toAdd = newer.filter(
                m =>
                  !existingIds.has(m.id) &&
                  !prev.some(p => p.clientMessageId && p.clientMessageId === m.clientMessageId)
              )
              if (toAdd.length === 0) return prev
              newestAppended = toAdd[toAdd.length - 1]
              return [...prev, ...toAdd]
            })
            if (newestAppended) {
              const newest = newestAppended as ChatMessage
              if (newest.senderId !== currentUserId) {
                chatService.markRead(active.id, newest.id).catch(() => {})
              }
              setConversations(prev => {
                const idx = prev.findIndex(c => c.id === active.id)
                if (idx === -1) return prev
                const target = prev[idx]
                const updated: ChatConversation = {
                  ...target,
                  lastMessageId: newest.id,
                  lastMessageContent: newest.content || target.lastMessageContent,
                  lastMessageAt: newest.createdAt,
                  unreadCount: 0,
                }
                const copy = [...prev]
                copy.splice(idx, 1)
                return [updated, ...copy]
              })
            }
          }
        } catch {
          // ignore transient errors
        }
      }

      // (b) Every ~12s refresh the conversation list so new conversations / previews / unread update.
      if (tick % 3 === 0) {
        try {
          const res = await chatService.getConversations(0, 50)
          if (!cancelled && Array.isArray(res?.content)) {
            const activeId = activeConversationRef.current?.id
            setConversations(res.content.map(c => (c.id === activeId ? { ...c, unreadCount: 0 } : c)))
          }
        } catch {
          // ignore transient errors
        }
      }
    }

    const interval = window.setInterval(poll, POLL_MS)
    return () => {
      cancelled = true
      window.clearInterval(interval)
    }
  }, [currentUserId])

  // 6. Load earlier messages
  const handleLoadEarlier = async () => {
    if (!activeConversation || messages.length === 0 || loadingMore) return
    const oldestId = messages[0].id
    setLoadingMore(true)
    try {
      const earlier = await chatService.getMessages(activeConversation.id, {
        before: oldestId,
        size: 30,
      })
      const safeEarlier = Array.isArray(earlier) ? earlier : []
      setMessages(prev => [...safeEarlier, ...prev])
      setHasMoreBefore(safeEarlier.length >= 30)
    } catch {
      toast.error('Không thể tải tin nhắn cũ hơn')
    } finally {
      setLoadingMore(false)
    }
  }

  // 7. Send message with Optimistic UI
  const handleSendMessage = async (content: string, attachment?: ChatAttachmentUpload) => {
    if (!activeConversation) return
    const clientMsgId = generateClientMessageId()

    const optimisticMessage: ChatMessage = {
      id: Date.now(),
      conversationId: activeConversation.id,
      senderId: currentUserId || 0,
      senderName: 'Tôi',
      senderAvatar: null,
      clientMessageId: clientMsgId,
      content,
      attachmentUrl: attachment?.url || null,
      attachmentName: attachment?.name || null,
      attachmentType: attachment?.type || null,
      attachmentSize: attachment?.size || null,
      createdAt: new Date().toISOString(),
      isMine: true,
      isReadByCounterpart: false,
      status: 'SENDING',
    }

    setMessages(prev => [...prev, optimisticMessage])
    setSending(true)

    try {
      const sent = await chatService.sendMessage(activeConversation.id, {
        clientMessageId: clientMsgId,
        content,
        attachmentUrl: attachment?.url,
        attachmentName: attachment?.name,
        attachmentType: attachment?.type,
        attachmentSize: attachment?.size,
      })

      setMessages(prev =>
        prev.map(m => (m.clientMessageId === clientMsgId ? { ...sent, status: 'SENT' } : m))
      )

      setConversations(prev => {
        const index = prev.findIndex(c => c.id === activeConversation.id)
        if (index === -1) return prev
        const target = prev[index]
        const updated: ChatConversation = {
          ...target,
          lastMessageId: sent.id,
          lastMessageContent: sent.content,
          lastMessageAt: sent.createdAt,
        }
        const copy = [...prev]
        copy.splice(index, 1)
        return [updated, ...copy]
      })
    } catch (err) {
      setMessages(prev =>
        prev.map(m => (m.clientMessageId === clientMsgId ? { ...m, status: 'FAILED' } : m))
      )
      toast.error(err instanceof Error ? err.message : 'Gửi tin nhắn thất bại')
    } finally {
      setSending(false)
    }
  }

  // 8. Retry failed message
  const handleRetryMessage = async (msg: ChatMessage) => {
    if (!activeConversation) return
    setMessages(prev =>
      prev.map(m => (m.clientMessageId === msg.clientMessageId ? { ...m, status: 'SENDING' } : m))
    )
    try {
      const sent = await chatService.sendMessage(activeConversation.id, {
        clientMessageId: msg.clientMessageId,
        content: msg.content,
        attachmentUrl: msg.attachmentUrl || undefined,
        attachmentName: msg.attachmentName || undefined,
        attachmentType: msg.attachmentType || undefined,
        attachmentSize: msg.attachmentSize || undefined,
      })
      setMessages(prev =>
        prev.map(m => (m.clientMessageId === msg.clientMessageId ? { ...sent, status: 'SENT' } : m))
      )
    } catch {
      setMessages(prev =>
        prev.map(m => (m.clientMessageId === msg.clientMessageId ? { ...m, status: 'FAILED' } : m))
      )
      toast.error('Thử lại gửi tin nhắn thất bại')
    }
  }

  return (
    <div className="chat-page-root">
      <div className={`chat-layout-wrapper ${showMobileChat ? 'show-chat' : 'show-sidebar'}`}>
        <ChatSidebar
          conversations={conversations}
          activeConversationId={activeConversation?.id || null}
          contacts={contacts}
          loading={loading}
          currentUserId={currentUserId}
          onSelectConversation={handleSelectConversation}
          onSelectContact={handleSelectContact}
          onRefresh={loadSidebarData}
        />

        <main className="chat-main-pane">
          {activeConversation ? (
            <>
              <header className="chat-main-header">
                <div className="chat-header-user-info">
                  <button
                    type="button"
                    className="chat-mobile-back-btn"
                    onClick={() => setShowMobileChat(false)}
                    aria-label="Quay lại danh bạ"
                  >
                    <ArrowLeft size={18} aria-hidden="true" />
                  </button>

                  <div className="chat-avatar-wrap">
                    {activeConversation.counterpartAvatar ? (
                      <img
                        src={activeConversation.counterpartAvatar}
                        alt=""
                        className="chat-avatar-img"
                      />
                    ) : (
                      <div className="chat-avatar-placeholder">
                        <User size={18} aria-hidden="true" />
                      </div>
                    )}
                  </div>

                  <div className="chat-header-text">
                    <strong className="chat-header-title">
                      {activeConversation.counterpartName || 'Người dùng'}
                    </strong>
                    <span className="chat-header-sub">
                      {activeConversation.counterpartRole === 'TEACHER'
                        ? 'Giáo viên phụ trách'
                        : activeConversation.counterpartRole === 'ADMIN'
                          ? 'Quản trị viên'
                          : 'Học viên'}
                    </span>
                  </div>
                </div>

                <div className="chat-header-actions">
                  {!activeConversation.canSend && (
                    <span className="chat-header-readonly-tag">
                      <Lock size={12} aria-hidden="true" /> Cuộc trò chuyện chỉ đọc
                    </span>
                  )}
                </div>
              </header>

              <ChatMessageList
                conversation={activeConversation}
                messages={messages}
                loading={messagesLoading}
                loadingMore={loadingMore}
                hasMoreBefore={hasMoreBefore}
                currentUserId={currentUserId}
                onLoadEarlier={handleLoadEarlier}
                onRetryMessage={handleRetryMessage}
                onPreviewImage={url => setPreviewImageUrl(url)}
              />

              <ChatInputBar
                conversation={activeConversation}
                sending={sending}
                onSendMessage={handleSendMessage}
              />
            </>
          ) : (
            <div className="chat-empty-state-pane">
              <div className="chat-empty-icon-circle">
                <MessageSquare size={36} aria-hidden="true" />
              </div>
              <h2>Kênh trao đổi học tập</h2>
              <p>
                Chọn một cuộc trò chuyện từ danh sách hoặc mở tab <strong>Danh bạ</strong> để kết nối trực tiếp với học viên và giáo viên.
              </p>
            </div>
          )}
        </main>
      </div>

      {previewImageUrl && (
        <div
          className="chat-image-modal-overlay"
          onClick={() => setPreviewImageUrl(null)}
          role="dialog"
          aria-modal="true"
        >
          <div className="chat-image-modal-content" onClick={e => e.stopPropagation()}>
            <button
              type="button"
              className="chat-image-modal-close"
              onClick={() => setPreviewImageUrl(null)}
              aria-label="Đóng"
            >
              <X size={20} aria-hidden="true" />
            </button>
            <img src={previewImageUrl} alt="Xem ảnh phóng to" className="chat-image-modal-img" />
          </div>
        </div>
      )}
    </div>
  )
}
