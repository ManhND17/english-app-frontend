import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { Camera, Check, LogOut, Pencil, Search, ShieldCheck, Trash2, UserMinus, UserPlus, X } from 'lucide-react'
import Button from '../common/Button'
import { toast } from '../../lib/toast'
import { chatService } from '../../services/chatService'
import { uploadService } from '../../services/uploadService'
import type { ChatContact, ChatConversation, ChatMember } from '../../types'
import ChatAvatar from './ChatAvatar'
import ChatConfirmDialog from './ChatConfirmDialog'
import ChatMemberPicker from './ChatMemberPicker'
import { conversationAvatar, conversationTitle, isGroupConversation, roleLabel } from './chatUtils'

interface ChatInfoPanelProps {
  conversation: ChatConversation
  currentUserId: number | null
  contacts: ChatContact[]
  onClose: () => void
  onOpenSearch: () => void
  /** The server returned a fresh copy of the conversation (renamed, members added). */
  onChanged: (conversation: ChatConversation) => void
  /** Membership changed in a way that needs a reload (member removed). */
  onRefresh: () => void
  onLeft: () => void
  onRequestClear: () => void
}

type PendingConfirm = { kind: 'remove'; member: ChatMember } | { kind: 'leave' } | null

/** Same limit as `POST /upload-image`. */
const MAX_AVATAR_BYTES = 5 * 1024 * 1024

