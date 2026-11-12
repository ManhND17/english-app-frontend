import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ArrowDown, RotateCw } from 'lucide-react'
import type { ChatConversation, ChatMember, ChatMessage } from '../../types'
import ChatAvatar from './ChatAvatar'
import ChatMessageRow from './ChatMessageRow'
import { formatTimeStamp, isConfirmed, isGroupConversation, isMineMessage, otherMembers } from './chatUtils'

interface Props {
  conversation: ChatConversation
  messages: ChatMessage[]
  loading: boolean
  loadingMore: boolean
  loadingNewer: boolean
  hasMoreBefore: boolean
  hasMoreAfter: boolean
  currentUserId: number | null
  highlightId: number | null
  onLoadEarlier: () => void
  onLoadNewer: () => void
  onJumpToLatest: () => void
  onRetryMessage: (message: ChatMessage) => void
  onPreviewImage: (url: string) => void
  onReply: (message: ChatMessage) => void
  onEdit: (message: ChatMessage) => void
  onRecall: (message: ChatMessage) => void
  onCopy: (message: ChatMessage) => void
  onJumpToMessage: (messageId: number) => void
}

const NEAR_BOTTOM_PX = 120
/** A pause longer than this starts a new time stamp and a new run of bubbles, as Messenger does. */
const TIME_GAP_MS = 15 * 60 * 1000

type Row = { kind: 'stamp'; key: string; label: string } | { kind: 'message'; key: string; msg: ChatMessage }

