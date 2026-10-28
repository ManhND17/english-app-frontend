import { FormEvent, memo, useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { GraduationCap, LineChart, Lock, Pencil, RefreshCw, Search, Shield, Trash2, Unlock, UserCheck, UserPlus, Users, X } from 'lucide-react'
import Button from '../components/common/Button'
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
    setError('')
    setNotice('')
    setCreating(true)
    try {
      await adminService.createUser(createForm)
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
  }

  async function handleUpdateUser(e: FormEvent) {
    e.preventDefault()
    if (!editingUser) return
    setError('')
    setNotice('')
    setUpdating(true)
    try {
      await adminService.updateUser(editingUser.id, editForm)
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
                <tr key={user.id} className={`sm-row${user.isActive ? '' : ' sm-row--inactive'}`}>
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
        <div className="tm-overlay" role="dialog" aria-modal="true">
          <div className="tm-modal">
            <div className="tm-modal-header">
              <h2 className="tm-modal-title">Thêm người dùng mới</h2>
              <button
                type="button"
                className="tm-icon-btn"
                onClick={() => setIsCreateOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateUser}>
              <div className="tm-modal-body">
                <div className="modal-form-grid">
                  <div className="modal-form-group">
                    <label className="modal-form-label">Họ và tên *</label>
                    <input
                      type="text"
                      className="modal-form-input"
                      placeholder="Nguyễn Văn A"
                      value={createForm.fullName}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, fullName: e.target.value }))}
                      required
                    />
                  </div>

                  <div className="modal-form-group">
                    <label className="modal-form-label">Email đăng nhập *</label>
                    <input
                      type="email"
                      className="modal-form-input"
                      placeholder="user@example.com"
                      value={createForm.email}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, email: e.target.value }))}
                      required
                    />
                  </div>

                  <div className="modal-form-group">
                    <label className="modal-form-label">Mật khẩu khởi tạo *</label>
                    <input
                      type="password"
                      className="modal-form-input"
                      placeholder="Tối thiểu 6 ký tự"
                      value={createForm.password}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, password: e.target.value }))}
                      required
                    />
                  </div>

                  <div className="modal-form-group">
                    <label className="modal-form-label">Số điện thoại</label>
                    <input
                      type="tel"
                      className="modal-form-input"
                      placeholder="0987654321"
                      value={createForm.phone || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, phone: e.target.value }))}
                    />
                  </div>

                  <div className="modal-form-group full-width">
                    <label className="modal-form-label">Vai trò (Role) *</label>
                    <select
                      className="modal-form-select"
                      value={createForm.role}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, role: e.target.value as Role }))}
                    >
                      <option value="TEACHER">Giáo viên (TEACHER)</option>
                      <option value="STUDENT">Học viên (STUDENT)</option>
                      <option value="ADMIN">Quản trị viên (ADMIN)</option>
                    </select>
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
                  loading={creating}
                  loadingText="Đang tạo..."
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
        <div className="tm-overlay" role="dialog" aria-modal="true">
          <div className="tm-modal">
            <div className="tm-modal-header">
              <h2 className="tm-modal-title">Chỉnh sửa người dùng: {editingUser.email}</h2>
              <button
                type="button"
                className="tm-icon-btn"
                onClick={() => setEditingUser(null)}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleUpdateUser}>
              <div className="tm-modal-body">
                <div className="modal-form-grid">
                  <div className="modal-form-group">
                    <label className="modal-form-label">Họ và tên *</label>
                    <input
                      type="text"
                      className="modal-form-input"
                      value={editForm.fullName || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev, fullName: e.target.value }))}
                      required
                    />
                  </div>

                  <div className="modal-form-group">
                    <label className="modal-form-label">Số điện thoại</label>
                    <input
                      type="tel"
                      className="modal-form-input"
                      value={editForm.phone || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev, phone: e.target.value }))}
                    />
                  </div>

                  <div className="modal-form-group">
                    <label className="modal-form-label">Vai trò</label>
                    <select
                      className="modal-form-select"
                      value={editForm.role}
                      onChange={(e) => setEditForm(prev => ({ ...prev, role: e.target.value as Role }))}
                    >
                      <option value="TEACHER">Giáo viên (TEACHER)</option>
                      <option value="STUDENT">Học viên (STUDENT)</option>
                      <option value="ADMIN">Quản trị viên (ADMIN)</option>
                    </select>
                  </div>

                  <div className="modal-form-group">
                    <label className="modal-form-label">Trạng thái tài khoản</label>
                    <select
                      className="modal-form-select"
                      value={editForm.isActive ? 'true' : 'false'}
                      onChange={(e) => setEditForm(prev => ({ ...prev, isActive: e.target.value === 'true' }))}
                    >
                      <option value="true">Hoạt động (Active)</option>
                      <option value="false">Khóa (Inactive)</option>
                    </select>
                  </div>

                  <div className="modal-form-group full-width">
                    <label className="modal-form-label">Đường dẫn Avatar</label>
                    <input
                      type="url"
                      className="modal-form-input"
                      placeholder="https://example.com/avatar.jpg"
                      value={editForm.avatarUrl || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev, avatarUrl: e.target.value }))}
                    />
                  </div>
                </div>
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
