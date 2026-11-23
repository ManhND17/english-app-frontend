import { useEffect, useState } from 'react'
import { Users, X } from 'lucide-react'
import Button from '../common/Button'
import { toast } from '../../lib/toast'
import { chatService } from '../../services/chatService'
import type { ChatContact, ChatConversation } from '../../types'
import ChatMemberPicker from './ChatMemberPicker'

interface CreateGroupModalProps {
  open: boolean
  contacts: ChatContact[]
  onClose: () => void
  onCreated: (conversation: ChatConversation) => void
}

const MIN_MEMBERS = 2

export default function CreateGroupModal({ open, contacts, onClose, onCreated }: CreateGroupModalProps) {
  const [name, setName] = useState('')
  const [selected, setSelected] = useState<number[]>([])
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (open) {
      setName('')
      setSelected([])
    }
  }, [open])

  useEffect(() => {
    if (!open || saving) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, saving, onClose])

  if (!open) return null

  const canCreate = name.trim().length > 0 && selected.length >= MIN_MEMBERS

  const handleCreate = async () => {
    if (!canCreate || saving) return
    setSaving(true)
    try {
      const conversation = await chatService.createGroup(name.trim(), selected)
      toast.success(`Đã tạo nhóm "${name.trim()}"`)
      onCreated(conversation)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể tạo nhóm')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      className="tm-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="chat-create-group-title"
      onClick={e => {
        if (e.target === e.currentTarget && !saving) onClose()
      }}
    >
      <div className="tm-modal chat-group-modal">
        <div className="tm-modal-header">
          <div className="tm-modal-title-row">
            <div className="chat-group-modal-icon">
              <Users size={18} />
            </div>
            <h2 className="tm-modal-title" id="chat-create-group-title">
              Tạo nhóm chat
            </h2>
          </div>
          <button className="tm-icon-btn" type="button" onClick={onClose} disabled={saving} aria-label="Đóng">
            <X size={18} />
          </button>
        </div>

        <div className="tm-modal-body chat-group-modal-body">
          <label className="chat-field">
            <span className="chat-field-label">Tên nhóm</span>
            <input
              className="modal-form-input"
              value={name}
              maxLength={150}
              placeholder="VD: Khóa IELTS 6.5 - Tối thứ 3"
              onChange={e => setName(e.target.value)}
              autoFocus
            />
          </label>

          <div className="chat-field">
            <span className="chat-field-label">
              Thành viên <em>({selected.length} đã chọn, cần ít nhất {MIN_MEMBERS})</em>
            </span>
            <ChatMemberPicker contacts={contacts} selected={selected} onChange={setSelected} />
          </div>
        </div>

        <div className="tm-modal-footer">
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Hủy
          </Button>
          <Button onClick={handleCreate} disabled={!canCreate} loading={saving} loadingText="Đang tạo..." icon={<Users size={16} />}>
            Tạo nhóm
          </Button>
        </div>
      </div>
    </div>
  )
}
