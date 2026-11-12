import { useCallback, useEffect, useRef, useState } from 'react'
import { MessageSquare, Upload, X } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import ChatConfirmDialog from '../components/chat/ChatConfirmDialog'
import ChatConversationHeader from '../components/chat/ChatConversationHeader'
import ChatInfoPanel from '../components/chat/ChatInfoPanel'
import ChatInputBar, { type ChatInputBarHandle } from '../components/chat/ChatInputBar'
import ChatMessageList from '../components/chat/ChatMessageList'
import ChatSearchPanel from '../components/chat/ChatSearchPanel'
import ChatSidebar from '../components/chat/ChatSidebar'
import CreateGroupModal from '../components/chat/CreateGroupModal'
import { conversationTitle, mergeIncoming, newestConfirmedId, oldestConfirmedId, previewFor } from '../components/chat/chatUtils'
import { useAuth } from '../hooks/useAuth'
import { useChatLiveUpdates } from '../hooks/useChatLiveUpdates'
import { useFileDropZone } from '../hooks/useFileDropZone'
import { currentUserId as readCurrentUserId } from '../lib/currentUser'
import { toast } from '../lib/toast'
import { chatService } from '../services/chatService'
import { realtimeService } from '../services/realtimeService'
import type { ChatAttachmentUpload, ChatContact, ChatConversation, ChatMessage } from '../types'
import { generateClientMessageId } from '../utils/uuid'

const PAGE_SIZE = 30
/** Polling fallback period (ms); the conversation list refreshes every third tick (~12 s). */
const POLL_MS = 4000
const HIGHLIGHT_MS = 2600

type SidePanel = 'none' | 'search' | 'info'

