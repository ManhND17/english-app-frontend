import { AlertCircle, Reply } from 'lucide-react'
import type { ChatMember, ChatMessage } from '../../types'
import ChatAttachmentView from './ChatAttachmentView'
import ChatAvatar from './ChatAvatar'
import ChatMessageActions from './ChatMessageActions'
import { isConfirmed, messageSnippet } from './chatUtils'

const MAX_SEEN_AVATARS = 5

interface Props {
  message: ChatMessage
  mine: boolean
  isGroup: boolean
  isReadOnly: boolean
  isFirstOfGroup: boolean
  isLastOfGroup: boolean
  highlighted: boolean
  menuOpen: boolean
  currentUserId: number | null
  readers: ChatMember[]
  /** "Đã gửi" / "Đã xem" under the sender's newest message. */
  statusLabel: string | null
  onToggleMenu: (open: boolean) => void
  onRetry: (message: ChatMessage) => void
  onPreviewImage: (url: string) => void
  onReply: (message: ChatMessage) => void
  onEdit: (message: ChatMessage) => void
  onRecall: (message: ChatMessage) => void
  onCopy: (message: ChatMessage) => void
  onJumpToMessage: (messageId: number) => void
}

function fullTime(dateStr: string): string {
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return ''
  return d.toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

/** Images and videos sent on their own are shown bare, without a bubble, as in Messenger. */
function isBareMedia(msg: ChatMessage): boolean {
  const hasText = !!msg.content && msg.content.trim().length > 0
  return !msg.deleted && !hasText && !msg.replyTo && (msg.attachmentType === 'IMAGE' || msg.attachmentType === 'VIDEO')
}

export default function ChatMessageRow({
  message: msg,
  mine,
  isGroup,
  isReadOnly,
  isFirstOfGroup,
  isLastOfGroup,
  highlighted,
  menuOpen,
  currentUserId,
  readers,
  statusLabel,
  onToggleMenu,
  onRetry,
  onPreviewImage,
  onReply,
  onEdit,
  onRecall,
  onCopy,
  onJumpToMessage,
}: Props) {
  const confirmed = isConfirmed(msg)
  const deleted = !!msg.deleted
  const hasText = !!msg.content && msg.content.trim().length > 0
  const reply = msg.replyTo

  return (
    <div className="chat-row-block">
      {isGroup && !mine && isFirstOfGroup && <span className="chat-bubble-sender">{msg.senderName}</span>}

      <div
        data-message-id={msg.id}
        className={`chat-bubble-row ${mine ? 'mine' : 'counterpart'} ${isFirstOfGroup ? 'grp-start' : ''} ${
          isLastOfGroup ? 'grp-end' : ''
        } ${highlighted ? 'highlight' : ''} ${menuOpen ? 'menu-open' : ''}`}
      >
        {!mine &&
          (isLastOfGroup ? (
            <div className="chat-bubble-avatar">
              <ChatAvatar src={msg.senderAvatar} size={28} title={msg.senderName} />
            </div>
          ) : (
            <div className="chat-bubble-avatar-spacer" aria-hidden="true" />
          ))}

        <div className="chat-bubble-content">
          {reply && !deleted && (
            <button type="button" className="chat-reply-quote" onClick={() => onJumpToMessage(reply.id)} title="Xem tin nhắn gốc">
              <span className="chat-reply-quote-author">
                <Reply size={11} aria-hidden="true" />
                {mine ? 'Bạn' : msg.senderName} đã trả lời {reply.senderId === currentUserId ? 'bạn' : reply.senderName}
              </span>
              <span className="chat-reply-quote-text">
                {messageSnippet({
                  content: reply.content ?? '',
                  attachmentType: reply.attachmentType,
                  attachmentName: reply.attachmentName,
                  deleted: reply.deleted,
                })}
              </span>
            </button>
          )}

          <div
            className={`chat-bubble ${mine ? 'chat-bubble-mine' : 'chat-bubble-counterpart'} ${
              deleted ? 'chat-bubble-recalled' : ''
            } ${isBareMedia(msg) ? 'chat-bubble--bare' : ''} ${msg.status === 'SENDING' ? 'is-sending' : ''}`}
            title={fullTime(msg.createdAt)}
            tabIndex={-1}
          >
            {deleted ? (
              <span className="chat-recalled-text">Tin nhắn đã bị thu hồi</span>
            ) : (
              <>
                <ChatAttachmentView message={msg} onPreviewImage={onPreviewImage} />
                {hasText && <p className="chat-bubble-text">{msg.content}</p>}
              </>
            )}
          </div>

          {msg.editedAt && !deleted && <span className="chat-bubble-edited">Đã chỉnh sửa</span>}
          {msg.status === 'FAILED' && (
            <button type="button" className="chat-retry-btn" onClick={() => onRetry(msg)}>
              <AlertCircle size={12} aria-hidden="true" /> Không gửi được · Thử lại
            </button>
          )}
        </div>

        {confirmed && !deleted && (
          <ChatMessageActions
            mine={mine}
            menuOpen={menuOpen}
            canEdit={mine && !isReadOnly}
            canCopy={hasText}
            canRecall={mine}
            onToggleMenu={onToggleMenu}
            onReply={() => onReply(msg)}
            onEdit={() => onEdit(msg)}
            onCopy={() => onCopy(msg)}
            onRecall={() => onRecall(msg)}
          />
        )}
      </div>

      {(readers.length > 0 || statusLabel) && (
        <div className="chat-seen-row">
          {statusLabel && readers.length === 0 && <span className="chat-seen-label">{statusLabel}</span>}
          {readers.slice(0, MAX_SEEN_AVATARS).map(r => (
            <ChatAvatar key={r.userId} src={r.avatarUrl} size={15} title={`${r.fullName} đã xem`} className="chat-seen-avatar" />
          ))}
          {readers.length > MAX_SEEN_AVATARS && <span className="chat-seen-more">+{readers.length - MAX_SEEN_AVATARS}</span>}
        </div>
      )}
    </div>
  )
}
