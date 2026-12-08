import { memo } from 'react'
import { LineChart, Lock, Pencil, Shield, Trash2, Unlock, UserCheck, Users } from 'lucide-react'
import Button from '../common/Button'
import { optimizedImageUrl } from '../../utils/image'
import type { UserProfile } from '../../types'

export interface UserTableRowProps {
  user: UserProfile
  canManage: boolean
  isSelf: boolean
  busy: boolean
  onOpenLearning: (user: UserProfile) => void
  onEdit: (user: UserProfile) => void
  onToggleActive: (user: UserProfile) => void
  onDelete: (user: UserProfile) => void
}

function UserTableRow({ user, canManage, isSelf, busy, onOpenLearning, onEdit, onToggleActive, onDelete }: UserTableRowProps) {
  const lockLabel = user.isActive ? 'Khóa tài khoản' : 'Mở khóa tài khoản'

  return (
    <tr
      className={`sm-row${user.isActive ? '' : ' sm-row--inactive'}${canManage ? ' um-row--clickable' : ''}`}
      title={canManage ? (user.role === 'STUDENT' ? 'Nhấp đúp để xem hồ sơ học tập' : 'Nhấp đúp để chỉnh sửa') : undefined}
      onDoubleClick={event => {
        if (!canManage || (event.target as HTMLElement).closest('button, a, input')) return
        if (user.role === 'STUDENT') onOpenLearning(user)
        else onEdit(user)
      }}
    >
      <td>
        <div className="sm-student-cell">
          {user.avatarUrl
            ? <img className="sm-avatar user-avatar-img" src={optimizedImageUrl(user.avatarUrl, 'thumb')} alt="" loading="lazy" decoding="async" />
            : <span className="sm-avatar" aria-hidden="true">{user.fullName.charAt(0).toUpperCase()}</span>}
          <span className="sm-student-meta">
            <strong title={user.fullName}>{user.fullName}{isSelf && <span className="um-self-badge">Bạn</span>}</strong>
            <span title={user.email}>{user.email}</span>
          </span>
        </div>
      </td>
      <td className="sm-student-date">{user.phone || '—'}</td>
      <td>
        {user.role === 'ADMIN' ? <span className="badge-role-admin"><Shield size={12} /> Admin</span>
          : user.role === 'TEACHER' ? <span className="badge-role-teacher"><UserCheck size={12} /> Giáo viên</span>
          : <span className="badge-role-student"><Users size={12} /> Học viên</span>}
      </td>
      <td className="sm-student-date">
        <span className={`um-provider-badge ${user.provider === 'GOOGLE' ? 'um-provider-badge--google' : 'um-provider-badge--email'}`}>
          {user.provider === 'GOOGLE' ? 'Google' : 'Email'}
        </span>
      </td>
      <td className="sm-student-date">{user.createdAt ? new Date(user.createdAt).toLocaleDateString('vi-VN') : '—'}</td>
      <td>
        <span className={`sm-status ${user.isActive ? 'sm-status--active' : 'sm-status--inactive'}`}>
          <i aria-hidden="true" />{user.isActive ? 'Hoạt động' : 'Bị khóa'}
        </span>
      </td>
      {canManage && (
        <td>
          <div className="sm-actions-wrap">
            {user.role === 'STUDENT' && (
              <Button variant="ghost" size="icon" className="app-btn--sm" title="Hồ sơ học tập" aria-label="Hồ sơ học tập" onClick={() => onOpenLearning(user)}><LineChart size={15} /></Button>
            )}
            <Button variant="ghost" size="icon" className="app-btn--sm" title="Chỉnh sửa thông tin" aria-label="Chỉnh sửa thông tin" onClick={() => onEdit(user)}><Pencil size={15} /></Button>
            {!isSelf && (
              <>
                <Button variant="ghost" size="icon" className="app-btn--sm" title={lockLabel} aria-label={lockLabel} disabled={busy} onClick={() => onToggleActive(user)}>
                  {user.isActive ? <Lock size={15} /> : <Unlock size={15} />}
                </Button>
                <Button variant="ghost" size="icon" className="app-btn--sm cc-danger-button" title="Xóa tài khoản" aria-label="Xóa tài khoản" disabled={busy} onClick={() => onDelete(user)}><Trash2 size={15} /></Button>
              </>
            )}
          </div>
        </td>
      )}
    </tr>
  )
}

export default memo(UserTableRow)
