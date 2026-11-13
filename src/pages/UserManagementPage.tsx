import { memo, useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowDown, ArrowUp, ArrowUpDown, GraduationCap, Lock, RefreshCw, Search, UserCheck, UserPlus, Users } from 'lucide-react'
import Button from '../components/common/Button'
import Pagination from '../components/common/Pagination'
import ConfirmDeleteModal from '../components/common/ConfirmDeleteModal'
import KpiCard from '../components/common/KpiCard'
import ScrollArea from '../components/common/ScrollArea'
import MessageComponent from '../components/MessageComponent'
import UserCreateModal from '../components/users/UserCreateModal'
import UserEditModal from '../components/users/UserEditModal'
import UserTableRow from '../components/users/UserTableRow'
import { adminService } from '../services/adminService'
import { useDebouncedSearch } from '../hooks/useDebouncedSearch'
import { usePagination } from '../hooks/usePagination'
import { currentUserId } from '../lib/currentUser'
import type { Role, UserCreateParams, UserProfile, UserStats, UserUpdateParams } from '../types'

export interface UserManagementPageProps {
  canManage?: boolean
}

type SortColumn = 'fullName' | 'createdAt'
type SortDirection = 'asc' | 'desc'
type StatusFilter = 'ALL' | 'active' | 'locked'

const ROLES: Role[] = ['ADMIN', 'TEACHER', 'STUDENT']
const DEFAULT_SORT: { column: SortColumn; direction: SortDirection } = { column: 'createdAt', direction: 'desc' }
const DEFAULT_DIRECTION: Record<SortColumn, SortDirection> = { fullName: 'asc', createdAt: 'desc' }

type Sort = { column: SortColumn; direction: SortDirection }

function readSort(value: string | null): Sort {
  const [column, direction] = (value ?? '').split(',')
  if ((column === 'fullName' || column === 'createdAt') && (direction === 'asc' || direction === 'desc')) return { column, direction }
  return DEFAULT_SORT
}

function SortHeader({ label, column, sort, onSort }: { label: string; column: SortColumn; sort: Sort; onSort: (column: SortColumn) => void }) {
  const active = sort.column === column
  const Icon = !active ? ArrowUpDown : sort.direction === 'asc' ? ArrowUp : ArrowDown
  return (
    <th aria-sort={active ? (sort.direction === 'asc' ? 'ascending' : 'descending') : 'none'}>
      <button type="button" className={`um-sort-btn${active ? ' um-sort-btn--active' : ''}`} onClick={() => onSort(column)}>
        {label}<Icon size={12} aria-hidden="true" />
      </button>
    </th>
  )
}

