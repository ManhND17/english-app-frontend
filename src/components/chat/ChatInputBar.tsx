import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { FileText, Lock, Paperclip, Pencil, Reply, RotateCw, Send, X } from 'lucide-react'
import { toast } from '../../lib/toast'
import { uploadService } from '../../services/uploadService'
import type { ChatAttachmentUpload, ChatConversation, ChatMessage } from '../../types'
import { formatFileSize, messageSnippet } from './chatUtils'

export interface ChatInputBarHandle {
  /** Queue files for upload (drag-and-drop on the chat pane, paste, file picker). */
  addFiles: (files: File[]) => void
  focus: () => void
}

export interface ChatInputBarProps {
  conversation: ChatConversation
  sending: boolean
  currentUserId: number | null
  replyTo: ChatMessage | null
  editing: ChatMessage | null
  onCancelReply: () => void
  onCancelEdit: () => void
  onSendMessage: (content: string, attachments: ChatAttachmentUpload[]) => Promise<void>
  onSaveEdit: (message: ChatMessage, content: string) => Promise<void>
}

interface PendingFile {
  key: string
  name: string
  size: number
  isImage: boolean
  previewUrl: string | null
  upload: ChatAttachmentUpload | null
}

const MAX_CHARS = 2000
const MAX_FILE_BYTES = 25 * 1024 * 1024
const MAX_FILES = 10
const ACCEPT = 'image/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.mp4,.mp3,video/mp4,audio/mpeg'

