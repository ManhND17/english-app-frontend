import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { History, RefreshCw } from 'lucide-react'
import Button from '../components/common/Button'
import EmptyIllustration from '../components/common/EmptyIllustration'
import Pagination from '../components/common/Pagination'
import ScrollArea from '../components/common/ScrollArea'
import { ACTIONS_BY_TARGET, ACTION_LABEL, TARGET_LABEL } from '../components/system/systemLabels'
import { adminAuditService } from '../services/adminAuditService'
import type { AdminAuditAction, AdminAuditLog, AdminAuditTarget } from '../types'

const TARGETS = Object.keys(TARGET_LABEL) as AdminAuditTarget[]
const dateTime = (iso: string) => new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
}).format(new Date(iso))

export default function AuditLogPage() {
  const navigate = useNavigate()
  const [items, setItems] = useState<AdminAuditLog[]>([])
  const [page, setPage] = useState(0)
  const [size, setSize] = useState(20)
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState(0)
  const [targetType, setTargetType] = useState<AdminAuditTarget | ''>('')
  const [action, setAction] = useState<AdminAuditAction | ''>('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const latestLoad = useRef(0)

  const load = useCallback(async () => {
    const loadId = ++latestLoad.current
    setLoading(true)
    setError('')
    try {
      const result = await adminAuditService.list({
        page, size, targetType: targetType || undefined, action: action || undefined, from: from || undefined, to: to || undefined,
      })
      if (loadId !== latestLoad.current) return
      setItems(result.content)
      setTotalPages(result.totalPages)
      setTotalElements(result.totalElements)
    } catch (err) {
      if (loadId === latestLoad.current) setError(err instanceof Error ? err.message : 'Không tải được nhật ký.')
    } finally {
      if (loadId === latestLoad.current) setLoading(false)
    }
  }, [page, size, targetType, action, from, to])

  useEffect(() => {
    void load()
    return () => { latestLoad.current += 1 }
  }, [load])

  const changeTarget = (value: AdminAuditTarget | '') => {
    setTargetType(value)
    setAction('')
    setPage(0)
  }

  const openTarget = (log: AdminAuditLog) => {
    if (log.targetId === null) return
    if (log.targetType === 'COURSE' && log.action !== 'COURSE_DELETED') navigate(`/courses/${log.targetId}`)
    else if (log.targetType === 'USER' && log.targetLabel) navigate('/users')
    else if (log.targetType === 'SUBSCRIPTION') navigate('/subscriptions')
    else if (log.targetType === 'ENROLLMENT_REQUEST') navigate('/enrollment-requests')
  }

  const targetText = (log: AdminAuditLog) => {
    const id = log.targetId !== null ? ` #${log.targetId}` : ''
    if (log.targetType === 'USER' && !log.targetLabel) return `Tài khoản${id} (đã xóa)`
    return log.targetLabel ? `${log.targetLabel}${id}` : `${TARGET_LABEL[log.targetType]}${id}`
  }

  const actionOptions = targetType ? ACTIONS_BY_TARGET[targetType] : (Object.keys(ACTION_LABEL) as AdminAuditAction[])

  return (
    <div className="ov-page">
      <section className="sm-card sm-list-card">
        <div className="sm-list-toolbar">
          <div className="sm-toolbar-filters">
            <select className="cm-select" value={targetType} aria-label="Lọc theo đối tượng" onChange={event => changeTarget(event.target.value as AdminAuditTarget | '')}>
              <option value="">Mọi đối tượng</option>
              {TARGETS.map(target => <option key={target} value={target}>{TARGET_LABEL[target]}</option>)}
            </select>
            <select className="cm-select" value={action} aria-label="Lọc theo thao tác" onChange={event => { setAction(event.target.value as AdminAuditAction | ''); setPage(0) }}>
              <option value="">Mọi thao tác</option>
              {actionOptions.map(item => <option key={item} value={item}>{ACTION_LABEL[item]}</option>)}
            </select>
            <label className="al-date">Từ <input type="date" value={from} max={to || undefined} onChange={event => { setFrom(event.target.value); setPage(0) }} /></label>
            <label className="al-date">Đến <input type="date" value={to} min={from || undefined} onChange={event => { setTo(event.target.value); setPage(0) }} /></label>
          </div>
          <div className="sm-list-actions">
            <Button variant="outline" size="icon" title="Làm mới" aria-label="Làm mới nhật ký" disabled={loading} onClick={() => void load()}>
              <RefreshCw size={15} className={loading ? 'cm-spin' : ''} />
            </Button>
          </div>
        </div>

        {error && <p className="ps-error" role="alert">{error}</p>}

        {!loading && !error && items.length === 0 ? (
          <div className="ov-empty">
            <EmptyIllustration />
            <p>Chưa có thao tác nào khớp bộ lọc. Nhật ký ghi lại các thao tác quản trị từ khi tính năng được bật.</p>
          </div>
        ) : (
          <ScrollArea direction="horizontal" className="sm-table-wrap">
            <table className="sm-table al-table">
              <thead>
                <tr>
                  <th>Thời gian</th>
                  <th>Người thực hiện</th>
                  <th>Thao tác</th>
                  <th>Đối tượng</th>
                  <th>Chi tiết</th>
                </tr>
              </thead>
              <tbody>
                {items.map(log => (
                  <tr key={log.id}>
                    <td className="al-time">{dateTime(log.createdAt)}</td>
                    <td>{log.actorName ?? (log.actorId === null ? 'Hệ thống' : `Tài khoản #${log.actorId}`)}</td>
                    <td><span className={`al-action al-action--${log.targetType.toLowerCase()}`}>{ACTION_LABEL[log.action]}</span></td>
                    <td>
                      <button type="button" className="ov-link" onClick={() => openTarget(log)}>{targetText(log)}</button>
                    </td>
                    <td className="al-detail" title={log.detail ?? undefined}>{log.detail ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </ScrollArea>
        )}

        {totalElements > 0 && (
          <Pagination page={page} size={size} totalPages={totalPages} totalElements={totalElements} itemName="thao tác"
            loading={loading} onPageChange={setPage} onSizeChange={next => { setSize(next); setPage(0) }} />
        )}
      </section>

      <p className="cm-muted al-note"><History size={14} /> Thay đổi cấu hình hệ thống có lịch sử riêng ở trang Cấu hình hệ thống.</p>
    </div>
  )
}
