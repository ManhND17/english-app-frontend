import { useEffect, useRef, useState } from 'react'
import { Image as ImageIcon, Lock, RotateCw, Send, X } from 'lucide-react'
import { toast } from '../../lib/toast'
import { uploadService } from '../../services/uploadService'
import type { ChatConversation } from '../../types'

export interface ChatInputBarProps {
  conversation: ChatConversation
  sending: boolean
  onSendMessage: (content: string, attachmentUrl?: string) => Promise<void>
}

const MAX_CHARS = 2000

export default function ChatInputBar({
  conversation,
  sending,
  onSendMessage,
}: ChatInputBarProps) {
  const [text, setText] = useState('')
  const [attachmentUrl, setAttachmentUrl] = useState<string | null>(null)
  const [uploadingImage, setUploadingImage] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const isReadOnly = conversation.canSend === false

  // Focus textarea when conversation changes
  useEffect(() => {
    if (!isReadOnly) {
      textareaRef.current?.focus()
    }
    setText('')
    setAttachmentUrl(null)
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

    if (!file.type.startsWith('image/')) {
      toast.warning('Vui lòng chọn tệp hình ảnh (PNG, JPG, JPEG, WEBP)')
      return
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.warning('Kích thước ảnh tối đa là 10 MB')
      return
    }

    setUploadingImage(true)
    try {
      const res = await uploadService.image(file)
      if (res?.url) {
        setAttachmentUrl(res.url)
      } else {
        toast.error('Không nhận được đường dẫn ảnh từ máy chủ')
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Tải ảnh lên thất bại')
    } finally {
      setUploadingImage(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const handleSubmit = async () => {
    const trimmed = text.trim()
    if ((!trimmed && !attachmentUrl) || sending || uploadingImage || isReadOnly) {
      return
    }

    if (trimmed.length > MAX_CHARS) {
      toast.warning(`Tin nhắn vượt quá giới hạn ${MAX_CHARS} ký tự`)
      return
    }

    const contentToSend = trimmed
    const urlToSend = attachmentUrl || undefined

    // Clear input immediately for smooth UX
    setText('')
    setAttachmentUrl(null)

    await onSendMessage(contentToSend, urlToSend)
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
      {attachmentUrl && (
        <div className="chat-attachment-preview-box">
          <img src={attachmentUrl} alt="Đính kèm" className="chat-attachment-preview-img" />
          <button
            type="button"
            className="chat-attachment-remove-btn"
            onClick={() => setAttachmentUrl(null)}
            title="Xóa ảnh đính kèm"
            aria-label="Xóa ảnh đính kèm"
          >
            <X size={12} aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="chat-input-control-row">
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept="image/*"
          aria-hidden="true"
          className="chat-file-input-hidden"
        />

        <button
          type="button"
          className="chat-attach-btn"
          title="Đính kèm hình ảnh"
          aria-label="Đính kèm hình ảnh"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploadingImage || sending}
        >
          {uploadingImage ? (
            <RotateCw size={18} className="chat-spin" aria-hidden="true" />
          ) : (
            <ImageIcon size={18} aria-hidden="true" />
          )}
        </button>

        <textarea
          ref={textareaRef}
          rows={1}
          className="chat-textarea"
          placeholder="Nhập tin nhắn… (Enter để gửi, Shift+Enter xuống dòng)"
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
          disabled={(!text.trim() && !attachmentUrl) || sending || uploadingImage}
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