export default function ChatMessageList({
  conversation,
  messages = [],
  loading,
  loadingMore,
  loadingNewer,
  hasMoreBefore,
  hasMoreAfter,
  currentUserId,
  highlightId,
  onLoadEarlier,
  onLoadNewer,
  onJumpToLatest,
  onRetryMessage,
  onPreviewImage,
  onReply,
  onEdit,
  onRecall,
  onCopy,
  onJumpToMessage,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const prevRef = useRef({ convId: -1, firstId: 0, lastId: 0, count: 0, scrollHeight: 0, scrollTop: 0 })
  const nearBottomRef = useRef(true)
  const scrolledHighlightRef = useRef<number | null>(null)
  const [showJumpButton, setShowJumpButton] = useState(false)
  const [menuFor, setMenuFor] = useState<number | null>(null)

  const isGroup = isGroupConversation(conversation)
  const isReadOnly = conversation.canSend === false
  const others = useMemo(() => otherMembers(conversation, currentUserId), [conversation, currentUserId])

  const handleScroll = () => {
    const el = containerRef.current
    if (!el) return
    nearBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < NEAR_BOTTOM_PX
    prevRef.current.scrollTop = el.scrollTop
    prevRef.current.scrollHeight = el.scrollHeight
    setShowJumpButton(!nearBottomRef.current || hasMoreAfter)
  }

  // Images and videos get their height only once loaded, pushing the newest messages out of view; follow
  // them if the reader was at the bottom. Load events do not bubble, so this listens in the capture phase.
  const handleMediaLoaded = () => {
    const el = containerRef.current
    if (el && highlightId == null && nearBottomRef.current) el.scrollTop = el.scrollHeight
  }

  // Runs before paint so the view never flashes at the wrong position.
  useLayoutEffect(() => {
    const el = containerRef.current
    if (!el) return
    const prev = prevRef.current
    const firstId = messages[0]?.id ?? 0
    const lastId = messages[messages.length - 1]?.id ?? 0
    const highlightInView = highlightId != null && messages.some(m => m.id === highlightId)

    if (prev.convId !== conversation.id || prev.count === 0) {
      if (!highlightInView) {
        el.scrollTop = el.scrollHeight
        nearBottomRef.current = true
      }
    } else if (firstId !== prev.firstId && lastId === prev.lastId) {
      // Older messages were prepended: keep the same messages under the viewport.
      el.scrollTop = el.scrollHeight - prev.scrollHeight + prev.scrollTop
    } else if (lastId !== prev.lastId && !highlightInView) {
      const last = messages[messages.length - 1]
      if (nearBottomRef.current || (last && isMineMessage(last, currentUserId))) {
        el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
      }
    }

    prevRef.current = {
      convId: conversation.id,
      firstId,
      lastId,
      count: messages.length,
      scrollHeight: el.scrollHeight,
      scrollTop: el.scrollTop,
    }
  }, [messages, conversation.id, currentUserId, highlightId])

  useEffect(() => {
    if (highlightId == null) {
      scrolledHighlightRef.current = null
      return
    }
    if (scrolledHighlightRef.current === highlightId) return
    const target = containerRef.current?.querySelector<HTMLElement>(`[data-message-id="${highlightId}"]`)
    if (target) {
      target.scrollIntoView({ block: 'center' })
      scrolledHighlightRef.current = highlightId
    }
  }, [highlightId, messages])

  useEffect(() => {
    setShowJumpButton(hasMoreAfter)
    setMenuFor(null)
  }, [hasMoreAfter, conversation.id])

  // Each other member's avatar sits under the newest loaded message they have read. As in Messenger it is
  // left out when that message is their own: having sent it, they have obviously seen everything before it.
  const readersByMessageId = useMemo(() => {
    const map = new Map<number, ChatMember[]>()
    const confirmed = messages.filter(isConfirmed)
    for (const member of others) {
      if (!member.lastReadId) continue
      for (let i = confirmed.length - 1; i >= 0; i--) {
        const m = confirmed[i]
        if (m.id <= member.lastReadId) {
          if (m.senderId !== member.userId) map.set(m.id, [...(map.get(m.id) ?? []), member])
          break
        }
      }
    }
    return map
  }, [messages, others])

  // "Đã gửi" shows only while the conversation ends with my message and nobody has read it yet.
  const unreadOwnTailId = useMemo(() => {
    const confirmed = messages.filter(m => isConfirmed(m) && m.kind !== 'SYSTEM')
    const last = confirmed[confirmed.length - 1]
    return last && isMineMessage(last, currentUserId) ? last.id : null
  }, [messages, currentUserId])

  const rows = useMemo(() => {
    const list: Row[] = []
    let prevTime = 0
    for (const msg of messages) {
      const t = new Date(msg.createdAt).getTime()
      if (!prevTime || t - prevTime > TIME_GAP_MS) {
        list.push({ kind: 'stamp', key: `stamp-${msg.clientMessageId || msg.id}`, label: formatTimeStamp(msg.createdAt) })
      }
      list.push({ kind: 'message', key: msg.clientMessageId || String(msg.id), msg })
      prevTime = t
    }
    return list
  }, [messages])

  const sameRun = (a: Row | undefined, b: Row | undefined) =>
    a?.kind === 'message' && b?.kind === 'message' && a.msg.kind !== 'SYSTEM' && b.msg.kind !== 'SYSTEM' && a.msg.senderId === b.msg.senderId

  const statusLabelFor = (msg: ChatMessage) =>
    msg.id === unreadOwnTailId && !readersByMessageId.has(msg.id) ? 'Đã gửi' : null

  const renderBody = () => {
    if (loading && messages.length === 0) {
      return (
        <div className="chat-messages-loading">
          <RotateCw size={24} className="chat-spin" aria-hidden="true" />
          <span>Đang tải cuộc trò chuyện…</span>
        </div>
      )
    }
    if (messages.length === 0) {
      return (
        <div className="chat-messages-empty">
          <ChatAvatar src={conversation.avatarUrl || conversation.counterpartAvatar} group={isGroup} size={72} />
          <h3>{conversation.name || conversation.counterpartName || 'Người dùng'}</h3>
          <p>{isReadOnly ? 'Cuộc trò chuyện đang ở chế độ chỉ đọc.' : 'Hãy gửi lời chào đầu tiên để bắt đầu trao đổi học tập!'}</p>
        </div>
      )
    }
    return rows.map((row, i) => {
      if (row.kind === 'stamp') {
        return (
          <div key={row.key} className="chat-time-stamp">
            {row.label}
          </div>
        )
      }
      const msg = row.msg
      if (msg.kind === 'SYSTEM') {
        return (
          <div key={row.key} data-message-id={msg.id} className="chat-system-row">
            {msg.content}
          </div>
        )
      }
      const mine = isMineMessage(msg, currentUserId)
      return (
        <ChatMessageRow
          key={row.key}
          message={msg}
          mine={mine}
          isGroup={isGroup}
          isReadOnly={isReadOnly}
          isFirstOfGroup={!sameRun(rows[i - 1], row)}
          isLastOfGroup={!sameRun(row, rows[i + 1])}
          highlighted={highlightId === msg.id}
          menuOpen={menuFor === msg.id}
          currentUserId={currentUserId}
          readers={readersByMessageId.get(msg.id) ?? []}
          statusLabel={mine ? statusLabelFor(msg) : null}
          onToggleMenu={open => setMenuFor(open ? msg.id : null)}
          onRetry={onRetryMessage}
          onPreviewImage={onPreviewImage}
          onReply={onReply}
          onEdit={onEdit}
          onRecall={onRecall}
          onCopy={onCopy}
          onJumpToMessage={onJumpToMessage}
        />
      )
    })
  }

  return (
    <div className="chat-messages-wrap">
      <div
        className="chat-messages-container chat-scroll"
        ref={containerRef}
        onScroll={handleScroll}
        onLoadCapture={handleMediaLoaded}
        onLoadedMetadataCapture={handleMediaLoaded}
      >
        {hasMoreBefore && (
          <div className="chat-load-earlier-wrap">
            <button type="button" className="chat-load-earlier-btn" onClick={onLoadEarlier} disabled={loadingMore}>
              {loadingMore && <RotateCw size={13} className="chat-spin" aria-hidden="true" />}
              <span>{loadingMore ? 'Đang tải tin cũ hơn…' : 'Tải tin nhắn cũ hơn'}</span>
            </button>
          </div>
        )}

        {renderBody()}

        {hasMoreAfter && (
          <div className="chat-load-earlier-wrap">
            <button type="button" className="chat-load-earlier-btn" onClick={onLoadNewer} disabled={loadingNewer}>
              {loadingNewer && <RotateCw size={13} className="chat-spin" aria-hidden="true" />}
              <span>{loadingNewer ? 'Đang tải…' : 'Tải tin nhắn mới hơn'}</span>
            </button>
          </div>
        )}
      </div>

      {showJumpButton && (
        <button
          type="button"
          className="chat-jump-latest"
          onClick={() => {
            if (hasMoreAfter) onJumpToLatest()
            else containerRef.current?.scrollTo({ top: containerRef.current.scrollHeight, behavior: 'smooth' })
          }}
          title="Về tin nhắn mới nhất"
          aria-label="Về tin nhắn mới nhất"
        >
          <ArrowDown size={16} aria-hidden="true" />
        </button>
      )}
    </div>
  )
}
