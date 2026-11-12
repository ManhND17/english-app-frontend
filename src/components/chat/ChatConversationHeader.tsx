import { ArrowLeft, Info, Lock, Search } from 'lucide-react'
import type { ChatConversation } from '../../types'
import ChatAvatar from './ChatAvatar'
import { conversationAvatar, conversationTitle, isGroupConversation, roleLabel } from './chatUtils'

type SidePanel = 'none' | 'search' | 'info'

interface Props {
  conversation: ChatConversation
  sidePanel: SidePanel
  onBack: () => void
  onTogglePanel: (panel: Exclude<SidePanel, 'none'>) => void
}

export default function ChatConversationHeader({ conversation, sidePanel, onBack, onTogglePanel }: Props) {
  const group = isGroupConversation(conversation)
  const subtitle = group
    ? `${conversation.memberCount ?? conversation.members?.length ?? 0} thành viên`
    : roleLabel(conversation.counterpartRole)
  const infoLabel = group ? 'Thông tin nhóm' : 'Thông tin'

  return (
    <header className="chat-main-header">
      <div className="chat-header-user-info">
        <button type="button" className="chat-mobile-back-btn" onClick={onBack} aria-label="Quay lại danh sách">
          <ArrowLeft size={18} aria-hidden="true" />
        </button>
        <ChatAvatar src={conversationAvatar(conversation)} group={group} size={40} />
        <div className="chat-header-text">
          <strong className="chat-header-title">{conversationTitle(conversation)}</strong>
          <span className="chat-header-sub">{subtitle}</span>
        </div>
      </div>

      <div className="chat-header-actions">
        {!conversation.canSend && (
          <span className="chat-header-readonly-tag">
            <Lock size={12} aria-hidden="true" /> Chỉ đọc
          </span>
        )}
        <button
          type="button"
          className={`chat-icon-btn ${sidePanel === 'search' ? 'active' : ''}`}
          onClick={() => onTogglePanel('search')}
          title="Tìm kiếm tin nhắn"
          aria-label="Tìm kiếm tin nhắn"
        >
          <Search size={18} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={`chat-icon-btn ${sidePanel === 'info' ? 'active' : ''}`}
          onClick={() => onTogglePanel('info')}
          title={infoLabel}
          aria-label={infoLabel}
        >
          <Info size={18} aria-hidden="true" />
        </button>
      </div>
    </header>
  )
}
