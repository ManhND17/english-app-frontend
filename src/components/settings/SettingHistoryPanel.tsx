import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Layers, RefreshCw, RotateCcw, SlidersHorizontal } from 'lucide-react'
import Button from '../common/Button'
import EmptyIllustration from '../common/EmptyIllustration'
import Pagination from '../common/Pagination'
import ScrollArea from '../common/ScrollArea'
import SelectMenu, { type SelectMenuOption } from '../common/SelectMenu'
import { toast } from '../../lib/toast'
import { systemSettingService } from '../../services/systemSettingService'
import type { PageResponse, SettingAudit, SettingAuditAction, SettingGroup } from '../../types'
import { describeChange, GROUP_META, GROUP_ORDER } from './settingsMeta'
import { usePagination } from '../../hooks/usePagination'

const ACTION_LABELS: Record<SettingAuditAction, string> = {
  UPDATE: 'Cập nhật',
  RESET: 'Khôi phục mặc định',
}

const SKELETON_ROWS = Array.from({ length: 5 }, (_, index) => index)

function splitTimestamp(iso: string): { time: string; date: string } {
  const parsed = new Date(iso)
  const time = new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit' }).format(parsed)
  const date = new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(parsed)
  return { time, date }
}

function initials(name?: string | null): string {
  if (!name) return 'AD'
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'AD'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export default function SettingHistoryPanel() {
  const [group, setGroup] = useState<SettingGroup | ''>('')
  const { page, size, setPage, setSize } = usePagination({ defaultSize: 20 })
  const [data, setData] = useState<PageResponse<SettingAudit> | null>(null)
  const [loading, setLoading] = useState(true)
  const latestRequest = useRef(0)

  const load = useCallback(async () => {
    const requestId = ++latestRequest.current
    setLoading(true)
    try {
      const result = await systemSettingService.history({ group, page, size })
      if (requestId === latestRequest.current) setData(result)
    } catch (err) {
      if (requestId === latestRequest.current) {
        toast.error(err instanceof Error ? err.message : 'Không tải được lịch sử thay đổi.')
      }
    } finally {
      if (requestId === latestRequest.current) setLoading(false)
    }
  }, [group, page, size])

  useEffect(() => {
    void load()
    return () => { latestRequest.current += 1 }
  }, [load])

  const groupOptions = useMemo<SelectMenuOption<SettingGroup>[]>(
    () => GROUP_ORDER.map(value => ({ value, label: GROUP_META[value].title })),
    [],
  )

  const items = data?.content ?? []

  return (
    <div className="ss-history">
      <div className="sm-list-toolbar ss-history-toolbar">
        <div className="ss-history-filters">
          <div className="ss-history-select">
            <SelectMenu<SettingGroup>
              options={groupOptions}
              value={group}
              onChange={next => { setGroup(next); setPage(0) }}
              label="Lọc theo nhóm cấu hình"
              emptyOption="Mọi nhóm cấu hình"
              icon={<Layers size={15} />}
            />
          </div>
          {group && (
            <Button variant="ghost" size="sm" icon={<RotateCcw size={14} />} onClick={() => { setGroup(''); setPage(0) }}>
              Xóa lọc
            </Button>
          )}
        </div>

        <div className="sm-list-actions">
          <Button
            variant="outline"
            size="icon"
            title="Làm mới"
            aria-label="Làm mới lịch sử thay đổi"
            disabled={loading}
            onClick={() => void load()}
          >
            <RefreshCw size={15} className={loading ? 'cm-spin' : ''} />
          </Button>
        </div>
      </div>

      <ScrollArea direction="horizontal" className="sm-table-wrap">
        <table className={`sm-table sm-student-table ss-history-table${loading && items.length > 0 ? ' ss-table--loading' : ''}`}>
          <thead>
            <tr>
              <th scope="col" className="ss-col-time">Thời gian</th>
              <th scope="col" className="ss-col-group">Nhóm cấu hình</th>
              <th scope="col" className="ss-col-action">Hành động</th>
              <th scope="col" className="ss-col-actor">Người thực hiện</th>
              <th scope="col">Thay đổi</th>
            </tr>
          </thead>
          <tbody>
            {loading && items.length === 0 ? (
              SKELETON_ROWS.map(row => (
                <tr key={row} className="ss-skeleton-row" aria-hidden="true">
                  <td><span className="ss-skeleton ss-skeleton--sm" /></td>
                  <td><span className="ss-skeleton ss-skeleton--md" /></td>
                  <td><span className="ss-skeleton ss-skeleton--pill" /></td>
                  <td><span className="ss-skeleton ss-skeleton--md" /></td>
                  <td><span className="ss-skeleton ss-skeleton--lg" /></td>
                </tr>
              ))
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={5}>
                  <div className="sm-empty">
                    <EmptyIllustration />
                    <strong>{group ? 'Chưa có thay đổi cho nhóm này' : 'Chưa có thay đổi nào'}</strong>
                    <span>Mọi lần lưu hoặc khôi phục mặc định cấu hình sẽ được ghi lại tại đây.</span>
                  </div>
                </td>
              </tr>
            ) : items.map(item => {
              const { time, date } = splitTimestamp(item.changedAt)
              const isReset = item.action === 'RESET'
              const actorName = item.changedByName ?? 'Quản trị viên'
              return (
                <tr key={item.id} className="sm-row">
                  <td className="ss-time-cell">
                    <strong className="ss-time-clock">{time}</strong>
                    <span className="ss-time-date">{date}</span>
                  </td>
                  <td>
                    <span className="ss-group-pill">
                      <SlidersHorizontal size={12} aria-hidden="true" />
                      <span>{GROUP_META[item.group]?.title ?? item.group}</span>
                    </span>
                  </td>
                  <td>
                    <span className={`ss-action-pill${isReset ? ' ss-action-pill--reset' : ' ss-action-pill--update'}`}>
                      {ACTION_LABELS[item.action]}
                    </span>
                  </td>
                  <td>
                    <div className="ss-actor">
                      <span className="ss-avatar" aria-hidden="true">{initials(item.changedByName)}</span>
                      <span className="ss-actor-name">{item.changedByName ? actorName : '—'}</span>
                    </div>
                  </td>
                  <td>
                    <ul className="ss-changes">
                      {describeChange(item.group, item.oldValue, item.newValue).map(line => <li key={line}>{line}</li>)}
                    </ul>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </ScrollArea>

      {data && data.totalElements > 0 && (
        <Pagination
          page={page}
          totalPages={data.totalPages}
          totalElements={data.totalElements}
          itemName="thay đổi"
          loading={loading}
          size={size}
          onPageChange={setPage}
          onSizeChange={setSize}
        />
      )}
    </div>
  )
}
