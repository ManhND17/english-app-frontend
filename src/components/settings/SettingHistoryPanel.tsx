import { useEffect, useState } from 'react'
import { History } from 'lucide-react'
import Pagination from '../common/Pagination'
import ScrollArea from '../common/ScrollArea'
import { toast } from '../../lib/toast'
import { systemSettingService } from '../../services/systemSettingService'
import type { PageResponse, SettingAudit, SettingAuditAction, SettingGroup } from '../../types'
import { formatDateTime } from '../../utils/format'
import { describeChange, GROUP_META, GROUP_ORDER } from './settingsMeta'
import { usePagination } from '../../hooks/usePagination'

const ACTION_LABELS: Record<SettingAuditAction, string> = { UPDATE: 'Cập nhật', RESET: 'Khôi phục mặc định' }

export default function SettingHistoryPanel() {
  const [group, setGroup] = useState<SettingGroup | ''>('')
  const { page, size, setPage, setSize } = usePagination({ defaultSize: 20 })
  const [data, setData] = useState<PageResponse<SettingAudit> | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    systemSettingService.history({ group, page, size })
      .then(result => { if (!cancelled) setData(result) })
      .catch(err => { if (!cancelled) toast.error(err instanceof Error ? err.message : 'Không tải được lịch sử thay đổi.') })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [group, page, size])

  const items = data?.content ?? []

  return (
    <>
      <div className="sm-list-toolbar">
        <select className="cm-select" value={group} aria-label="Lọc theo nhóm cấu hình"
          onChange={event => { setGroup(event.target.value as SettingGroup | ''); setPage(0) }}>
          <option value="">Mọi nhóm</option>
          {GROUP_ORDER.map(value => <option key={value} value={value}>{GROUP_META[value].title}</option>)}
        </select>
      </div>

      <ScrollArea direction="horizontal" className="sm-table-wrap">
        <table className="sm-table ss-history-table">
          <thead>
            <tr>
              <th>Thời gian</th>
              <th>Nhóm</th>
              <th>Hành động</th>
              <th>Người thực hiện</th>
              <th>Thay đổi</th>
            </tr>
          </thead>
          <tbody>
            {loading && items.length === 0 ? (
              <tr><td colSpan={5}><span className="cm-muted">Đang tải…</span></td></tr>
            ) : items.length === 0 ? (
              <tr><td colSpan={5}>
                <div className="sm-empty"><History size={32} /><strong>Chưa có thay đổi nào</strong>
                  <span>Mọi lần lưu hoặc khôi phục mặc định cấu hình sẽ được ghi lại ở đây.</span></div>
              </td></tr>
            ) : items.map(item => (
              <tr key={item.id} className="sm-row">
                <td className="sm-student-date">{formatDateTime(item.changedAt)}</td>
                <td>{GROUP_META[item.group]?.title ?? item.group}</td>
                <td>{ACTION_LABELS[item.action]}</td>
                <td>{item.changedByName ?? '—'}</td>
                <td>
                  <ul className="ss-changes">
                    {describeChange(item.group, item.oldValue, item.newValue).map(line => <li key={line}>{line}</li>)}
                  </ul>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </ScrollArea>

      {data && data.totalElements > 0 && (
        <Pagination page={page} totalPages={data.totalPages} totalElements={data.totalElements} itemName="thay đổi" loading={loading}
          size={size} onPageChange={setPage} onSizeChange={setSize} />
      )}
    </>
  )
}