export default function ChatInfoPanel({
  conversation,
  currentUserId,
  contacts,
  onClose,
  onOpenSearch,
  onChanged,
  onRefresh,
  onLeft,
  onRequestClear,
}: ChatInfoPanelProps) {
  const isGroup = isGroupConversation(conversation)
  const members = conversation.members ?? []
  const me = members.find(m => m.userId === currentUserId)
  const isGroupAdmin = isGroup && me?.memberRole === 'ADMIN'

  const [editingName, setEditingName] = useState(false)
  const [name, setName] = useState(conversation.name || '')
  const [adding, setAdding] = useState(false)
  const [toAdd, setToAdd] = useState<number[]>([])
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState<PendingConfirm>(null)
  const [savingAvatar, setSavingAvatar] = useState(false)
  const avatarInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setEditingName(false)
    setAdding(false)
    setToAdd([])
    setName(conversation.name || '')
  }, [conversation.id, conversation.name])

  const counterpart = !isGroup ? members.find(m => m.userId !== currentUserId) : undefined

  const saveName = async () => {
    const trimmed = name.trim()
    if (!trimmed || trimmed === conversation.name) {
      setEditingName(false)
      return
    }
    setBusy(true)
    try {
      onChanged(await chatService.renameGroup(conversation.id, trimmed))
      setEditingName(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể đổi tên nhóm')
    } finally {
      setBusy(false)
    }
  }

  const saveAvatar = async (avatarUrl: string | null) => {
    onChanged(await chatService.updateGroupAvatar(conversation.id, avatarUrl))
    toast.success(avatarUrl ? 'Đã đổi ảnh nhóm' : 'Đã xóa ảnh nhóm')
  }

  const handleAvatarPicked = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error('Vui lòng chọn file ảnh (JPG, PNG, WebP).')
      return
    }
    if (file.size > MAX_AVATAR_BYTES) {
      toast.error('Ảnh nhóm tối đa 5 MB.')
      return
    }
    setSavingAvatar(true)
    try {
      await saveAvatar((await uploadService.image(file)).url)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể đổi ảnh nhóm')
    } finally {
      setSavingAvatar(false)
    }
  }

  const removeAvatar = async () => {
    setSavingAvatar(true)
    try {
      await saveAvatar(null)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể xóa ảnh nhóm')
    } finally {
      setSavingAvatar(false)
    }
  }

  const saveMembers = async () => {
    if (toAdd.length === 0) return
    setBusy(true)
    try {
      onChanged(await chatService.addGroupMembers(conversation.id, toAdd))
      toast.success('Đã thêm thành viên')
      setAdding(false)
      setToAdd([])
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể thêm thành viên')
    } finally {
      setBusy(false)
    }
  }

  const runConfirm = async () => {
    if (!confirm || currentUserId == null) return
    setBusy(true)
    try {
      if (confirm.kind === 'leave') {
        await chatService.removeGroupMember(conversation.id, currentUserId)
        toast.success('Bạn đã rời nhóm')
        setConfirm(null)
        onLeft()
      } else {
        await chatService.removeGroupMember(conversation.id, confirm.member.userId)
        toast.success(`Đã xóa ${confirm.member.fullName} khỏi nhóm`)
        setConfirm(null)
        onRefresh()
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Thao tác thất bại')
    } finally {
      setBusy(false)
    }
  }

  return (
    <aside className="chat-side-panel" aria-label="Thông tin cuộc trò chuyện">
      <header className="chat-side-panel-header">
        <strong>{isGroup ? 'Thông tin nhóm' : 'Thông tin'}</strong>
        <button type="button" className="chat-icon-btn" onClick={onClose} aria-label="Đóng" title="Đóng">
          <X size={16} aria-hidden="true" />
        </button>
      </header>

      <div className="chat-side-panel-body">
        <div className="chat-info-hero">
          {isGroupAdmin ? (
            <>
              <button
                type="button"
                className="chat-info-avatar-btn"
                onClick={() => avatarInput.current?.click()}
                disabled={savingAvatar}
                aria-label="Đổi ảnh nhóm"
                title="Đổi ảnh nhóm"
              >
                <ChatAvatar src={conversationAvatar(conversation)} group size={72} />
                <span className="chat-info-avatar-badge" aria-hidden="true">
                  <Camera size={14} />
                </span>
              </button>
              <input
                ref={avatarInput}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                hidden
                onChange={event => void handleAvatarPicked(event)}
              />
              {savingAvatar ? (
                <span className="chat-info-sub">Đang lưu ảnh nhóm…</span>
              ) : (
                conversation.avatarUrl && (
                  <button type="button" className="chat-link-btn" onClick={() => void removeAvatar()}>
                    Xóa ảnh nhóm
                  </button>
                )
              )}
            </>
          ) : (
            <ChatAvatar src={conversationAvatar(conversation)} group={isGroup} size={72} />
          )}

          {isGroup && editingName ? (
            <div className="chat-info-rename">
              <input
                className="modal-form-input"
                value={name}
                maxLength={150}
                autoFocus
                onChange={e => setName(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') saveName()
                  if (e.key === 'Escape') setEditingName(false)
                }}
              />
              <button type="button" className="chat-icon-btn" onClick={saveName} disabled={busy} aria-label="Lưu tên nhóm">
                <Check size={16} aria-hidden="true" />
              </button>
            </div>
          ) : (
            <h3 className="chat-info-name">
              {conversationTitle(conversation)}
              {isGroupAdmin && (
                <button
                  type="button"
                  className="chat-icon-btn"
                  onClick={() => setEditingName(true)}
                  aria-label="Đổi tên nhóm"
                  title="Đổi tên nhóm"
                >
                  <Pencil size={14} aria-hidden="true" />
                </button>
              )}
            </h3>
          )}

          <span className="chat-info-sub">
            {isGroup ? `${members.length} thành viên` : roleLabel(counterpart?.role ?? conversation.counterpartRole)}
          </span>
          {!isGroup && (counterpart?.email || conversation.counterpartEmail) && (
            <span className="chat-info-sub">{counterpart?.email || conversation.counterpartEmail}</span>
          )}

          <button type="button" className="chat-info-action" onClick={onOpenSearch}>
            <Search size={15} aria-hidden="true" />
            <span>Tìm kiếm tin nhắn</span>
          </button>
        </div>

        {isGroup && (
          <section className="chat-info-section">
            <div className="chat-info-section-head">
              <strong>Thành viên ({members.length})</strong>
              {isGroupAdmin && !adding && (
                <button type="button" className="chat-link-btn" onClick={() => setAdding(true)}>
                  <UserPlus size={14} aria-hidden="true" /> Thêm
                </button>
              )}
            </div>

            {adding && (
              <div className="chat-info-add">
                <ChatMemberPicker
                  contacts={contacts}
                  selected={toAdd}
                  onChange={setToAdd}
                  excludeIds={members.map(m => m.userId)}
                />
                <div className="chat-info-add-actions">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setAdding(false)
                      setToAdd([])
                    }}
                    disabled={busy}
                  >
                    Hủy
                  </Button>
                  <Button size="sm" onClick={saveMembers} disabled={toAdd.length === 0} loading={busy}>
                    Thêm {toAdd.length > 0 ? `(${toAdd.length})` : ''}
                  </Button>
                </div>
              </div>
            )}

            <ul className="chat-member-list">
              {members.map(m => (
                <li key={m.userId} className="chat-member-item">
                  <ChatAvatar src={m.avatarUrl} size={36} />
                  <span className="chat-member-meta">
                    <strong>
                      {m.fullName}
                      {m.userId === currentUserId && <em> (Bạn)</em>}
                    </strong>
                    <span>
                      {m.memberRole === 'ADMIN' && (
                        <span className="chat-member-admin">
                          <ShieldCheck size={11} aria-hidden="true" /> Quản trị nhóm ·{' '}
                        </span>
                      )}
                      {roleLabel(m.role)}
                    </span>
                  </span>
                  {isGroupAdmin && m.userId !== currentUserId && (
                    <button
                      type="button"
                      className="chat-icon-btn danger"
                      onClick={() => setConfirm({ kind: 'remove', member: m })}
                      title={`Xóa ${m.fullName} khỏi nhóm`}
                      aria-label={`Xóa ${m.fullName} khỏi nhóm`}
                    >
                      <UserMinus size={15} aria-hidden="true" />
                    </button>
                  )}
                </li>
              ))}
            </ul>

          </section>
        )}

        <section className="chat-info-section chat-info-danger">
          <button type="button" className="chat-info-leave" onClick={onRequestClear}>
            <Trash2 size={15} aria-hidden="true" />
            <span>Xóa đoạn chat</span>
          </button>
          {isGroup && (
            <button type="button" className="chat-info-leave" onClick={() => setConfirm({ kind: 'leave' })}>
              <LogOut size={15} aria-hidden="true" />
              <span>Rời nhóm</span>
            </button>
          )}
        </section>
      </div>

      <ChatConfirmDialog
        open={confirm !== null}
        busy={busy}
        title={confirm?.kind === 'leave' ? 'Rời nhóm?' : 'Xóa thành viên?'}
        description={
          confirm?.kind === 'leave' ? (
            <>
              Bạn sẽ không nhận được tin nhắn từ nhóm <strong>{conversationTitle(conversation)}</strong> nữa.
            </>
          ) : confirm?.kind === 'remove' ? (
            <>
              Xóa <strong>{confirm.member.fullName}</strong> khỏi nhóm?
            </>
          ) : null
        }
        confirmLabel={confirm?.kind === 'leave' ? 'Rời nhóm' : 'Xóa'}
        onConfirm={runConfirm}
        onCancel={() => setConfirm(null)}
      />
    </aside>
  )
}
