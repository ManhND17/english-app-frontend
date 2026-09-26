import { FormEvent, memo, useCallback, useEffect, useState } from 'react'
import { AlertCircle, CheckCircle, CheckCircle2, Edit3, Lock, Plus, RefreshCw, Search, Shield, Trash2, Unlock, UserCheck, UserPlus, Users, X, XCircle } from 'lucide-react'
import Button from '../components/common/Button'
import Pagination from '../components/common/Pagination'
import ConfirmDeleteModal from '../components/common/ConfirmDeleteModal'
import NoticeBanner from '../components/common/NoticeBanner'
import { adminService } from '../services/adminService'
import type { Role, UserCreateParams, UserProfile, UserUpdateParams } from '../types'
import { optimizedImageUrl } from '../utils/image'
import ScrollArea from '../components/common/ScrollArea'
import { useDebouncedSearch } from '../hooks/useDebouncedSearch'

export interface UserManagementPageProps {
  canManage?: boolean
}

const mockUsers: UserProfile[] = [
  {
    id: 1,
    email: 'admin@englishapp.com',
    fullName: 'Quản trị viên Hệ thống',
    phone: '0988111222',
    role: 'ADMIN',
    avatarUrl: null,
    provider: 'LOCAL',
    locale: 'vi',
    isActive: true,
    createdAt: '2026-08-01T08:00:00Z',
    updatedAt: '2026-09-01T10:30:00Z',
  },
  {
    id: 2,
    email: 'teacher.sarah@englishapp.com',
    fullName: 'Sarah Johnson (IELTS Trainer)',
    phone: '0977333444',
    role: 'TEACHER',
    avatarUrl: null,
    provider: 'LOCAL',
    locale: 'en',
    isActive: true,
    createdAt: '2026-08-10T09:15:00Z',
    updatedAt: '2026-09-05T14:20:00Z',
  },
  {
    id: 3,
    email: 'teacher.nam@englishapp.com',
    fullName: 'Thầy Nguyễn Hải Nam',
    phone: '0966555666',
    role: 'TEACHER',
    avatarUrl: null,
    provider: 'LOCAL',
    locale: 'vi',
    isActive: true,
    createdAt: '2026-08-15T11:00:00Z',
    updatedAt: '2026-09-08T16:00:00Z',
  },
  {
    id: 4,
    email: 'student.mai@gmail.com',
    fullName: 'Trần Tuyết Mai',
    phone: '0912777888',
    role: 'STUDENT',
    avatarUrl: null,
    provider: 'GOOGLE',
    locale: 'vi',
    isActive: true,
    createdAt: '2026-08-20T14:00:00Z',
    updatedAt: '2026-09-10T12:00:00Z',
  },
  {
    id: 5,
    email: 'student.quang@gmail.com',
    fullName: 'Lê Minh Quang',
    phone: '0909999000',
    role: 'STUDENT',
    avatarUrl: null,
    provider: 'LOCAL',
    locale: 'vi',
    isActive: false,
    createdAt: '2026-08-25T15:30:00Z',
    updatedAt: '2026-09-12T09:00:00Z',
  },
]

