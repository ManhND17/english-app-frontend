import { Download, FileText } from 'lucide-react'
import type { ChatMessage } from '../../types'
import { formatFileSize } from './chatUtils'

interface Props {
  message: ChatMessage
  onPreviewImage: (url: string) => void
}

export default function ChatAttachmentView({ message, onPreviewImage }: Props) {
  const url = message.attachmentUrl
  if (!url) return null

  switch (message.attachmentType) {
    case 'VIDEO':
      return <video src={url} controls className="chat-attachment-video" />
    case 'AUDIO':
      return <audio src={url} controls className="chat-attachment-audio" />
    case 'FILE': {
      const size = formatFileSize(message.attachmentSize)
      return (
        <a href={url} target="_blank" rel="noopener noreferrer" className="chat-attachment-file" title="Mở hoặc tải tệp">
          <span className="chat-attachment-file-icon">
            <FileText size={20} aria-hidden="true" />
          </span>
          <span className="chat-attachment-file-meta">
            <span className="chat-attachment-file-name">{message.attachmentName || 'Tệp đính kèm'}</span>
            {size && <span className="chat-attachment-file-size">{size}</span>}
          </span>
          <span className="chat-attachment-file-download">
            <Download size={16} aria-hidden="true" />
          </span>
        </a>
      )
    }
    default:
      return (
        <button type="button" className="chat-attachment-image-btn" onClick={() => onPreviewImage(url)} aria-label="Xem ảnh phóng to">
          <img src={url} alt={message.attachmentName || 'Ảnh đính kèm'} className="chat-attachment-thumb" />
        </button>
      )
  }
}
