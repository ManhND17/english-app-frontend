import { FileText, MessageSquarePlus } from 'lucide-react'
import Button from '../common/Button'
import EmptyIllustration from '../common/EmptyIllustration'
import type { TutorConversation } from '../../types'
import { formatDateTime } from '../../utils/format'

interface Props {
  conversations: TutorConversation[]
  activeId: number | null
  loading: boolean
  creating: boolean
  onSelect: (conversationId: number) => void
  onCreate: () => void
}

export default function TutorConversationList({ conversations, activeId, loading, creating, onSelect, onCreate }: Props) {
  return (
    <aside className="tutor-sidebar">
      <div className="tutor-sidebar-header">
        <h2>Gia sư AI</h2>
        <Button size="sm" icon={<MessageSquarePlus size={15} />} loading={creating} loadingText="Đang tạo…" onClick={onCreate}>
          Hội thoại mới
        </Button>
      </div>
      <div className="tutor-sidebar-list">
        {loading ? (
          <div className="tutor-sidebar-note">Đang tải hội thoại…</div>
        ) : conversations.length === 0 ? (
          <div className="tutor-empty">
            <EmptyIllustration />
            <p>Chưa có hội thoại. Bấm “Hội thoại mới” để hỏi về ngữ pháp, từ vựng, cách dạy hoặc tài liệu khóa học.</p>
          </div>
        ) : conversations.map(conversation => (
          <button key={conversation.id} type="button"
            className={`tutor-conversation ${conversation.id === activeId ? 'is-active' : ''}`}
            onClick={() => onSelect(conversation.id)}>
            <span className="tutor-conversation-title">
              {conversation.document && <FileText size={13} aria-label="Gắn tài liệu" />}
              <span>{conversation.title || 'Hội thoại mới'}</span>
            </span>
            <span className="tutor-conversation-time">{formatDateTime(conversation.updatedAt)}</span>
          </button>
        ))}
      </div>
    </aside>
  )
}