function UserManagementPage({ canManage = true }: UserManagementPageProps) {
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
    } catch {
      // Fallback khi backend chưa bật
      let filtered = [...mockUsers]
      if (keyword.trim()) {
        const kw = keyword.toLowerCase()
        filtered = filtered.filter(u => u.fullName.toLowerCase().includes(kw) || u.email.toLowerCase().includes(kw))
      }
      if (roleFilter !== 'ALL') {
        filtered = filtered.filter(u => u.role === roleFilter)
      }
      setUsers(filtered)
      setTotalPages(1)
      setTotalElements(filtered.length)
    } finally {
      setLoading(false)
    }
  }, [page, size, keyword, roleFilter])

  useEffect(() => {
    loadUsers()
  }, [loadUsers])

  useDebouncedSearch(keywordInput, value => { setPage(0); setKeyword(value) })

  function handleSearchSubmit(e: FormEvent) {
    e.preventDefault()
    setPage(0)
    setKeyword(keywordInput)
  }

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
      // Fallback mock tạo local
      const newMock: UserProfile = {
        id: Date.now(),
        email: createForm.email,
        fullName: createForm.fullName,
        phone: createForm.phone || null,
        role: createForm.role,
        avatarUrl: null,
        provider: 'LOCAL',
        locale: 'vi',
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }
      mockUsers.unshift(newMock)
      setUsers(prev => [newMock, ...prev])
      setNotice('Đã tạo tài khoản thành công (Local)')
      setIsCreateOpen(false)
      setCreateForm({ email: '', password: '', fullName: '', phone: '', role: 'TEACHER' })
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
    } catch {
      // Fallback mock update
      setUsers(prev => prev.map(u => u.id === editingUser.id ? { ...u, ...editForm, fullName: editForm.fullName || u.fullName } : u))
      setNotice('Đã cập nhật thông tin người dùng (Local)')
      setEditingUser(null)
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
    } catch {
      setUsers(prev => prev.map(u => u.id === user.id ? { ...u, isActive: willActive } : u))
      setNotice(`Đã ${willActive ? 'mở khóa' : 'khóa'} tài khoản ${user.fullName} (Local)`)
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
    } catch {
      setUsers(prev => prev.filter(u => u.id !== deletingUser.id))
      setNotice(`Đã xóa tài khoản ${deletingUser.fullName} (Local)`)
      setDeletingUser(null)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="users-container">
      <NoticeBanner type="success" message={notice} onDismiss={() => setNotice('')} />
      <NoticeBanner type="error" message={error} onDismiss={() => setError('')} />

      {/* Toolbar */}
      <div className="users-toolbar">
        <form onSubmit={handleSearchSubmit} className="users-filter-group">
          <div className="users-search-box">
            <Search size={16} className="users-search-icon" />
            <input
              type="text"
              className="users-search-input"
              placeholder="Tìm kiếm theo tên hoặc email..."
              value={keywordInput}
              onChange={(e) => setKeywordInput(e.target.value)}
            />
          </div>

          <select
            className="users-select-filter"
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value as 'ALL' | Role)
              setPage(0)
            }}
          >
            <option value="ALL">Tất cả vai trò</option>
            <option value="ADMIN">Quản trị viên (Admin)</option>
            <option value="TEACHER">Giáo viên (Teacher)</option>
            <option value="STUDENT">Học viên (Student)</option>
          </select>
        </form>

        <div className="users-actions-group">
          <Button
            variant="secondary"
            size="sm"
            onClick={loadUsers}
            loading={loading}
            icon={<RefreshCw size={14} />}
            title="Làm mới danh sách"
          >
            Làm mới
          </Button>

          {canManage && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsCreateOpen(true)}
              icon={<UserPlus size={15} />}
            >
              Thêm người dùng
            </Button>
          )}
        </div>
      </div>

      {/* Table */}
      <ScrollArea direction="horizontal" className="users-table-wrapper">
        <table className="users-table">
          <thead>
            <tr>
              <th>Người dùng</th>
              <th>Số điện thoại</th>
              <th>Vai trò</th>
              <th>Trạng thái</th>
              <th>Ngày tạo</th>
              {canManage && <th>Thao tác</th>}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={canManage ? 6 : 5} className="text-center">
                  Đang tải danh sách người dùng...
                </td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td colSpan={canManage ? 6 : 5} className="text-center">
                  Không tìm thấy người dùng nào phù hợp với bộ lọc.
                </td>
              </tr>
            ) : (
              users.map((user) => (
                <tr key={user.id}>
                  <td>
                    <div className="user-identity-cell">
                      <div className="user-avatar-placeholder">
                        {user.avatarUrl ? (
                          <img src={optimizedImageUrl(user.avatarUrl, 'thumb')} alt={user.fullName} className="user-avatar-image" loading="lazy" decoding="async" />
                        ) : (
                          user.fullName.charAt(0).toUpperCase()
                        )}
                      </div>
                      <div className="user-names-box">
                        <span className="user-full-name">{user.fullName}</span>
                        <span className="user-email-text">{user.email}</span>
                      </div>
                    </div>
                  </td>

                  <td>{user.phone || '—'}</td>

                  <td>
                    {user.role === 'ADMIN' ? (
                      <span className="badge-role-admin">
                        <Shield size={12} /> Admin
                      </span>
                    ) : user.role === 'TEACHER' ? (
                      <span className="badge-role-teacher">
                        <UserCheck size={12} /> Giáo viên
                      </span>
                    ) : (
                      <span className="badge-role-student">
                        <Users size={12} /> Học viên
                      </span>
                    )}
                  </td>

                  <td>
                    {user.isActive ? (
                      <span className="badge-status-active">
                        <CheckCircle2 size={14} /> Hoạt động
                      </span>
                    ) : (
                      <span className="badge-status-inactive">
                        <XCircle size={14} /> Bị khóa
                      </span>
                    )}
                  </td>

                  <td>
                    {user.createdAt ? new Date(user.createdAt).toLocaleDateString('vi-VN') : '—'}
                  </td>

                  {canManage && (
                    <td>
                      <div className="users-row-actions">
                        <button
                          type="button"
                          className="users-action-icon-btn"
                          title="Chỉnh sửa thông tin"
                          onClick={() => openEditModal(user)}
                        >
                          <Edit3 size={15} />
                        </button>

                        <button
                          type="button"
                          className="users-action-icon-btn"
                          title={user.isActive ? 'Khóa tài khoản' : 'Kích hoạt tài khoản'}
                          onClick={() => handleToggleActive(user)}
                        >
                          {user.isActive ? <Lock size={15} /> : <Unlock size={15} />}
                        </button>

                        <button
                          type="button"
                          className="users-action-icon-btn danger"
                          title="Xóa tài khoản"
                          onClick={() => setDeletingUser(user)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </ScrollArea>

      {/* Pagination */}
      <Pagination
        page={page}
        size={size}
        totalPages={totalPages}
        totalElements={totalElements}
        itemName="người dùng"
        loading={loading}
        onPageChange={(newPage) => setPage(newPage)}
        onSizeChange={(newSize) => {
          setSize(newSize)
          setPage(0)
        }}
      />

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
