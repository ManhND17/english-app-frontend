import { ArrowLeft, FileText, FileX, Paperclip, Sparkles, Trash2 } from 'lucide-react'
import Button from '../common/Button'
import type { TutorConversation, TutorDocument, TutorDocumentStatus } from '../../types'
import { pageWordOfFile } from '../../utils/tutorUnits'

interface Props {
  conversation: TutorConversation
  busy: boolean
  onSummarize: (document: TutorDocument) => void
  onDelete: () => void
  onBack: () => void
}

const STATUS_LABELS: Record<TutorDocumentStatus, string> = {
  PENDING: 'Đang xử lý tài liệu',
  PROCESSING: 'Đang đọc tài liệu…',
  READY: 'Sẵn sàng',
  NO_TEXT: 'Không đọc được chữ',
  FAILED: 'Đọc tài liệu lỗi',
}

export default function TutorChatHeader({ conversation, busy, onSummarize, onDelete, onBack }: Props) {
  const documents = [
    ...(conversation.document ? [conversation.document] : []),
    ...(conversation.attachments ?? []),
  ]

  return (
    <header className="tutor-chat-header">
      <div className="tutor-chat-heading">
        <Button variant="ghost" size="icon" className="tutor-back" aria-label="Danh sách hội thoại" onClick={onBack}>
          <ArrowLeft size={16} />
        </Button>
        <h3>{conversation.title || 'Hội thoại mới'}</h3>
        <Button variant="ghost" size="icon" aria-label="Xóa hội thoại" title="Xóa hội thoại" onClick={onDelete}>
          <Trash2 size={16} />
        </Button>
      </div>
      {conversation.documentRemoved && (
        <div className="tutor-document-removed" role="status">
          <FileX size={14} aria-hidden="true" />
          Tài liệu của cuộc trò chuyện này đã bị xóa. Bạn vẫn xem được lịch sử; hãy mở hội thoại mới để hỏi tiếp.
        </div>
      )}
      {documents.length > 0 && (
        <div className="tutor-documents">
          {documents.map(document => (
            <div key={document.id} className={`tutor-document tutor-document--${document.status.toLowerCase()}`}>
              {document.kind === 'MATERIAL' ? <FileText size={14} /> : <Paperclip size={14} />}
              <span className="tutor-document-title" title={document.title}>{document.title}</span>
              <span className="tutor-document-status">
                {STATUS_LABELS[document.status]}
                {document.status === 'READY' && document.pageCount ? ` · ${document.pageCount} ${pageWordOfFile(document.fileType)}` : ''}
                {document.truncated ? ' · chỉ đọc phần đầu' : ''}
              </span>
              {document.status === 'READY' && (
                <Button variant="outline" size="sm" icon={<Sparkles size={13} />} disabled={busy} onClick={() => onSummarize(document)}>
                  Tóm tắt
                </Button>
              )}
            </div>
          ))}
        </div>
      )}
    </header>
  )
}
