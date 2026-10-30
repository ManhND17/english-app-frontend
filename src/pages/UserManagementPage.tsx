import { ChangeEvent, FormEvent, memo, useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertTriangle, Check, Eye, EyeOff, GraduationCap, ImageUp, LineChart, Lock, Pencil, RefreshCw, Search, Shield, Sparkles, Trash2, Unlock, UserCheck, UserPlus, Users, X } from 'lucide-react'
import Button from '../components/common/Button'
import SelectMenu from '../components/common/SelectMenu'
import { uploadService } from '../services/uploadService'
import Pagination from '../components/common/Pagination'
import ConfirmDeleteModal from '../components/common/ConfirmDeleteModal'
import KpiCard from '../components/common/KpiCard'
import MessageComponent from '../components/MessageComponent'
import { adminService } from '../services/adminService'
import type { Role, UserCreateParams, UserProfile, UserUpdateParams } from '../types'
import { optimizedImageUrl } from '../utils/image'
import ScrollArea from '../components/common/ScrollArea'
import { useDebouncedSearch } from '../hooks/useDebouncedSearch'

export interface UserManagementPageProps {
  canManage?: boolean
}

/** Same rule as the backend's sign-up check: 0 or +84, then a mobile prefix and 8 digits. */
const PHONE_PATTERN = /^(0|\+84)[35789][0-9]{8}$/
const MAX_AVATAR_BYTES = 5 * 1024 * 1024