function UserManagementPage({ canManage = true }: UserManagementPageProps) {
  const navigate = useNavigate()
  const { page, size, setPage, setSize, searchParams, updateParams } = usePagination({ defaultSize: 10, syncUrl: true })

  const keyword = (searchParams.get('q') ?? '').trim()
  const roleParam = searchParams.get('role') as Role | null
  const roleFilter: 'ALL' | Role = roleParam && ROLES.includes(roleParam) ? roleParam : 'ALL'
  const statusParam = searchParams.get('status')
  const statusFilter: StatusFilter = statusParam === 'active' || statusParam === 'locked' ? statusParam : 'ALL'
  const sort = readSort(searchParams.get('sort'))
  const [keywordInput, setKeywordInput] = useState(keyword)

  const [users, setUsers] = useState<UserProfile[]>([])
  const [totalPages, setTotalPages] = useState(1)
  const [totalElements, setTotalElements] = useState(0)
  const [loading, setLoading] = useState(false)
  const [stats, setStats] = useState<UserStats | null>(null)
  const [pendingIds, setPendingIds] = useState<Set<number>>(new Set())

  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null)
  const [lockingUser, setLockingUser] = useState<UserProfile | null>(null)
  const [locking, setLocking] = useState(false)
  const [deletingUser, setDeletingUser] = useState<UserProfile | null>(null)
  const [deleting, setDeleting] = useState(false)

  const meId = currentUserId()
  const latestRequest = useRef(0)

  const loadUsers = useCallback(async () => {
    const requestId = ++latestRequest.current
    setLoading(true)
    try {
      const res = await adminService.listUsers({
        page,
        size,
        keyword: keyword || undefined,
        role: roleFilter === 'ALL' ? undefined : roleFilter,
        isActive: statusFilter === 'ALL' ? undefined : statusFilter === 'active',
        sort: `${sort.column},${sort.direction}`,
      })
      if (requestId !== latestRequest.current) return
      setUsers(res.content || [])
      setTotalPages(res.totalPages || 1)
      setTotalElements(res.totalElements || 0)
      setError('')
    } catch (err) {
      if (requestId !== latestRequest.current) return
      setUsers([])
      setTotalPages(0)
      setTotalElements(0)
      setError(err instanceof Error ? err.message : 'Không tải được danh sách người dùng.')
    } finally {
      if (requestId === latestRequest.current) setLoading(false)
    }
  }, [page, size, keyword, roleFilter, statusFilter, sort.column, sort.direction])

  const loadStats = useCallback(async () => {
    try {
      setStats(await adminService.userStats())
    } catch {
      // The cards fall back to "—"; the list's own error toast already covers a backend outage.
    }
  }, [])

  useEffect(() => { void loadUsers() }, [loadUsers])
  useEffect(() => { void loadStats() }, [loadStats])

  const refresh = useCallback(() => { void loadUsers(); void loadStats() }, [loadUsers, loadStats])

  useDebouncedSearch(keywordInput, value => updateParams(params => { if (value) params.set('q', value); else params.delete('q') }))

  const changeRole = (value: 'ALL' | Role) => updateParams(params => { if (value === 'ALL') params.delete('role'); else params.set('role', value) })
  const changeStatus = (value: StatusFilter) => updateParams(params => { if (value === 'ALL') params.delete('status'); else params.set('status', value) })
  const changeSort = (column: SortColumn) => updateParams(params => {
    const direction = sort.column === column ? (sort.direction === 'asc' ? 'desc' : 'asc') : DEFAULT_DIRECTION[column]
    if (column === DEFAULT_SORT.column && direction === DEFAULT_SORT.direction) params.delete('sort')
    else params.set('sort', `${column},${direction}`)
  })

  const markPending = (id: number, pending: boolean) => setPendingIds(current => {
    const next = new Set(current)
    if (pending) next.add(id)
    else next.delete(id)
    return next
  })

  async function handleCreate(params: UserCreateParams) {
    try {
      await adminService.createUser(params)
      setNotice('Tạo người dùng mới thành công!')
      setIsCreateOpen(false)
      refresh()
      return true
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không tạo được người dùng.')
      return false
    }
  }

  async function handleUpdate(payload: UserUpdateParams) {
    if (!editingUser) return false
    try {
      await adminService.updateUser(editingUser.id, payload)
      setNotice(`Cập nhật người dùng "${payload.fullName}" thành công!`)
      setEditingUser(null)
      refresh()
      return true
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không cập nhật được người dùng.')
      return false
    }
  }

  async function handleResetPassword(password: string) {
    if (!editingUser) return false
    try {
      await adminService.resetUserPassword(editingUser.id, password)
      setNotice(`Đã đặt lại mật khẩu cho ${editingUser.fullName}. Hãy gửi mật khẩu mới cho họ.`)
      return true
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không đặt lại được mật khẩu.')
      return false
    }
  }

  const setActive = useCallback(async (user: UserProfile, willActive: boolean) => {
    markPending(user.id, true)
    try {
      if (willActive) await adminService.activateUser(user.id)
      else await adminService.deactivateUser(user.id)
      setNotice(`Đã ${willActive ? 'mở khóa' : 'khóa'} tài khoản ${user.fullName}`)
      refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không đổi được trạng thái tài khoản.')
    } finally {
      markPending(user.id, false)
    }
  }, [refresh])

  const handleToggleActive = useCallback((user: UserProfile) => {
    if (user.isActive) setLockingUser(user)
    else void setActive(user, true)
  }, [setActive])

  async function handleConfirmLock() {
    if (!lockingUser) return
    setLocking(true)
    await setActive(lockingUser, false)
    setLocking(false)
    setLockingUser(null)
  }

  async function handleConfirmDelete() {
    if (!deletingUser) return
    setDeleting(true)
    try {
      await adminService.deleteUser(deletingUser.id)
      setNotice(`Đã xóa tài khoản ${deletingUser.fullName}`)
      refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không xóa được tài khoản.')
    } finally {
      setDeleting(false)
      setDeletingUser(null)
    }
  }

  const openLearning = useCallback((user: UserProfile) => navigate(`/users/${user.id}/learning`), [navigate])
  const openEdit = useCallback((user: UserProfile) => setEditingUser(user), [])
  const askDelete = useCallback((user: UserProfile) => setDeletingUser(user), [])

  const filtersActive = keyword !== '' || roleFilter !== 'ALL' || statusFilter !== 'ALL'
  const statValue = (value: number | undefined) => value === undefined ? '—' : String(value)
  const columnCount = canManage ? 7 : 6

  return (
    <div className="sm-page">
      <MessageComponent type="error" message={error} onClose={() => setError('')} />
      <MessageComponent type="success" message={notice} onClose={() => setNotice('')} />

      <div className="sm-kpi-grid">
        <KpiCard icon={<Users size={18} />} label="Tổng người dùng" value={statValue(stats?.total)} sub="Toàn hệ thống" />
        <KpiCard icon={<UserCheck size={18} />} label="Giáo viên" value={statValue(stats?.teachers)} sub="Toàn hệ thống" />
        <KpiCard icon={<GraduationCap size={18} />} label="Học viên" value={statValue(stats?.students)} sub="Toàn hệ thống" />
        <KpiCard icon={<Lock size={18} />} label="Bị khóa" value={statValue(stats?.locked)} sub="Toàn hệ thống" />
      </div>

      <section className="sm-card sm-list-card">
        <div className="sm-list-toolbar">
          <div className="sm-toolbar-filters">
            <label className="sm-search-wrap">
              <Search size={15} />
              <input value={keywordInput} onChange={event => setKeywordInput(event.target.value)} placeholder="Tìm theo tên, email, SĐT hoặc ID..." aria-label="Tìm kiếm người dùng" />
            </label>
            <select className="cm-select" value={roleFilter} aria-label="Lọc theo vai trò" onChange={event => changeRole(event.target.value as 'ALL' | Role)}>
              <option value="ALL">Tất cả vai trò</option>
              <option value="ADMIN">Quản trị viên</option>
              <option value="TEACHER">Giáo viên</option>
              <option value="STUDENT">Học viên</option>
            </select>
            <select className="cm-select" value={statusFilter} aria-label="Lọc theo trạng thái" onChange={event => changeStatus(event.target.value as StatusFilter)}>
              <option value="ALL">Mọi trạng thái</option>
              <option value="active">Hoạt động</option>
              <option value="locked">Bị khóa</option>
            </select>
          </div>
          <div className="sm-list-actions">
            <Button variant="outline" size="icon" title="Làm mới" aria-label="Làm mới danh sách người dùng" disabled={loading} onClick={refresh}>
              <RefreshCw size={15} className={loading ? 'cm-spin' : ''} />
            </Button>
            {canManage && <Button variant="primary" icon={<UserPlus size={16} />} onClick={() => setIsCreateOpen(true)}>Thêm người dùng</Button>}
          </div>
        </div>

        <ScrollArea direction="horizontal" className="sm-table-wrap">
          <table className="sm-table sm-student-table">
            <thead>
              <tr>
                <SortHeader label="Người dùng" column="fullName" sort={sort} onSort={changeSort} />
                <th>Số điện thoại</th>
                <th>Vai trò</th>
                <th>Đăng nhập</th>
                <SortHeader label="Ngày tạo" column="createdAt" sort={sort} onSort={changeSort} />
                <th className="sm-col-status">Trạng thái</th>
                {canManage && <th className="sm-col-actions">Thao tác</th>}
              </tr>
            </thead>
            <tbody>
              {loading ? Array.from({ length: 5 }, (_, index) => (
                <tr key={index} className="cm-skeleton-row">
                  <td><span className="cm-sk cm-sk-teacher" /></td><td><span className="cm-sk cm-sk-code" /></td>
                  <td><span className="cm-sk cm-sk-badge" /></td><td><span className="cm-sk cm-sk-badge" /></td>
                  <td><span className="cm-sk cm-sk-date" /></td><td><span className="cm-sk cm-sk-badge" /></td>
                  {canManage && <td><span className="cm-sk cm-sk-actions" /></td>}
                </tr>
              )) : users.length === 0 ? (
                <tr><td colSpan={columnCount}><div className="sm-empty"><Users size={32} />
                  <strong>{filtersActive ? 'Không có người dùng phù hợp' : 'Chưa có người dùng nào'}</strong>
                  <span>{filtersActive ? 'Thử đổi từ khóa hoặc bộ lọc.' : canManage ? 'Bấm "Thêm người dùng" để tạo tài khoản.' : 'Chưa có người dùng nào trong hệ thống.'}</span>
                </div></td></tr>
              ) : users.map(user => (
                <UserTableRow
                  key={user.id}
                  user={user}
                  canManage={canManage}
                  isSelf={user.id === meId}
                  busy={pendingIds.has(user.id)}
                  onOpenLearning={openLearning}
                  onEdit={openEdit}
                  onToggleActive={handleToggleActive}
                  onDelete={askDelete}
                />
              ))}
            </tbody>
          </table>
        </ScrollArea>

        {totalElements > 0 && (
          <Pagination page={page} size={size} totalPages={totalPages} totalElements={totalElements} itemName="người dùng" loading={loading} onPageChange={setPage} onSizeChange={setSize} />
        )}
      </section>

      {isCreateOpen && <UserCreateModal onClose={() => setIsCreateOpen(false)} onSubmit={handleCreate} />}

      {editingUser && (
        <UserEditModal
          key={editingUser.id}
          user={editingUser}
          isSelf={editingUser.id === meId}
          onClose={() => setEditingUser(null)}
          onSubmit={handleUpdate}
          onResetPassword={handleResetPassword}
        />
      )}

      <ConfirmDeleteModal
        isOpen={Boolean(lockingUser)}
        tone="warning"
        title="Khóa tài khoản"
        itemName={lockingUser ? `${lockingUser.fullName} (${lockingUser.email})` : ''}
        message={<>Khóa tài khoản <strong>{lockingUser?.fullName}</strong>?</>}
        note="Người dùng sẽ bị đăng xuất và không đăng nhập được cho đến khi được mở khóa."
        confirmLabel="Khóa tài khoản"
        loadingLabel="Đang khóa..."
        confirmIcon={<Lock size={16} />}
        isDeleting={locking}
        onConfirm={() => void handleConfirmLock()}
        onCancel={() => setLockingUser(null)}
      />

      <ConfirmDeleteModal
        isOpen={Boolean(deletingUser)}
        title="Xóa tài khoản người dùng"
        itemName={deletingUser ? `${deletingUser.fullName} (${deletingUser.email})` : ''}
        isDeleting={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeletingUser(null)}
      />
    </div>
  )
}

export default memo(UserManagementPage)