export default function ChatPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { role } = useAuth()
  const canCreateGroup = role === 'TEACHER' || role === 'ADMIN'
  const currentUserId = readCurrentUserId()

  const [conversations, setConversations] = useState<ChatConversation[]>([])
  const [activeConversation, setActiveConversation] = useState<ChatConversation | null>(null)
  const [contacts, setContacts] = useState<ChatContact[]>([])
  const [messages, setMessages] = useState<ChatMessage[]>([])

  const [loading, setLoading] = useState(true)
  const [messagesLoading, setMessagesLoading] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [loadingNewer, setLoadingNewer] = useState(false)
  const [hasMoreBefore, setHasMoreBefore] = useState(false)
  const [hasMoreAfter, setHasMoreAfter] = useState(false)
  const [sending, setSending] = useState(false)
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null)
  const [showMobileChat, setShowMobileChat] = useState(false)

  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null)
  const [editing, setEditing] = useState<ChatMessage | null>(null)
  const [highlightId, setHighlightId] = useState<number | null>(null)
  const [sidePanel, setSidePanel] = useState<SidePanel>('none')
  const [showCreateGroup, setShowCreateGroup] = useState(false)
  const [recallTarget, setRecallTarget] = useState<ChatMessage | null>(null)
  const [recalling, setRecalling] = useState(false)
  const [clearTarget, setClearTarget] = useState<ChatConversation | null>(null)
  const [clearing, setClearing] = useState(false)

  // Latest values for async callbacks and event handlers that outlive a render.
  const activeRef = useRef<ChatConversation | null>(null)
  activeRef.current = activeConversation
  const messagesRef = useRef<ChatMessage[]>([])
  messagesRef.current = messages
  const hasMoreAfterRef = useRef(false)
  hasMoreAfterRef.current = hasMoreAfter
  const conversationsRef = useRef<ChatConversation[]>([])
  conversationsRef.current = conversations
  const inputRef = useRef<ChatInputBarHandle>(null)
  const highlightTimerRef = useRef<number | null>(null)
  // Bumped on every message load so a slow response for a previous conversation is ignored.
  const loadTokenRef = useRef(0)

  const drop = useFileDropZone(!!activeConversation?.canSend && !editing, files => inputRef.current?.addFiles(files))

  // ── Conversation list ───────────────────────────────────────────────────

  const patchConversation = useCallback((id: number, patch: (c: ChatConversation) => ChatConversation) => {
    setConversations(prev => prev.map(c => (c.id === id ? patch(c) : c)))
    setActiveConversation(prev => (prev && prev.id === id ? patch(prev) : prev))
  }, [])

  const upsertConversation = useCallback((conv: ChatConversation) => {
    setConversations(prev => (prev.some(c => c.id === conv.id) ? prev.map(c => (c.id === conv.id ? conv : c)) : [conv, ...prev]))
    setActiveConversation(prev => (prev && prev.id === conv.id ? conv : prev))
  }, [])

  const bumpConversation = useCallback(
    (convId: number, msg: ChatMessage, countUnread: boolean) => {
      setConversations(prev => {
        const index = prev.findIndex(c => c.id === convId)
        if (index === -1) return prev
        const target = prev[index]
        const updated: ChatConversation = {
          ...target,
          lastMessageId: msg.id,
          lastMessageSenderId: msg.senderId,
          lastMessageContent: previewFor(msg, target, currentUserId),
          lastMessageAt: msg.createdAt,
          unreadCount: countUnread ? (target.unreadCount || 0) + 1 : target.unreadCount,
        }
        return [updated, ...prev.slice(0, index), ...prev.slice(index + 1)]
      })
    },
    [currentUserId]
  )

  const advanceMyReadPointer = useCallback(
    (convId: number, messageId: number) => {
      patchConversation(convId, c => ({
        ...c,
        unreadCount: 0,
        myLastReadId: Math.max(c.myLastReadId ?? 0, messageId),
        members: c.members?.map(m => (m.userId === currentUserId ? { ...m, lastReadId: Math.max(m.lastReadId, messageId) } : m)),
      }))
    },
    [currentUserId, patchConversation]
  )

  const markShownAsRead = useCallback(
    (convId: number, list: ChatMessage[]) => {
      const newest = newestConfirmedId(list)
      if (!newest) return
      const conv = activeRef.current
      if (conv?.id === convId && (conv.myLastReadId ?? 0) >= newest && !conv.unreadCount) return
      chatService.markRead(convId, newest).catch(() => {})
      advanceMyReadPointer(convId, newest)
    },
    [advanceMyReadPointer]
  )

  const highlight = useCallback((id: number) => {
    setHighlightId(id)
    if (highlightTimerRef.current) window.clearTimeout(highlightTimerRef.current)
    highlightTimerRef.current = window.setTimeout(() => setHighlightId(null), HIGHLIGHT_MS)
  }, [])

  useEffect(() => () => {
    if (highlightTimerRef.current) window.clearTimeout(highlightTimerRef.current)
  }, [])

  const loadSidebarData = useCallback(async () => {
    setLoading(true)
    try {
      const [convRes, contactRes] = await Promise.all([
        chatService.getConversations(0, 50).catch(() => ({ content: [] as ChatConversation[] })),
        chatService.getContacts().catch(() => [] as ChatContact[]),
      ])
      const convList = Array.isArray(convRes?.content) ? convRes.content : []
      const contactList = Array.isArray(contactRes) ? contactRes : []
      setConversations(convList)
      setContacts(contactList)
      setActiveConversation(prev => {
        const fresh = prev && convList.find(c => c.id === prev.id)
        return fresh ? { ...fresh, unreadCount: 0 } : prev
      })
      return { convList, contactList }
    } finally {
      setLoading(false)
    }
  }, [])

  // ── Message windows ─────────────────────────────────────────────────────

  const loadLatest = useCallback(
    async (convId: number) => {
      const token = ++loadTokenRef.current
      setMessagesLoading(true)
      try {
        const list = (await chatService.getMessages(convId, { size: PAGE_SIZE })) ?? []
        if (token !== loadTokenRef.current) return
        setMessages(list)
        setHasMoreBefore(list.length >= PAGE_SIZE)
        setHasMoreAfter(false)
        markShownAsRead(convId, list)
      } catch {
        if (token === loadTokenRef.current) toast.error('Không thể tải tin nhắn')
      } finally {
        if (token === loadTokenRef.current) setMessagesLoading(false)
      }
    },
    [markShownAsRead]
  )

  const handleSelectConversation = useCallback(
    (conv: ChatConversation) => {
      const switching = activeRef.current?.id !== conv.id
      setActiveConversation(conv)
      setShowMobileChat(true)
      setSearchParams({ conversationId: String(conv.id) }, { replace: true })
      if (!switching) return
      setReplyTo(null)
      setEditing(null)
      setHighlightId(null)
      setMessages([])
      setSidePanel(p => (p === 'info' ? 'none' : p))
      loadLatest(conv.id)
    },
    [setSearchParams, loadLatest]
  )

  const handleSelectContact = useCallback(
    async (contact: ChatContact) => {
      if (!contact.canChat) {
        toast.warning(
          contact.cannotChatReason === 'PLAN_REQUIRED'
            ? 'Học viên cần nâng cấp gói Pro Max để sử dụng tính năng Chat'
            : 'Chưa đủ điều kiện chat với người dùng này'
        )
        return
      }
      try {
        const conv = await chatService.startConversation(contact.counterpartId)
        setConversations(prev => (prev.some(c => c.id === conv.id) ? prev : [conv, ...prev]))
        handleSelectConversation(conv)
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Không thể mở cuộc trò chuyện')
      }
    },
    [handleSelectConversation]
  )

  /** Shows a message in place when it is loaded, otherwise loads the messages around it first. */
  const jumpToMessage = useCallback(
    async (messageId: number) => {
      const conv = activeRef.current
      if (!conv) return
      if (messagesRef.current.some(m => m.id === messageId)) {
        highlight(messageId)
        return
      }
      const token = ++loadTokenRef.current
      setMessagesLoading(true)
      try {
        const around = await chatService.getMessagesAround(conv.id, messageId, 20)
        if (token !== loadTokenRef.current) return
        setMessages(around.messages || [])
        setHasMoreBefore(around.hasMoreBefore)
        setHasMoreAfter(around.hasMoreAfter)
        highlight(messageId)
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Không tìm thấy tin nhắn')
      } finally {
        if (token === loadTokenRef.current) setMessagesLoading(false)
      }
    },
    [highlight]
  )

  const handleLoadEarlier = async () => {
    const oldest = oldestConfirmedId(messages)
    if (!activeConversation || oldest == null || loadingMore) return
    setLoadingMore(true)
    try {
      const list = (await chatService.getMessages(activeConversation.id, { before: oldest, size: PAGE_SIZE })) ?? []
      setMessages(prev => [...list.filter(m => !prev.some(p => p.id === m.id)), ...prev])
      setHasMoreBefore(list.length >= PAGE_SIZE)
    } catch {
      toast.error('Không thể tải tin nhắn cũ hơn')
    } finally {
      setLoadingMore(false)
    }
  }

  const handleLoadNewer = async () => {
    if (!activeConversation || loadingNewer) return
    setLoadingNewer(true)
    try {
      const list = (await chatService.getMessages(activeConversation.id, { after: newestConfirmedId(messages), size: PAGE_SIZE })) ?? []
      const merged = mergeIncoming(messagesRef.current, list)
      setMessages(merged)
      if (list.length < PAGE_SIZE) {
        setHasMoreAfter(false)
        markShownAsRead(activeConversation.id, merged)
      }
    } catch {
      toast.error('Không thể tải tin nhắn mới hơn')
    } finally {
      setLoadingNewer(false)
    }
  }

  // ── Sending & message actions ───────────────────────────────────────────

  const sendOne = async (conv: ChatConversation, content: string, attachment?: ChatAttachmentUpload, reply?: ChatMessage | null) => {
    const clientMessageId = generateClientMessageId()
    const optimistic: ChatMessage = {
      id: Date.now() + Math.floor(Math.random() * 1000),
      conversationId: conv.id,
      senderId: currentUserId || 0,
      senderName: 'Tôi',
      senderAvatar: null,
      clientMessageId,
      content,
      attachmentUrl: attachment?.url || null,
      attachmentName: attachment?.name || null,
      attachmentType: attachment?.type || null,
      attachmentSize: attachment?.size || null,
      kind: 'USER',
      replyTo: reply
        ? {
            id: reply.id,
            senderId: reply.senderId,
            senderName: reply.senderName,
            content: reply.content,
            attachmentType: reply.attachmentType,
            attachmentName: reply.attachmentName,
            deleted: !!reply.deleted,
          }
        : null,
      createdAt: new Date().toISOString(),
      isMine: true,
      status: 'SENDING',
    }
    setMessages(prev => [...prev, optimistic])

    try {
      const sent = await chatService.sendMessage(conv.id, {
        clientMessageId,
        content,
        attachmentUrl: attachment?.url,
        attachmentName: attachment?.name,
        attachmentType: attachment?.type,
        attachmentSize: attachment?.size,
        replyToId: reply?.id,
      })
      setMessages(prev => mergeIncoming(prev, [sent]))
      bumpConversation(conv.id, sent, false)
      advanceMyReadPointer(conv.id, sent.id)
    } catch (err) {
      setMessages(prev => prev.map(m => (m.clientMessageId === clientMessageId ? { ...m, status: 'FAILED' } : m)))
      toast.error(err instanceof Error ? err.message : 'Gửi tin nhắn thất bại')
    }
  }

  const handleSendMessage = async (content: string, attachments: ChatAttachmentUpload[]) => {
    const conv = activeConversation
    if (!conv) return
    const reply = replyTo
    setReplyTo(null)
    setSending(true)
    try {
      // While an old window is shown, go back to the newest messages so the new one appears in context.
      if (hasMoreAfterRef.current) await loadLatest(conv.id)
      if (attachments.length === 0) {
        await sendOne(conv, content, undefined, reply)
      } else {
        // The text and the reply go with the first file; each further file is its own message, in order.
        for (let i = 0; i < attachments.length; i++) {
          await sendOne(conv, i === 0 ? content : '', attachments[i], i === 0 ? reply : null)
        }
      }
    } finally {
      setSending(false)
    }
  }

  const handleRetryMessage = async (msg: ChatMessage) => {
    const conv = activeConversation
    if (!conv) return
    setMessages(prev => prev.map(m => (m.clientMessageId === msg.clientMessageId ? { ...m, status: 'SENDING' } : m)))
    try {
      const sent = await chatService.sendMessage(conv.id, {
        clientMessageId: msg.clientMessageId,
        content: msg.content,
        attachmentUrl: msg.attachmentUrl || undefined,
        attachmentName: msg.attachmentName || undefined,
        attachmentType: msg.attachmentType || undefined,
        attachmentSize: msg.attachmentSize || undefined,
        replyToId: msg.replyTo?.id,
      })
      setMessages(prev => mergeIncoming(prev, [sent]))
      bumpConversation(conv.id, sent, false)
    } catch {
      setMessages(prev => prev.map(m => (m.clientMessageId === msg.clientMessageId ? { ...m, status: 'FAILED' } : m)))
      toast.error('Thử lại gửi tin nhắn thất bại')
    }
  }

  /** Replaces a message after an edit or a recall, including the quotes that point to it. */
  const applyUpdatedMessage = useCallback(
    (updated: ChatMessage) => {
      setMessages(prev =>
        prev.map(m => {
          if (m.id === updated.id) return { ...updated, status: undefined }
          if (m.replyTo?.id !== updated.id) return m
          return {
            ...m,
            replyTo: {
              ...m.replyTo,
              deleted: !!updated.deleted,
              content: updated.deleted ? null : updated.content,
              attachmentType: updated.deleted ? null : updated.attachmentType,
              attachmentName: updated.deleted ? null : updated.attachmentName,
            },
          }
        })
      )
      setConversations(prev =>
        prev.map(c =>
          c.id === updated.conversationId && c.lastMessageId === updated.id
            ? { ...c, lastMessageContent: previewFor(updated, c, currentUserId) }
            : c
        )
      )
      setReplyTo(prev => (prev?.id === updated.id ? (updated.deleted ? null : updated) : prev))
    },
    [currentUserId]
  )

  const handleSaveEdit = async (message: ChatMessage, content: string) => {
    setSending(true)
    try {
      applyUpdatedMessage(await chatService.editMessage(message.id, content))
      setEditing(null)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể sửa tin nhắn')
    } finally {
      setSending(false)
    }
  }

  const handleConfirmRecall = async () => {
    if (!recallTarget) return
    setRecalling(true)
    try {
      applyUpdatedMessage(await chatService.recallMessage(recallTarget.id))
      if (editing?.id === recallTarget.id) setEditing(null)
      setRecallTarget(null)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể thu hồi tin nhắn')
    } finally {
      setRecalling(false)
    }
  }

  const handleCopy = async (msg: ChatMessage) => {
    try {
      await navigator.clipboard.writeText(msg.content || '')
      toast.success('Đã sao chép tin nhắn')
    } catch {
      toast.error('Trình duyệt không cho phép sao chép')
    }
  }

  // ── Groups ──────────────────────────────────────────────────────────────

  const closeActiveConversation = useCallback(() => {
    setActiveConversation(null)
    setMessages([])
    setSidePanel('none')
    setShowMobileChat(false)
    setSearchParams({}, { replace: true })
  }, [setSearchParams])

  const refreshActiveConversation = useCallback(async () => {
    const conv = activeRef.current
    if (!conv) return
    let fresh: ChatConversation
    try {
      fresh = await chatService.getConversation(conv.id)
    } catch {
      closeActiveConversation() // removed from the group
      return
    }
    // Deleted on another of the user's devices: drop it here too.
    if ((fresh.myClearedBeforeId ?? 0) > (conv.myClearedBeforeId ?? 0)) {
      closeActiveConversation()
      return
    }
    upsertConversation({ ...fresh, unreadCount: 0 })
    if (hasMoreAfterRef.current) return
    // Pull the system note that describes the change.
    const newer = (await chatService.getMessages(conv.id, { after: newestConfirmedId(messagesRef.current), size: 50 }).catch(() => [])) ?? []
    if (newer.length > 0) {
      const merged = mergeIncoming(messagesRef.current, newer)
      setMessages(merged)
      markShownAsRead(conv.id, merged)
    }
  }, [closeActiveConversation, upsertConversation, markShownAsRead])

  const handleGroupCreated = (conv: ChatConversation) => {
    setShowCreateGroup(false)
    setConversations(prev => [conv, ...prev.filter(c => c.id !== conv.id)])
    handleSelectConversation(conv)
  }

  const handleLeftGroup = () => {
    const convId = activeRef.current?.id
    closeActiveConversation()
    if (convId) setConversations(prev => prev.filter(c => c.id !== convId))
  }

  const handleConfirmClear = async () => {
    if (!clearTarget) return
    const convId = clearTarget.id
    setClearing(true)
    try {
      await chatService.clearConversation(convId)
      setConversations(prev => prev.filter(c => c.id !== convId))
      if (activeRef.current?.id === convId) closeActiveConversation()
      setClearTarget(null)
      toast.success('Đã xóa đoạn chat')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể xóa đoạn chat')
    } finally {
      setClearing(false)
    }
  }

  // ── Initial load & live updates ─────────────────────────────────────────

  useEffect(() => {
    realtimeService.connect()
    loadSidebarData()
      .then(({ convList, contactList }) => {
        const convIdParam = Number(searchParams.get('conversationId'))
        const studentIdParam = Number(searchParams.get('studentId'))
        const byId = convIdParam ? convList.find(c => c.id === convIdParam) : undefined
        const byStudent = studentIdParam ? convList.find(c => c.counterpartId === studentIdParam) : undefined
        const contact = studentIdParam ? contactList.find(c => c.counterpartId === studentIdParam) : undefined

        if (byId || byStudent) handleSelectConversation((byId || byStudent)!)
        else if (contact) handleSelectContact(contact)
        // On phones the list is the first screen; on desktop open the latest conversation, as Messenger does.
        else if (convList.length > 0 && window.innerWidth > 768) handleSelectConversation(convList[0])
      })
      .catch(() => toast.error('Không thể tải danh sách cuộc trò chuyện'))
    // Mount only: this page rewrites the URL itself and must not reload everything when it does.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useChatLiveUpdates(
    {
      onMessage: (conversationId, message) => {
        const msg = { ...message, isMine: message.senderId === currentUserId }
        const isActive = activeRef.current?.id === conversationId
        const mine = msg.senderId === currentUserId
        if (conversationsRef.current.some(c => c.id === conversationId)) bumpConversation(conversationId, msg, !isActive && !mine)
        else loadSidebarData().catch(() => {})
        if (isActive && !hasMoreAfterRef.current) {
          const merged = mergeIncoming(messagesRef.current, [msg])
          setMessages(merged)
          if (!mine) markShownAsRead(conversationId, merged)
        }
      },
      onMessageUpdated: message => applyUpdatedMessage({ ...message, isMine: message.senderId === currentUserId }),
      onRead: (conversationId, readerId, lastReadMessageId) =>
        patchConversation(conversationId, c => ({
          ...c,
          members: c.members?.map(m => (m.userId === readerId ? { ...m, lastReadId: Math.max(m.lastReadId, lastReadMessageId) } : m)),
        })),
      onConversationChanged: conversationId => {
        loadSidebarData().catch(() => {})
        if (conversationId && activeRef.current?.id === conversationId) refreshActiveConversation()
      },
      onPoll: async tick => {
        const active = activeRef.current
        if (active && !hasMoreAfterRef.current) {
          const newer = await chatService.getMessages(active.id, { after: newestConfirmedId(messagesRef.current) || undefined, size: 50 })
          const before = messagesRef.current
          if (newer?.length && activeRef.current?.id === active.id) {
            const merged = mergeIncoming(before, newer)
            if (merged !== before) {
              setMessages(merged)
              bumpConversation(active.id, merged[merged.length - 1], false)
              markShownAsRead(active.id, merged)
            }
          }
        }
        if (tick % 3 === 0) {
          const res = await chatService.getConversations(0, 50)
          const activeId = activeRef.current?.id
          setConversations(res.content.map(c => (c.id === activeId ? { ...c, unreadCount: 0 } : c)))
          // Keeps "seen" pointers and permissions current even without WebSocket.
          const fresh = res.content.find(c => c.id === activeId)
          if (fresh) setActiveConversation(prev => (prev?.id === fresh.id ? { ...prev, ...fresh, unreadCount: 0 } : prev))
        }
      },
    },
    POLL_MS
  )

  // ── Render ──────────────────────────────────────────────────────────────

  return (
    <div className="chat-page-root">
      <div className={`chat-layout-wrapper ${showMobileChat ? 'show-chat' : 'show-sidebar'}`}>
        <ChatSidebar
          conversations={conversations}
          activeConversationId={activeConversation?.id || null}
          contacts={contacts}
          loading={loading}
          canCreateGroup={canCreateGroup}
          onSelectConversation={handleSelectConversation}
          onSelectContact={handleSelectContact}
          onRequestClear={setClearTarget}
          onCreateGroup={() => setShowCreateGroup(true)}
          onRefresh={() => loadSidebarData().catch(() => toast.error('Không thể tải danh sách cuộc trò chuyện'))}
        />

        <main className="chat-main-pane" {...drop.handlers}>
          {activeConversation ? (
            <>
              <section className="chat-main-column">
                <ChatConversationHeader
                  conversation={activeConversation}
                  sidePanel={sidePanel}
                  onBack={() => setShowMobileChat(false)}
                  onTogglePanel={panel => setSidePanel(p => (p === panel ? 'none' : panel))}
                />

                <ChatMessageList
                  conversation={activeConversation}
                  messages={messages}
                  loading={messagesLoading}
                  loadingMore={loadingMore}
                  loadingNewer={loadingNewer}
                  hasMoreBefore={hasMoreBefore}
                  hasMoreAfter={hasMoreAfter}
                  currentUserId={currentUserId}
                  highlightId={highlightId}
                  onLoadEarlier={handleLoadEarlier}
                  onLoadNewer={handleLoadNewer}
                  onJumpToLatest={() => loadLatest(activeConversation.id)}
                  onRetryMessage={handleRetryMessage}
                  onPreviewImage={setPreviewImageUrl}
                  onReply={msg => {
                    setEditing(null)
                    setReplyTo(msg)
                  }}
                  onEdit={msg => {
                    setReplyTo(null)
                    setEditing(msg)
                  }}
                  onRecall={setRecallTarget}
                  onCopy={handleCopy}
                  onJumpToMessage={jumpToMessage}
                />

                <ChatInputBar
                  ref={inputRef}
                  conversation={activeConversation}
                  sending={sending}
                  currentUserId={currentUserId}
                  replyTo={replyTo}
                  editing={editing}
                  onCancelReply={() => setReplyTo(null)}
                  onCancelEdit={() => setEditing(null)}
                  onSendMessage={handleSendMessage}
                  onSaveEdit={handleSaveEdit}
                />

                {drop.dragOver && (
                  <div className="chat-drop-overlay" aria-hidden="true">
                    <Upload size={30} />
                    <strong>Thả tệp để đính kèm</strong>
                    <span>Ảnh, PDF, Word, Excel, PowerPoint, MP4, MP3 — tối đa 25 MB/tệp</span>
                  </div>
                )}
              </section>

              {sidePanel === 'search' && (
                <ChatSearchPanel
                  conversation={activeConversation}
                  currentUserId={currentUserId}
                  activeResultId={highlightId}
                  onClose={() => setSidePanel('none')}
                  onSelectResult={jumpToMessage}
                />
              )}
              {sidePanel === 'info' && (
                <ChatInfoPanel
                  conversation={activeConversation}
                  currentUserId={currentUserId}
                  contacts={contacts}
                  onClose={() => setSidePanel('none')}
                  onOpenSearch={() => setSidePanel('search')}
                  onChanged={conv => {
                    upsertConversation({ ...conv, unreadCount: 0 })
                    refreshActiveConversation()
                  }}
                  onRefresh={refreshActiveConversation}
                  onLeft={handleLeftGroup}
                  onRequestClear={() => setClearTarget(activeConversation)}
                />
              )}
            </>
          ) : (
            <div className="chat-empty-state-pane">
              <div className="chat-empty-icon-circle">
                <MessageSquare size={36} aria-hidden="true" />
              </div>
              <h2>Kênh trao đổi học tập</h2>
              <p>
                Chọn một cuộc trò chuyện từ danh sách hoặc mở tab <strong>Danh bạ</strong> để kết nối trực tiếp với học viên
                và giáo viên.
              </p>
            </div>
          )}
        </main>
      </div>

      <CreateGroupModal open={showCreateGroup} contacts={contacts} onClose={() => setShowCreateGroup(false)} onCreated={handleGroupCreated} />

      <ChatConfirmDialog
        open={recallTarget !== null}
        busy={recalling}
        title="Thu hồi tin nhắn?"
        description="Tin nhắn sẽ bị thu hồi với mọi người trong cuộc trò chuyện. Hành động này không thể hoàn tác."
        confirmLabel="Thu hồi"
        onConfirm={handleConfirmRecall}
        onCancel={() => setRecallTarget(null)}
      />

      <ChatConfirmDialog
        open={clearTarget !== null}
        busy={clearing}
        title="Xóa đoạn chat?"
        description={
          <>
            Toàn bộ tin nhắn với <strong>{clearTarget ? conversationTitle(clearTarget) : ''}</strong> sẽ bị xóa ở phía bạn.
            Những người khác vẫn xem được. Nếu có tin nhắn mới, cuộc trò chuyện sẽ hiện lại. Hành động này không thể hoàn tác.
          </>
        }
        confirmLabel="Xóa đoạn chat"
        onConfirm={handleConfirmClear}
        onCancel={() => setClearTarget(null)}
      />

      {previewImageUrl && (
        <div className="chat-image-modal-overlay" onClick={() => setPreviewImageUrl(null)} role="dialog" aria-modal="true">
          <div className="chat-image-modal-content" onClick={e => e.stopPropagation()}>
            <button type="button" className="chat-image-modal-close" onClick={() => setPreviewImageUrl(null)} aria-label="Đóng">
              <X size={20} aria-hidden="true" />
            </button>
            <img src={previewImageUrl} alt="Xem ảnh phóng to" className="chat-image-modal-img" />
          </div>
        </div>
      )}
    </div>
  )
}
