import { useEffect, useRef } from 'react'
import { Copy, MoreVertical, Pencil, Reply, Undo2 } from 'lucide-react'

interface Props {
  mine: boolean
  menuOpen: boolean
  canEdit: boolean
  canCopy: boolean
  canRecall: boolean
  onToggleMenu: (open: boolean) => void
  onReply: () => void
  onEdit: () => void
  onCopy: () => void
  onRecall: () => void
}

export default function ChatMessageActions({
  mine,
  menuOpen,
  canEdit,
  canCopy,
  canRecall,
  onToggleMenu,
  onReply,
  onEdit,
  onCopy,
  onRecall,
}: Props) {
  const anchorRef = useRef<HTMLDivElement>(null)
  const hasMenu = canEdit || canCopy || canRecall

  useEffect(() => {
    if (!menuOpen) return
    const onPointer = (e: MouseEvent) => {
      if (!anchorRef.current?.contains(e.target as Node)) onToggleMenu(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onToggleMenu(false)
    }
    document.addEventListener('mousedown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [menuOpen, onToggleMenu])

  const pick = (action: () => void) => () => {
    onToggleMenu(false)
    action()
  }

  return (
    <div className="chat-msg-actions">
      {hasMenu && (
        <div className="chat-msg-menu-anchor" ref={anchorRef}>
          <button
            type="button"
            className="chat-msg-action-btn"
            title="Xem thêm"
            aria-label="Xem thêm"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={() => onToggleMenu(!menuOpen)}
          >
            <MoreVertical size={16} aria-hidden="true" />
          </button>
          {menuOpen && (
            <div className={`chat-msg-menu ${mine ? 'mine' : ''}`} role="menu">
              {canEdit && (
                <button type="button" role="menuitem" onClick={pick(onEdit)}>
                  <Pencil size={14} aria-hidden="true" /> Chỉnh sửa
                </button>
              )}
              {canCopy && (
                <button type="button" role="menuitem" onClick={pick(onCopy)}>
                  <Copy size={14} aria-hidden="true" /> Sao chép
                </button>
              )}
              {canRecall && (
                <button type="button" role="menuitem" className="danger" onClick={pick(onRecall)}>
                  <Undo2 size={14} aria-hidden="true" /> Thu hồi
                </button>
              )}
            </div>
          )}
        </div>
      )}
      <button type="button" className="chat-msg-action-btn" title="Trả lời" aria-label="Trả lời" onClick={onReply}>
        <Reply size={16} aria-hidden="true" />
      </button>
    </div>
  )
}