const ChatInputBar = forwardRef<ChatInputBarHandle, ChatInputBarProps>(function ChatInputBar(
  { conversation, sending, currentUserId, replyTo, editing, onCancelReply, onCancelEdit, onSendMessage, onSaveEdit },
  ref
) {
  const [text, setText] = useState('')
  const [pending, setPending] = useState<PendingFile[]>([])
  const fileInputRef = useRef<HTMLInputElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const pendingRef = useRef<PendingFile[]>([])
  pendingRef.current = pending

  const isReadOnly = conversation.canSend === false
  const uploading = pending.some(p => !p.upload)

  // Reset when switching conversations.
  useEffect(() => {
    setText('')
    clearPending()
    if (!isReadOnly) textareaRef.current?.focus()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversation.id, isReadOnly])

  // Entering edit mode loads the message text; leaving it clears the box.
  useEffect(() => {
    if (editing) {
      setText(editing.content || '')
      clearPending()
      requestAnimationFrame(() => {
        const el = textareaRef.current
        if (el) {
          el.focus()
          el.setSelectionRange(el.value.length, el.value.length)
        }
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing?.id])

  useEffect(() => {
    if (replyTo) textareaRef.current?.focus()
  }, [replyTo?.id])

  // Grow the textarea with its content (up to the CSS max-height).
  useEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [text])

  useEffect(() => () => pendingRef.current.forEach(p => p.previewUrl && URL.revokeObjectURL(p.previewUrl)), [])

  function clearPending() {
    pendingRef.current.forEach(p => p.previewUrl && URL.revokeObjectURL(p.previewUrl))
    setPending([])
  }

  function removePending(key: string) {
    setPending(prev => {
      const target = prev.find(p => p.key === key)
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl)
      return prev.filter(p => p.key !== key)
    })
  }

  function addFiles(files: File[]) {
    if (isReadOnly || editing || files.length === 0) return
    const room = MAX_FILES - pendingRef.current.length
    if (room <= 0) {
      toast.warning(`Tối đa ${MAX_FILES} tệp mỗi lần gửi`)
      return
    }
    const accepted = files.slice(0, room)
    if (files.length > room) toast.warning(`Chỉ thêm được ${room} tệp nữa`)

    for (const file of accepted) {
      if (file.size > MAX_FILE_BYTES) {
        toast.warning(`"${file.name}" vượt quá 25 MB`)
        continue
      }
      const key = `${Date.now()}-${Math.random().toString(36).slice(2)}`
      const isImage = file.type.startsWith('image/')
      const entry: PendingFile = {
        key,
        name: file.name,
        size: file.size,
        isImage,
        previewUrl: isImage ? URL.createObjectURL(file) : null,
        upload: null,
      }
      setPending(prev => [...prev, entry])

      uploadService
        .chatAttachment(file)
        .then(res => {
          if (!res?.url) throw new Error('Không nhận được đường dẫn tệp từ máy chủ')
          setPending(prev => prev.map(p => (p.key === key ? { ...p, upload: res } : p)))
        })
        .catch(err => {
          toast.error(err instanceof Error ? err.message : `Tải "${file.name}" thất bại`)
          removePending(key)
        })
    }
  }

  useImperativeHandle(ref, () => ({ addFiles, focus: () => textareaRef.current?.focus() }))

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Escape') {
      if (editing) {
        e.preventDefault()
        setText('')
        onCancelEdit()
      } else if (replyTo) {
        e.preventDefault()
        onCancelReply()
      }
      return
    }
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const files = Array.from(e.clipboardData?.files ?? [])
    if (files.length > 0) {
      e.preventDefault()
      addFiles(files)
    }
  }

  const handleSubmit = async () => {
    const trimmed = text.trim()
    if (sending || isReadOnly) return

    if (editing) {
      if (!trimmed && !editing.attachmentUrl) return
      if (trimmed.length > MAX_CHARS) {
        toast.warning(`Tin nhắn vượt quá giới hạn ${MAX_CHARS} ký tự`)
        return
      }
      const target = editing
      setText('')
      await onSaveEdit(target, trimmed)
      return
    }

    if (uploading) {
      toast.info('Đang tải tệp lên, vui lòng đợi trong giây lát')
      return
    }
    const attachments = pending.map(p => p.upload).filter((u): u is ChatAttachmentUpload => !!u)
    if (!trimmed && attachments.length === 0) return
    if (trimmed.length > MAX_CHARS) {
      toast.warning(`Tin nhắn vượt quá giới hạn ${MAX_CHARS} ký tự`)
      return
    }

    setText('')
    clearPending()
    await onSendMessage(trimmed, attachments)
    textareaRef.current?.focus()
  }

  if (isReadOnly) {
    return (
      <div className="chat-input-readonly-banner">
        <Lock size={15} aria-hidden="true" />
        <span>Cuộc trò chuyện đang ở chế độ chỉ đọc, bạn không thể gửi tin nhắn.</span>
      </div>
    )
  }

  const canSubmit = editing
    ? !!text.trim() || !!editing.attachmentUrl
    : (!!text.trim() || pending.length > 0) && !uploading

  return (
    <div className="chat-input-bar">
      {editing && (
        <div className="chat-compose-banner">
          <Pencil size={14} aria-hidden="true" />
          <div className="chat-compose-banner-text">
            <strong>Đang chỉnh sửa tin nhắn</strong>
            <span>{messageSnippet(editing)}</span>
          </div>
          <button
            type="button"
            className="chat-compose-banner-close"
            onClick={() => {
              setText('')
              onCancelEdit()
            }}
            aria-label="Hủy chỉnh sửa"
            title="Hủy (Esc)"
          >
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      )}

      {!editing && replyTo && (
        <div className="chat-compose-banner">
          <Reply size={14} aria-hidden="true" />
          <div className="chat-compose-banner-text">
            <strong>
              Đang trả lời {replyTo.senderId === currentUserId ? 'chính bạn' : replyTo.senderName}
            </strong>
            <span>{messageSnippet(replyTo)}</span>
          </div>
          <button
            type="button"
            className="chat-compose-banner-close"
            onClick={onCancelReply}
            aria-label="Hủy trả lời"
            title="Hủy (Esc)"
          >
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      )}

      {pending.length > 0 && (
        <div className="chat-pending-list">
          {pending.map(p =>
            p.isImage ? (
              <div key={p.key} className="chat-attachment-preview-box">
                {p.previewUrl && <img src={p.previewUrl} alt={p.name} className="chat-attachment-preview-img" />}
                {!p.upload && (
                  <span className="chat-pending-overlay">
                    <RotateCw size={16} className="chat-spin" aria-hidden="true" />
                  </span>
                )}
                <button
                  type="button"
                  className="chat-attachment-remove-btn"
                  onClick={() => removePending(p.key)}
                  title="Bỏ tệp này"
                  aria-label={`Bỏ ${p.name}`}
                >
                  <X size={12} aria-hidden="true" />
                </button>
              </div>
            ) : (
              <div key={p.key} className="chat-attachment-preview-file">
                {p.upload ? (
                  <FileText size={18} aria-hidden="true" />
                ) : (
                  <RotateCw size={18} className="chat-spin" aria-hidden="true" />
                )}
                <div className="chat-attachment-preview-meta">
                  <span className="chat-attachment-preview-name">{p.name}</span>
                  <span className="chat-attachment-preview-size">
                    {p.upload ? formatFileSize(p.size) : 'Đang tải lên…'}
                  </span>
                </div>
                <button
                  type="button"
                  className="chat-attachment-remove-inline"
                  onClick={() => removePending(p.key)}
                  title="Bỏ tệp này"
                  aria-label={`Bỏ ${p.name}`}
                >
                  <X size={14} aria-hidden="true" />
                </button>
              </div>
            )
          )}
        </div>
      )}

      <div className="chat-input-control-row">
        <input
          type="file"
          ref={fileInputRef}
          multiple
          onChange={e => {
            addFiles(Array.from(e.target.files ?? []))
            e.target.value = ''
          }}
          accept={ACCEPT}
          aria-hidden="true"
          className="chat-file-input-hidden"
        />

        <button
          type="button"
          className="chat-attach-btn"
          title="Đính kèm tệp (ảnh, PDF, Word, Excel, PowerPoint, MP4, MP3) — có thể kéo-thả hoặc dán ảnh"
          aria-label="Đính kèm tệp"
          onClick={() => fileInputRef.current?.click()}
          disabled={sending || !!editing}
        >
          <Paperclip size={18} aria-hidden="true" />
        </button>

        <div className="chat-input-pill">
          <textarea
            ref={textareaRef}
            rows={1}
            className="chat-textarea"
            placeholder={editing ? 'Chỉnh sửa tin nhắn…' : 'Aa'}
            value={text}
            onChange={e => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            maxLength={MAX_CHARS}
            disabled={sending}
          />
          {text.length > 1800 && (
            <span className="chat-char-counter">
              {text.length}/{MAX_CHARS}
            </span>
          )}
        </div>

        <button
          type="button"
          className="chat-send-btn"
          onClick={handleSubmit}
          disabled={!canSubmit || sending}
          title={editing ? 'Lưu chỉnh sửa' : 'Gửi tin nhắn'}
          aria-label={editing ? 'Lưu chỉnh sửa' : 'Gửi tin nhắn'}
        >
          {sending ? (
            <RotateCw size={16} className="chat-spin" aria-hidden="true" />
          ) : editing ? (
            <Pencil size={15} aria-hidden="true" />
          ) : (
            <Send size={16} aria-hidden="true" />
          )}
        </button>
      </div>
    </div>
  )
})

export default ChatInputBar
