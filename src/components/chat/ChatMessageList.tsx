import { useEffect, useRef } from 'react'
import { AlertCircle, Check, CheckCheck, Clock, Download, FileText, RotateCw, User } from 'lucide-react'
import type { ChatConversation, ChatMessage } from '../../types'

function formatSize(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

/** Renders a message attachment according to its kind (image, video, audio or document). */
function AttachmentView({
  message,
  onPreviewImage,
}: {
  message: ChatMessage
  onPreviewImage: (url: string) => void
}) {
  const url = message.attachmentUrl
  if (!url) return null
  const kind = message.attachmentType

  if (kind === 'VIDEO') {
    return (
      <div className="chat-bubble-media">
        <video src={url} controls className="chat-attachment-video" />
      </div>
    )
  }

  if (kind === 'AUDIO') {
    return (
      <div className="chat-bubble-media">
        <audio src={url} controls className="chat-attachment-audio" />
      </div>
    )
  }

  if (kind === 'FILE') {
    return (
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="chat-attachment-file"
        title="Mở hoặc tải tệp"
      >
        <span className="chat-attachment-file-icon">
          <FileText size={20} aria-hidden="true" />
        </span>
        <span className="chat-attachment-file-meta">
          <span className="chat-attachment-file-name">{message.attachmentName || 'Tệp đính kèm'}</span>
          {formatSize(message.attachmentSize) && (
            <span className="chat-attachment-file-size">{formatSize(message.attachmentSize)}</span>
          )}
        </span>
        <span className="chat-attachment-file-download">
          <Download size={16} aria-hidden="true" />
        </span>
      </a>
    )
  }

  // Default: image
  return (
    <div
      className="chat-bubble-attachment"
      onClick={() => onPreviewImage(url)}
      role="button"
      tabIndex={0}
      title="Bấm để xem ảnh phóng to"
    >
      <img src={url} alt="Ảnh đính kèm" className="chat-attachment-thumb" />
    </div>
  )
}

export interface ChatMessageListProps {
  conversation: ChatConversation
  messages: ChatMessage[]
  loading: boolean
  loadingMore: boolean
  hasMoreBefore: boolean
  currentUserId: number | null
  onLoadEarlier: () => void
  onRetryMessage: (message: ChatMessage) => void
  onPreviewImage: (url: string) => void
}

function formatGroupDate(dateStr: string): string {
  try {
    const d = new Date(dateStr)
    const now = new Date()
    const isToday = d.toDateString() === now.toDateString()
    if (isToday) return 'Hôm nay'

    const yesterday = new Date(now)
    yesterday.setDate(yesterday.getDate() - 1)
    if (d.toDateString() === yesterday.toDateString()) return 'Hôm qua'

    return d.toLocaleDateString('vi-VN', {
      day: 'numeric',
      month: 'long',
      year: d.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
    })
  } catch {
    return ''
  }
}

function formatBubbleTime(dateStr: string): string {
  try {
    return new Date(dateStr).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
  } catch {
    return ''
  }
}

export default function ChatMessageList({
  conversation,
  messages = [],
  loading,
  loadingMore,
  hasMoreBefore,
  currentUserId,
  onLoadEarlier,
  onRetryMessage,
  onPreviewImage,
}: ChatMessageListProps) {
  const bottomRef = useRef<HTMLDivElement>(null)
  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const isFirstLoadRef = useRef(true)

  // Scroll to bottom on initial message load or when a new message is added
  useEffect(() => {
    if (messages.length > 0 && isFirstLoadRef.current) {
      bottomRef.current?.scrollIntoView({ behavior: 'auto' })
      isFirstLoadRef.current = false
    } else {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages.length])

  // Reset first load when conversation changes
  useEffect(() => {
    isFirstLoadRef.current = true
  }, [conversation.id])

  // Group messages by calendar date
  const groupedMessages: { date: string; items: ChatMessage[] }[] = []
  let currentDate = ''
  let currentGroup: ChatMessage[] = []

  for (const msg of messages) {
    if (!msg?.createdAt) continue
    const d = new Date(msg.createdAt).toDateString()
    if (d !== currentDate) {
      if (currentGroup.length > 0) {
        groupedMessages.push({ date: currentDate, items: currentGroup })
      }
      currentDate = d
      currentGroup = [msg]
    } else {
      currentGroup.push(msg)
    }
  }
  if (currentGroup.length > 0) {
    groupedMessages.push({ date: currentDate, items: currentGroup })
  }

  const isReadOnly = conversation.canSend === false

  return (
    <div className="chat-messages-container" ref={scrollContainerRef}>
      {hasMoreBefore && (
        <div className="chat-load-earlier-wrap">
          <button
            type="button"
            className="chat-load-earlier-btn"
            onClick={onLoadEarlier}
            disabled={loadingMore}
          >
            {loadingMore ? (
              <>
                <RotateCw size={13} className="chat-spin" aria-hidden="true" />
                <span>Đang tải tin cũ hơn…</span>
              </>
            ) : (
              <span>Tải tin nhắn cũ hơn</span>
            )}
          </button>
        </div>
      )}

      {loading && messages.length === 0 ? (
        <div className="chat-messages-loading">
          <RotateCw size={24} className="chat-spin" aria-hidden="true" />
          <span>Đang tải cuộc trò chuyện…</span>
        </div>
      ) : messages.length === 0 ? (
        <div className="chat-messages-empty">
          <div className="chat-avatar-large">
            {conversation.counterpartAvatar ? (
              <img src={conversation.counterpartAvatar} alt="" className="chat-avatar-img" />
            ) : (
              <User size={32} aria-hidden="true" />
            )}
          </div>
          <h3>{conversation.counterpartName || 'Người dùng'}</h3>
          <p>
            {isReadOnly
              ? 'Cuộc trò chuyện đã chuyển sang chỉ đọc do khóa học đã kết thúc.'
              : 'Hãy gửi lời chào đầu tiên để bắt đầu trao đổi học tập!'}
          </p>
        </div>
      ) : (
        groupedMessages.map(group => (
          <div key={group.date} className="chat-message-date-group">
            <div className="chat-date-separator">
              <span>{formatGroupDate(group.items[0].createdAt)}</span>
            </div>

            {group.items.map((msg, i) => {
              const isMine = msg.isMine || (currentUserId != null && msg.senderId === currentUserId)
              const prev = group.items[i - 1]
              const next = group.items[i + 1]
              const isMineOf = (m?: ChatMessage) =>
                m ? m.isMine || (currentUserId != null && m.senderId === currentUserId) : null
              const isFirstOfGroup = isMineOf(prev) !== isMine
              const isLastOfGroup = isMineOf(next) !== isMine

              return (
                <div
                  key={msg.clientMessageId || msg.id}
                  className={`chat-bubble-row ${isMine ? 'mine' : 'counterpart'} ${
                    isFirstOfGroup ? 'grp-start' : ''
                  } ${isLastOfGroup ? 'grp-end' : ''}`}
                >
                  {!isMine &&
                    (isLastOfGroup ? (
                      <div className="chat-bubble-avatar">
                        {msg.senderAvatar ? (
                          <img src={msg.senderAvatar} alt="" className="chat-avatar-img" />
                        ) : (
                          <div className="chat-avatar-placeholder">
                            <User size={13} aria-hidden="true" />
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="chat-bubble-avatar-spacer" aria-hidden="true" />
                    ))}

                  <div className="chat-bubble-content">
                    <div className={`chat-bubble ${isMine ? 'chat-bubble-mine' : 'chat-bubble-counterpart'}`}>
                      {msg.attachmentUrl && (
                        <AttachmentView message={msg} onPreviewImage={onPreviewImage} />
                      )}

                      {msg.content && <p className="chat-bubble-text">{msg.content}</p>}

                      <div className="chat-bubble-footer">
                        <span className="chat-bubble-time">{formatBubbleTime(msg.createdAt)}</span>
                        {isMine && (
                          <span className="chat-bubble-status">
                            {msg.status === 'SENDING' ? (
                              <span title="Đang gửi…">
                                <Clock size={12} className="chat-status-sending" aria-hidden="true" />
                              </span>
                            ) : msg.status === 'FAILED' ? (
                              <button
                                type="button"
                                className="chat-retry-btn"
                                onClick={() => onRetryMessage(msg)}
                                title="Gửi thất bại. Bấm để thử lại"
                              >
                                <AlertCircle size={12} aria-hidden="true" />
                                <span>Thử lại</span>
                              </button>
                            ) : msg.isReadByCounterpart ? (
                              <span title="Đã xem">
                                <CheckCheck size={13} className="chat-status-read" aria-hidden="true" />
                              </span>
                            ) : (
                              <span title="Đã gửi">
                                <Check size={13} className="chat-status-sent" aria-hidden="true" />
                              </span>
                            )}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        ))
      )}
      <div ref={bottomRef} />
    </div>
  )
}
