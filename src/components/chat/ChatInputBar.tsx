import { useEffect, useRef, useState } from 'react'
import { FileText, Lock, Paperclip, RotateCw, Send, X } from 'lucide-react'
import { toast } from '../../lib/toast'
import { uploadService } from '../../services/uploadService'
import type { ChatAttachmentUpload, ChatConversation } from '../../types'

export interface ChatInputBarProps {
  conversation: ChatConversation
  sending: boolean
  onSendMessage: (content: string, attachment?: ChatAttachmentUpload) => Promise<void>
}

const MAX_CHARS = 2000
const MAX_FILE_BYTES = 25 * 1024 * 1024
const ACCEPT =
  'image/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.mp4,.mp3,video/mp4,audio/mpeg'

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export default function ChatInputBar({
  conversation,
  sending,
  onSendMessage,
}: ChatInputBarProps) {
  const [text, setText] = useState('')
  const [attachment, setAttachment] = useState<ChatAttachmentUpload | null>(null)
  const [uploadingFile, setUploadingFile] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const isReadOnly = conversation.canSend === false

  // Focus textarea when conversation changes
  useEffect(() => {
    if (!isReadOnly) {
      textareaRef.current?.focus()
    }
    setText('')
    setAttachment(null)
  }, [conversation.id, isReadOnly])

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.size > MAX_FILE_BYTES) {
      toast.warning('Kích thước tệp tối đa là 25 MB')
      if (fileInputRef.current) fileInputRef.current.value = ''
      return
    }

    setUploadingFile(true)
    try {
      const res = await uploadService.chatAttachment(file)
      if (res?.url) {
        setAttachment(res)
      } else {
        toast.error('Không nhận được đường dẫn tệp từ máy chủ')
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Tải tệp lên thất bại')
    } finally {
      setUploadingFile(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const handleSubmit = async () => {
    const trimmed = text.trim()
    if ((!trimmed && !attachment) || sending || uploadingFile || isReadOnly) {
      return
    }

    if (trimmed.length > MAX_CHARS) {
      toast.warning(`Tin nhắn vượt quá giới hạn ${MAX_CHARS} ký tự`)
      return
    }

    const contentToSend = trimmed
    const attachmentToSend = attachment || undefined

    // Clear input immediately for smooth UX
    setText('')
    setAttachment(null)

    await onSendMessage(contentToSend, attachmentToSend)
    textareaRef.current?.focus()
  }

  if (isReadOnly) {
    return (
      <div className="chat-input-readonly-banner">
        <Lock size={15} aria-hidden="true" />
        <span>Khóa học đã kết thúc. Cuộc trò chuyện đã chuyển sang chế độ chỉ đọc.</span>
      </div>
    )
  }

  return (
    <div className="chat-input-bar">
      {attachment && (
        <div className="chat-attachment-preview">
          {attachment.type === 'IMAGE' ? (
            <div className="chat-attachment-preview-box">
              <img src={attachment.url} alt="Đính kèm" className="chat-attachment-preview-img" />
              <button
                type="button"
                className="chat-attachment-remove-btn"
                onClick={() => setAttachment(null)}
                title="Xóa tệp đính kèm"
                aria-label="Xóa tệp đính kèm"
              >
                <X size={12} aria-hidden="true" />
              </button>
            </div>
          ) : (
            <div className="chat-attachment-preview-file">
              <FileText size={18} aria-hidden="true" />
              <div className="chat-attachment-preview-meta">
                <span className="chat-attachment-preview-name">{attachment.name}</span>
                <span className="chat-attachment-preview-size">{formatSize(attachment.size)}</span>
              </div>
              <button
                type="button"
                className="chat-attachment-remove-inline"
                onClick={() => setAttachment(null)}
                title="Xóa tệp đính kèm"
                aria-label="Xóa tệp đính kèm"
              >
                <X size={14} aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      )}

      <div className="chat-input-control-row">
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept={ACCEPT}
          aria-hidden="true"
          className="chat-file-input-hidden"
        />

        <button
          type="button"
          className="chat-attach-btn"
          title="Đính kèm tệp (ảnh, PDF, Word, Excel, PowerPoint, MP4, MP3)"
          aria-label="Đính kèm tệp"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploadingFile || sending}
        >
          {uploadingFile ? (
            <RotateCw size={18} className="chat-spin" aria-hidden="true" />
          ) : (
            <Paperclip size={18} aria-hidden="true" />
          )}
        </button>

        <textarea
          ref={textareaRef}
          rows={1}
          className="chat-textarea"
          placeholder="Nhập tin nhắn…"
          value={text}
          onChange={e => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          maxLength={MAX_CHARS}
          disabled={sending}
        />

        {text.length > 1800 && (
          <span className="chat-char-counter">
            {text.length}/{MAX_CHARS}
          </span>
        )}

        <button
          type="button"
          className="chat-send-btn"
          onClick={handleSubmit}
          disabled={(!text.trim() && !attachment) || sending || uploadingFile}
          title="Gửi tin nhắn"
          aria-label="Gửi tin nhắn"
        >
          {sending ? (
            <RotateCw size={16} className="chat-spin" aria-hidden="true" />
          ) : (
            <Send size={16} aria-hidden="true" />
          )}
        </button>
      </div>
    </div>
  )
}