const ROLE_OPTIONS: { value: Role; label: string }[] = [
  { value: 'TEACHER', label: 'Giáo viên' },
  { value: 'STUDENT', label: 'Học viên' },
  { value: 'ADMIN', label: 'Quản trị viên' },
]
/** The backend's rules for a new account's password, checked as the admin types. */
const PASSWORD_RULES: { label: string; test: (value: string) => boolean }[] = [
  { label: '8–72 ký tự, không khoảng trắng', test: value => value.length >= 8 && value.length <= 72 && !/\s/.test(value) },
  { label: 'Chữ hoa và chữ thường', test: value => /[a-z]/.test(value) && /[A-Z]/.test(value) },
  { label: 'Ít nhất 1 chữ số', test: value => /[0-9]/.test(value) },
  { label: 'Ký tự đặc biệt (@#$%^&+=!)', test: value => /[@#$%^&+=!]/.test(value) },
]

const ROLE_CARDS: { value: Role; label: string; hint: string; icon: typeof Shield }[] = [
  { value: 'TEACHER', label: 'Giáo viên', hint: 'Quản lý lớp, giao bài, xem tiến độ', icon: UserCheck },
  { value: 'STUDENT', label: 'Học viên', hint: 'Học trên ứng dụng di động', icon: GraduationCap },
  { value: 'ADMIN', label: 'Quản trị viên', hint: 'Toàn quyền hệ thống', icon: Shield },
]

/** A password that satisfies every rule above: one of each character class, then random fill, shuffled. */
function generatePassword(length = 12) {
  const sets = ['ABCDEFGHJKLMNPQRSTUVWXYZ', 'abcdefghijkmnpqrstuvwxyz', '23456789', '@#$%&+=!']
  const all = sets.join('')
  const random = (max: number) => crypto.getRandomValues(new Uint32Array(1))[0] % max
  const chars = sets.map(set => set[random(set.length)])
  while (chars.length < length) chars.push(all[random(all.length)])
  for (let i = chars.length - 1; i > 0; i--) {
    const j = random(i + 1)
    ;[chars[i], chars[j]] = [chars[j], chars[i]]
  }
  return chars.join('')
}

const STATUS_OPTIONS: { value: 'active' | 'locked'; label: string }[] = [
  { value: 'active', label: 'Hoạt động' },
  { value: 'locked', label: 'Đã khóa' },
]

function UserManagementPage({ canManage = true }: UserManagementPageProps) {
  const navigate = useNavigate()
  const [users, setUsers] = useState<UserProfile[]>([])
  const [keywordInput, setKeywordInput] = useState('')
  const [keyword, setKeyword] = useState('')
  const [roleFilter, setRoleFilter] = useState<'ALL' | Role>('ALL')
  const [page, setPage] = useState(0)
  const [size, setSize] = useState(10)
  const [totalPages, setTotalPages] = useState(1)
  const [totalElements, setTotalElements] = useState(0)
  const [loading, setLoading] = useState(false)

  // Thông báo feedback
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  // Modal Thêm User
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [createForm, setCreateForm] = useState<UserCreateParams>({
    email: '',
    password: '',
    fullName: '',
    phone: '',
    role: 'TEACHER',
  })
  const [creating, setCreating] = useState(false)
  const [showCreatePassword, setShowCreatePassword] = useState(false)
  const createPhoneInvalid = !!createForm.phone?.trim() && !PHONE_PATTERN.test(createForm.phone.trim())
  const createPasswordValid = PASSWORD_RULES.every(rule => rule.test(createForm.password))

  // Modal Sửa User
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null)
  const [editForm, setEditForm] = useState<UserUpdateParams>({
    fullName: '',
    phone: '',
    avatarUrl: '',
    role: 'TEACHER',
    isActive: true,
  })
  const [updating, setUpdating] = useState(false)
  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  const [avatarError, setAvatarError] = useState('')
  const avatarInput = useRef<HTMLInputElement>(null)
  const editPhoneInvalid = !!editForm.phone?.trim() && !PHONE_PATTERN.test(editForm.phone.trim())

  // Modal Xóa User
  const [deletingUser, setDeletingUser] = useState<UserProfile | null>(null)
  const [deleting, setDeleting] = useState(false)

  const loadUsers = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await adminService.listUsers({
        page,
        size,
        keyword: keyword.trim() || undefined,
        role: roleFilter === 'ALL' ? undefined : roleFilter,
      })
      setUsers(res.content || [])
      setTotalPages(res.totalPages || 1)
      setTotalElements(res.totalElements || 0)
    } catch (err) {
      setUsers([])
      setTotalPages(0)
      setTotalElements(0)
      setError(err instanceof Error ? err.message : 'Không tải được danh sách người dùng.')
    } finally {
      setLoading(false)
    }
  }, [page, size, keyword, roleFilter])

  useEffect(() => {
    loadUsers()
  }, [loadUsers])

  useDebouncedSearch(keywordInput, value => { setPage(0); setKeyword(value) })

  async function handleCreateUser(e: FormEvent) {
    e.preventDefault()
    if (createPhoneInvalid || !createPasswordValid) return
    setError('')
    setNotice('')
    setCreating(true)
    try {
      await adminService.createUser({ ...createForm, email: createForm.email.trim(), phone: createForm.phone?.trim() })
      setNotice('Tạo người dùng mới thành công!')
      setIsCreateOpen(false)
      setCreateForm({ email: '', password: '', fullName: '', phone: '', role: 'TEACHER' })
      loadUsers()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không tạo được người dùng.')
    } finally {
      setCreating(false)
    }
  }

  function openEditModal(user: UserProfile) {
    setEditingUser(user)
    setEditForm({
      fullName: user.fullName,
      phone: user.phone || '',
      avatarUrl: user.avatarUrl || '',
      role: user.role,
      isActive: user.isActive,
    })
    setAvatarError('')
  }

  async function handleAvatarPicked(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setAvatarError('')
    if (!file.type.startsWith('image/')) {
      setAvatarError('Vui lòng chọn file ảnh (JPG, PNG, WebP…).')
      return
    }
    if (file.size > MAX_AVATAR_BYTES) {
      setAvatarError('Ảnh tối đa 5 MB.')
      return
    }
    setUploadingAvatar(true)
    try {
      const { url } = await uploadService.image(file)
      setEditForm(prev => ({ ...prev, avatarUrl: url }))
    } catch (err) {
      setAvatarError(err instanceof Error ? err.message : 'Không tải được ảnh lên.')
    } finally {
      setUploadingAvatar(false)
    }
  }

  async function handleUpdateUser(e: FormEvent) {
    e.preventDefault()
    if (!editingUser || editPhoneInvalid || uploadingAvatar) return
    setError('')
    setNotice('')
    setUpdating(true)
    try {
      await adminService.updateUser(editingUser.id, { ...editForm, phone: editForm.phone?.trim() })
      setNotice(`Cập nhật người dùng "${editForm.fullName}" thành công!`)
      setEditingUser(null)
      loadUsers()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không cập nhật được người dùng.')
    } finally {
      setUpdating(false)
    }
  }

  async function handleToggleActive(user: UserProfile) {
    setError('')
    setNotice('')
    const willActive = !user.isActive
    try {
      if (willActive) {
        await adminService.activateUser(user.id)
      } else {
        await adminService.deactivateUser(user.id)
      }
      setNotice(`Đã ${willActive ? 'mở khóa' : 'khóa'} tài khoản ${user.fullName}`)
      loadUsers()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không đổi được trạng thái tài khoản.')
    }
  }

  async function handleConfirmDelete() {
    if (!deletingUser) return
    setDeleting(true)
    setError('')
    try {
      await adminService.deleteUser(deletingUser.id)
      setNotice(`Đã xóa tài khoản ${deletingUser.fullName}`)
      setDeletingUser(null)
      loadUsers()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không xóa được tài khoản.')
      setDeletingUser(null)
    } finally {
      setDeleting(false)
    }
  }

  const teacherCount = users.filter(user => user.role === 'TEACHER').length
  const studentCount = users.filter(user => user.role === 'STUDENT').length
  const lockedCount = users.filter(user => !user.isActive).length
  const filtersActive = keyword.trim() !== '' || roleFilter !== 'ALL'

  return (
    <div className="sm-page">
      <MessageComponent type="error" message={error} onClose={() => setError('')} />
      <MessageComponent type="success" message={notice} onClose={() => setNotice('')} />

      <div className="sm-kpi-grid">
        <KpiCard icon={<Users size={18} />} label="Tổng người dùng" value={String(totalElements)} sub={filtersActive ? 'Theo bộ lọc hiện tại' : 'Toàn hệ thống'} />
        <KpiCard icon={<UserCheck size={18} />} label="Giáo viên" value={String(teacherCount)} sub="Trong danh sách đang hiển thị" />
        <KpiCard icon={<GraduationCap size={18} />} label="Học viên" value={String(studentCount)} sub="Trong danh sách đang hiển thị" />
        <KpiCard icon={<Lock size={18} />} label="Bị khóa" value={String(lockedCount)} sub="Trong danh sách đang hiển thị" />
      </div>

      <section className="sm-card sm-list-card">
        <div className="sm-list-toolbar">
          <div className="sm-toolbar-filters">
            <label className="sm-search-wrap">
              <Search size={15} />
              <input value={keywordInput} onChange={event => setKeywordInput(event.target.value)} placeholder="Tìm theo tên hoặc email..." aria-label="Tìm kiếm người dùng" />
            </label>
            <select className="cm-select" value={roleFilter} aria-label="Lọc theo vai trò" onChange={event => { setRoleFilter(event.target.value as 'ALL' | Role); setPage(0) }}>
              <option value="ALL">Tất cả vai trò</option>
              <option value="ADMIN">Quản trị viên</option>
              <option value="TEACHER">Giáo viên</option>
              <option value="STUDENT">Học viên</option>
            </select>
          </div>
          <div className="sm-list-actions">
            <Button variant="outline" size="icon" title="Làm mới" aria-label="Làm mới danh sách người dùng" disabled={loading} onClick={() => void loadUsers()}>
              <RefreshCw size={15} className={loading ? 'cm-spin' : ''} />
            </Button>
            {canManage && <Button variant="primary" icon={<UserPlus size={16} />} onClick={() => setIsCreateOpen(true)}>Thêm người dùng</Button>}
          </div>
        </div>

        <ScrollArea direction="horizontal" className="sm-table-wrap">
          <table className="sm-table sm-student-table">
            <thead>
              <tr>
                <th>Người dùng</th>
                <th>Số điện thoại</th>
                <th>Vai trò</th>
                <th>Ngày tạo</th>
                <th className="sm-col-status">Trạng thái</th>
                {canManage && <th className="sm-col-actions">Thao tác</th>}
              </tr>
            </thead>
            <tbody>
              {loading ? Array.from({ length: 5 }, (_, index) => (
                <tr key={index} className="cm-skeleton-row">
                  <td><span className="cm-sk cm-sk-teacher" /></td><td><span className="cm-sk cm-sk-code" /></td>
                  <td><span className="cm-sk cm-sk-badge" /></td><td><span className="cm-sk cm-sk-date" /></td>
                  <td><span className="cm-sk cm-sk-badge" /></td>
                  {canManage && <td><span className="cm-sk cm-sk-actions" /></td>}
                </tr>
              )) : users.length === 0 ? (
                <tr><td colSpan={canManage ? 6 : 5}><div className="sm-empty"><Users size={32} />
                  <strong>{filtersActive ? 'Không có người dùng phù hợp' : 'Chưa có người dùng nào'}</strong>
                  <span>{filtersActive ? 'Thử đổi từ khóa hoặc bộ lọc.' : canManage ? 'Bấm "Thêm người dùng" để tạo tài khoản.' : 'Chưa có người dùng nào trong hệ thống.'}</span>
                </div></td></tr>
              ) : users.map(user => (
                <tr key={user.id}
                  className={`sm-row${user.isActive ? '' : ' sm-row--inactive'}${canManage ? ' um-row--clickable' : ''}`}
                  title={canManage ? (user.role === 'STUDENT' ? 'Nhấp đúp để xem hồ sơ học tập' : 'Nhấp đúp để chỉnh sửa') : undefined}
                  onDoubleClick={event => {
                    if (!canManage || (event.target as HTMLElement).closest('button, a, input')) return
                    if (user.role === 'STUDENT') navigate(`/users/${user.id}/learning`)
                    else openEditModal(user)
                  }}>
                  <td>
                    <div className="sm-student-cell">
                      {user.avatarUrl
                        ? <img className="sm-avatar user-avatar-img" src={optimizedImageUrl(user.avatarUrl, 'thumb')} alt="" loading="lazy" decoding="async" />
                        : <span className="sm-avatar" aria-hidden="true">{user.fullName.charAt(0).toUpperCase()}</span>}
                      <span className="sm-student-meta">
                        <strong title={user.fullName}>{user.fullName}</strong>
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
                          <Button variant="ghost" size="icon" className="app-btn--sm" title="Hồ sơ học tập" aria-label="Hồ sơ học tập"
                            onClick={() => navigate(`/users/${user.id}/learning`)}><LineChart size={15} /></Button>
                        )}
                        <Button variant="ghost" size="icon" className="app-btn--sm" title="Chỉnh sửa thông tin" aria-label="Chỉnh sửa thông tin" onClick={() => openEditModal(user)}><Pencil size={15} /></Button>
                        <Button variant="ghost" size="icon" className="app-btn--sm" title={user.isActive ? 'Khóa tài khoản' : 'Mở khóa tài khoản'} aria-label={user.isActive ? 'Khóa tài khoản' : 'Mở khóa tài khoản'} onClick={() => void handleToggleActive(user)}>
                          {user.isActive ? <Lock size={15} /> : <Unlock size={15} />}
                        </Button>
                        <Button variant="ghost" size="icon" className="app-btn--sm cc-danger-button" title="Xóa tài khoản" aria-label="Xóa tài khoản" onClick={() => setDeletingUser(user)}><Trash2 size={15} /></Button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollArea>

        {totalElements > 0 && (
          <Pagination page={page} size={size} totalPages={totalPages} totalElements={totalElements} itemName="người dùng" loading={loading} onPageChange={setPage} onSizeChange={newSize => { setSize(newSize); setPage(0) }} />
        )}
      </section>

      {/* Modal Thêm người dùng mới */}
      {isCreateOpen && (
        <div className="tm-overlay" role="dialog" aria-modal="true" aria-labelledby="um-create-title">
          <div className="tm-modal um-edit-modal">
            <div className="tm-modal-header">
              <h2 className="tm-modal-title" id="um-create-title">Thêm người dùng mới</h2>
              <button type="button" className="tm-icon-btn" aria-label="Đóng" onClick={() => setIsCreateOpen(false)}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateUser}>
              <div className="tm-modal-body">
                <span className="modal-form-label">Vai trò <span className="cf-required">*</span></span>
                <div className="um-role-cards" role="radiogroup" aria-label="Vai trò">
                  {ROLE_CARDS.map(({ value, label, hint, icon: Icon }) => (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={createForm.role === value}
                      className={`um-role-card${createForm.role === value ? ' um-role-card--active' : ''}`}
                      onClick={() => setCreateForm(prev => ({ ...prev, role: value }))}
                    >
                      <Icon size={18} />
                      <strong>{label}</strong>
                      <small>{hint}</small>
                    </button>
                  ))}
                </div>

                <div className="modal-form-grid">
                  <div className="modal-form-group">
                    <label className="modal-form-label" htmlFor="um-create-name">Họ và tên <span className="cf-required">*</span></label>
                    <input
                      id="um-create-name"
                      type="text"
                      className="modal-form-input"
                      placeholder="Ví dụ: Nguyễn Văn A"
                      value={createForm.fullName}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, fullName: e.target.value }))}
                      minLength={2}
                      maxLength={150}
                      required
                    />
                  </div>

                  <div className="modal-form-group">
                    <label className="modal-form-label" htmlFor="um-create-phone">Số điện thoại</label>
                    <input
                      id="um-create-phone"
                      type="tel"
                      className={`modal-form-input${createPhoneInvalid ? ' modal-form-input--invalid' : ''}`}
                      placeholder="Ví dụ: 0912345678"
                      value={createForm.phone || ''}
                      aria-invalid={createPhoneInvalid}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, phone: e.target.value }))}
                    />
                    {createPhoneInvalid && (
                      <span className="profile-form-hint profile-form-hint--error">
                        Số điện thoại không hợp lệ (10 số, bắt đầu bằng 03, 05, 07, 08, 09 hoặc +84).
                      </span>
                    )}
                  </div>

                  <div className="modal-form-group full-width">
                    <label className="modal-form-label" htmlFor="um-create-email">Email đăng nhập <span className="cf-required">*</span></label>
                    <input
                      id="um-create-email"
                      type="email"
                      className="modal-form-input"
                      placeholder="ten@truong.edu.vn"
                      value={createForm.email}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, email: e.target.value }))}
                      maxLength={100}
                      autoComplete="off"
                      required
                    />
                  </div>

                  <div className="modal-form-group full-width">
                    <div className="um-label-row">
                      <label className="modal-form-label" htmlFor="um-create-password">Mật khẩu khởi tạo <span className="cf-required">*</span></label>
                      <button
                        type="button"
                        className="um-link-btn"
                        onClick={() => { setCreateForm(prev => ({ ...prev, password: generatePassword() })); setShowCreatePassword(true) }}
                      >
                        <Sparkles size={13} /> Tạo ngẫu nhiên
                      </button>
                    </div>
                    <div className="profile-password">
                      <input
                        id="um-create-password"
                        type={showCreatePassword ? 'text' : 'password'}
                        className="modal-form-input um-password-input"
                        value={createForm.password}
                        onChange={(e) => setCreateForm(prev => ({ ...prev, password: e.target.value }))}
                        autoComplete="new-password"
                        required
                      />
                      <button type="button" className="profile-password-toggle" aria-label={showCreatePassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                        onClick={() => setShowCreatePassword(current => !current)}>
                        {showCreatePassword ? <EyeOff size={17} /> : <Eye size={17} />}
                      </button>
                    </div>
                    <ul className="um-password-rules">
                      {PASSWORD_RULES.map(rule => {
                        const ok = rule.test(createForm.password)
                        return (
                          <li key={rule.label} className={ok ? 'um-password-rule--ok' : undefined}>
                            {ok ? <Check size={13} /> : <span className="um-rule-dot" aria-hidden="true" />}{rule.label}
                          </li>
                        )
                      })}
                    </ul>
                    <span className="profile-form-hint">Gửi mật khẩu này cho người dùng; họ có thể đổi sau khi đăng nhập.</span>
                  </div>
                </div>
              </div>

              <div className="modal-actions">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setIsCreateOpen(false)}
                  disabled={creating}
                >
                  Hủy
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  icon={<UserPlus size={16} />}
                  loading={creating}
                  loadingText="Đang tạo..."
                  disabled={createPhoneInvalid || !createPasswordValid}
                >
                  Tạo người dùng
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Chỉnh sửa người dùng */}
      {editingUser && (
        <div className="tm-overlay" role="dialog" aria-modal="true" aria-labelledby="um-edit-title">
          <div className="tm-modal um-edit-modal">
            <div className="tm-modal-header">
              <h2 className="tm-modal-title" id="um-edit-title">Chỉnh sửa người dùng</h2>
              <button type="button" className="tm-icon-btn" aria-label="Đóng" onClick={() => setEditingUser(null)}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleUpdateUser}>
              <div className="tm-modal-body">
                <div className="um-edit-identity">
                  {editForm.avatarUrl
                    ? <img className="sd-avatar-img um-edit-avatar" src={optimizedImageUrl(editForm.avatarUrl, 'card')} alt="Ảnh đại diện" decoding="async" />
                    : <span className="sm-avatar sd-avatar um-edit-avatar" aria-hidden="true">{(editForm.fullName || editingUser.fullName).charAt(0).toUpperCase()}</span>}
                  <div className="um-edit-identity-meta">
                    <strong>{editForm.fullName || editingUser.fullName}</strong>
                    <span>{editingUser.email}</span>
                    {editingUser.createdAt && (
                      <span className="um-edit-since">Tạo ngày {new Date(editingUser.createdAt).toLocaleDateString('vi-VN')}</span>
                    )}
                    <div className="profile-avatar-actions">
                      <input ref={avatarInput} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={event => void handleAvatarPicked(event)} />
                      <Button type="button" variant="outline" size="sm" icon={<ImageUp size={14} />} loading={uploadingAvatar} loadingText="Đang tải ảnh…"
                        onClick={() => avatarInput.current?.click()}>{editForm.avatarUrl ? 'Đổi ảnh' : 'Tải ảnh lên'}</Button>
                      {editForm.avatarUrl && !uploadingAvatar && (
                        <Button type="button" variant="ghost" size="sm" className="cc-danger-button" icon={<Trash2 size={14} />}
                          onClick={() => setEditForm(prev => ({ ...prev, avatarUrl: '' }))}>Bỏ ảnh</Button>
                      )}
                    </div>
                    {avatarError
                      ? <span className="profile-form-hint profile-form-hint--error" role="alert">{avatarError}</span>
                      : <span className="profile-form-hint">JPG, PNG hoặc WebP, tối đa 5 MB.</span>}
                  </div>
                </div>

                <div className="modal-form-grid">
                  <div className="modal-form-group">
                    <label className="modal-form-label" htmlFor="um-edit-name">Họ và tên <span className="cf-required">*</span></label>
                    <input
                      id="um-edit-name"
                      type="text"
                      className="modal-form-input"
                      value={editForm.fullName || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev, fullName: e.target.value }))}
                      required
                    />
                  </div>

                  <div className="modal-form-group">
                    <label className="modal-form-label" htmlFor="um-edit-phone">Số điện thoại</label>
                    <input
                      id="um-edit-phone"
                      type="tel"
                      className={`modal-form-input${editPhoneInvalid ? ' modal-form-input--invalid' : ''}`}
                      placeholder="Ví dụ: 0912345678"
                      value={editForm.phone || ''}
                      aria-invalid={editPhoneInvalid}
                      aria-describedby={editPhoneInvalid ? 'um-edit-phone-error' : undefined}
                      onChange={(e) => setEditForm(prev => ({ ...prev, phone: e.target.value }))}
                    />
                    {editPhoneInvalid && (
                      <span id="um-edit-phone-error" className="profile-form-hint profile-form-hint--error">
                        Số điện thoại không hợp lệ (10 số, bắt đầu bằng 03, 05, 07, 08, 09 hoặc +84).
                      </span>
                    )}
                  </div>

                  <div className="modal-form-group">
                    <span className="modal-form-label">Vai trò</span>
                    <SelectMenu
                      block
                      label="Vai trò"
                      options={ROLE_OPTIONS}
                      value={editForm.role ?? ''}
                      onChange={value => { if (value) setEditForm(prev => ({ ...prev, role: value })) }}
                    />
                  </div>

                  <div className="modal-form-group">
                    <span className="modal-form-label">Trạng thái tài khoản</span>
                    <SelectMenu
                      block
                      label="Trạng thái tài khoản"
                      options={STATUS_OPTIONS}
                      value={editForm.isActive ? 'active' : 'locked'}
                      icon={<span className={`um-status-dot${editForm.isActive ? '' : ' um-status-dot--locked'}`} />}
                      onChange={value => { if (value) setEditForm(prev => ({ ...prev, isActive: value === 'active' })) }}
                    />
                  </div>
                </div>

                {(editForm.role !== editingUser.role || (editingUser.isActive && !editForm.isActive)) && (
                  <div className="um-edit-warnings" role="status">
                    {editForm.role !== editingUser.role && (
                      <p><AlertTriangle size={15} /> Đổi vai trò từ <b>{ROLE_OPTIONS.find(o => o.value === editingUser.role)?.label}</b> sang{' '}
                        <b>{ROLE_OPTIONS.find(o => o.value === editForm.role)?.label}</b> sẽ thay đổi quyền truy cập của tài khoản này.</p>
                    )}
                    {editingUser.isActive && !editForm.isActive && (
                      <p><AlertTriangle size={15} /> Khóa tài khoản: người dùng sẽ không đăng nhập được cho đến khi được mở lại.</p>
                    )}
                  </div>
                )}
              </div>

              <div className="modal-actions">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setEditingUser(null)}
                  disabled={updating}
                >
                  Hủy
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  loading={updating}
                  loadingText="Đang lưu..."
                  disabled={uploadingAvatar || editPhoneInvalid}
                >
                  Lưu thay đổi
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Xác nhận xóa */}
      <ConfirmDeleteModal
        isOpen={Boolean(deletingUser)}
        title="Xóa tài khoản người dùng"
        itemName={deletingUser ? `${deletingUser.fullName} (${deletingUser.email})` : ''}
        isDeleting={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingUser(null)}
      />
    </div>
  )
}

export default memo(UserManagementPage)
