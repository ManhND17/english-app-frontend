import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowUpRight,
  Bot,
  CheckCircle2,
  Eye,
  Filter,
  Info,
  Layers,
  RefreshCw,
  RotateCcw,
  XCircle,
} from 'lucide-react'
import AuditLogDetailModal from '../components/audit/AuditLogDetailModal'
import {
  ACTION_LABEL,
  ACTION_TONE,
  ACTIONS_BY_TARGET,
  DATE_PRESET_OPTIONS,
  TARGET_COLOR,
  TARGET_LABEL,
  TARGET_ORDER,
  TARGET_SHORT_LABEL,
  type AuditActionTone,
  type AuditDatePreset,
  actorDisplayName,
  actorInitials,
  dateRangeForPreset,
  detectDatePreset,
  formatTargetDisplay,
  getTargetRoute,
  splitTimestamp,
  toLocalDateIso,
} from '../components/audit/auditLabels'
import Button from '../components/common/Button'
import DateRangePresetControl, { type DateRangePresetOption } from '../components/common/DateRangePresetControl'
import EmptyIllustration from '../components/common/EmptyIllustration'
import Pagination from '../components/common/Pagination'
import ScrollArea from '../components/common/ScrollArea'
import SelectMenu, { type SelectMenuOption } from '../components/common/SelectMenu'
import MessageComponent from '../components/MessageComponent'
import { usePagination } from '../hooks/usePagination'
import { adminAuditService } from '../services/adminAuditService'
import type { AdminAuditAction, AdminAuditLog, AdminAuditTarget } from '../types'

const SKELETON_ROWS = Array.from({ length: 6 }, (_, index) => index)

const TONE_ICONS: Record<AuditActionTone, ReactNode> = {
  positive: <CheckCircle2 size={13} aria-hidden="true" />,
  negative: <XCircle size={13} aria-hidden="true" />,
  warning: <AlertTriangle size={13} aria-hidden="true" />,
  info: <Info size={13} aria-hidden="true" />,
}

const AUDIT_DATE_OPTIONS: DateRangePresetOption<Exclude<AuditDatePreset, 'custom'>>[] = DATE_PRESET_OPTIONS.map(option => ({
  value: option.key,
  label: option.key === 'all' ? 'Toàn thời gian' : option.label,
}))

export default function AuditLogPage() {
  const navigate = useNavigate()
  const { page, size, setPage, setSize } = usePagination({ defaultSize: 20 })
  const [items, setItems] = useState<AdminAuditLog[]>([])
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState(0)
  const [targetType, setTargetType] = useState<AdminAuditTarget | ''>('')
  const [action, setAction] = useState<AdminAuditAction | ''>('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedLog, setSelectedLog] = useState<AdminAuditLog | null>(null)
  const latestLoad = useRef(0)

  const todayIso = useMemo(() => toLocalDateIso(new Date()), [])

  const load = useCallback(async () => {
    const loadId = ++latestLoad.current
    setLoading(true)
    setError('')
    try {
      const result = await adminAuditService.list({
        page,
        size,
        targetType: targetType || undefined,
        action: action || undefined,
        from: from || undefined,
        to: to || undefined,
      })
      if (loadId !== latestLoad.current) return
      setItems(result.content)
      setTotalPages(result.totalPages)
      setTotalElements(result.totalElements)
    } catch (err) {
      if (loadId === latestLoad.current) {
        setError(err instanceof Error ? err.message : 'Không tải được nhật ký quản trị.')
      }
    } finally {
      if (loadId === latestLoad.current) setLoading(false)
    }
  }, [page, size, targetType, action, from, to])

  useEffect(() => {
    void load()
    return () => { latestLoad.current += 1 }
  }, [load])

  const activePreset = useMemo(() => detectDatePreset(from, to), [from, to])
  const hasFilters = Boolean(targetType || action || from || to)

  const targetOptions = useMemo<SelectMenuOption<AdminAuditTarget>[]>(() => (
    TARGET_ORDER.map(target => ({
      value: target,
      label: TARGET_LABEL[target],
      badge: `${ACTIONS_BY_TARGET[target].length}`,
    }))
  ), [])

  const actionOptions = useMemo<SelectMenuOption<AdminAuditAction>[]>(() => {
    const list = targetType ? ACTIONS_BY_TARGET[targetType] : (Object.keys(ACTION_LABEL) as AdminAuditAction[])
    return list.map(code => ({
      value: code,
      label: ACTION_LABEL[code],
    }))
  }, [targetType])

  const changeTarget = (next: AdminAuditTarget | '') => {
    setTargetType(next)
    setAction('')
    setPage(0)
  }

  const applyPreset = (preset: Exclude<AuditDatePreset, 'custom'>) => {
    const range = dateRangeForPreset(preset)
    setFrom(range.from)
    setTo(range.to)
    setPage(0)
  }

  const resetFilters = () => {
    setTargetType('')
    setAction('')
    setFrom('')
    setTo('')
    setPage(0)
  }

  return (
    <div className="sm-page al-page">
      <section className="sm-card sm-list-card">
        <div className="sm-list-toolbar al-toolbar">
          <div className="al-toolbar-left">
            <div className="al-filter-select">
              <SelectMenu<AdminAuditTarget>
                options={targetOptions}
                value={targetType}
                onChange={changeTarget}
                label="Lọc theo đối tượng"
                emptyOption="Mọi đối tượng"
                icon={<Layers size={15} />}
              />
            </div>

            <div className="al-filter-select">
              <SelectMenu<AdminAuditAction>
                options={actionOptions}
                value={action}
                onChange={next => { setAction(next); setPage(0) }}
                label="Lọc theo thao tác"
                emptyOption="Mọi thao tác"
                icon={<Filter size={15} />}
              />
            </div>

            <DateRangePresetControl<Exclude<AuditDatePreset, 'custom'>>
              presets={AUDIT_DATE_OPTIONS}
              preset={activePreset === 'custom' ? 'CUSTOM' : activePreset}
              range={from || to ? { from, to } : null}
              customSeedRange={dateRangeForPreset('7d')}
              max={todayIso}
              clearable
              placeholder="Toàn thời gian"
              selectAriaLabel="Chọn khoảng thời gian"
              pickerAriaLabel="Chọn ngày bắt đầu và ngày kết thúc"
              onPresetChange={applyPreset}
              onCustomRangeChange={range => {
                setFrom(range.from)
                setTo(range.to)
                setPage(0)
              }}
              onClear={() => applyPreset('all')}
            />
          </div>

          <div className="sm-list-actions">
            {hasFilters && (
              <Button variant="ghost" size="sm" icon={<RotateCcw size={14} />} onClick={resetFilters}>
                Xóa lọc
              </Button>
            )}
            <Button
              variant="outline"
              size="icon"
              title="Làm mới"
              aria-label="Làm mới nhật ký"
              disabled={loading}
              onClick={() => void load()}
            >
              <RefreshCw size={15} className={loading ? 'cm-spin' : ''} />
            </Button>
          </div>
        </div>

        {error && (
          <div className="al-error-wrap">
            <MessageComponent inline type="error" message={error} />
            <Button variant="outline" size="sm" icon={<RefreshCw size={14} />} onClick={() => void load()}>
              Thử lại
            </Button>
          </div>
        )}

        <ScrollArea direction="horizontal" className="sm-table-wrap">
          <table className={`sm-table sm-student-table al-table${loading && items.length > 0 ? ' al-table--loading' : ''}`}>
            <caption className="al-sr-only">Nhật ký thao tác quản trị</caption>
            <thead>
              <tr>
                <th scope="col" className="al-col-time">Thời gian</th>
                <th scope="col" className="al-col-actor">Người thực hiện</th>
                <th scope="col" className="al-col-action">Thao tác</th>
                <th scope="col" className="al-col-target">Đối tượng</th>
                <th scope="col">Chi tiết</th>
                <th scope="col" className="al-col-view"><span className="al-sr-only">Xem chi tiết</span></th>
              </tr>
            </thead>
            <tbody>
              {loading && items.length === 0 ? (
                SKELETON_ROWS.map(row => (
                  <tr key={row} className="al-skeleton-row" aria-hidden="true">
                    <td><span className="al-skeleton al-skeleton--time" /></td>
                    <td><span className="al-skeleton al-skeleton--actor" /></td>
                    <td><span className="al-skeleton al-skeleton--badge" /></td>
                    <td><span className="al-skeleton al-skeleton--target" /></td>
                    <td><span className="al-skeleton al-skeleton--detail" /></td>
                    <td><span className="al-skeleton al-skeleton--icon" /></td>
                  </tr>
                ))
              ) : !error && items.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <div className="sm-empty al-empty">
                      <EmptyIllustration />
                      <strong>{hasFilters ? 'Không có thao tác khớp bộ lọc' : 'Chưa có nhật ký quản trị nào'}</strong>
                      <span>
                        {hasFilters
                          ? 'Thử mở rộng khoảng thời gian hoặc đặt lại bộ lọc để xem thêm thao tác.'
                          : 'Nhật ký sẽ tự động ghi lại các thao tác quản trị tài khoản, học liệu, gói cước và khóa học.'}
                      </span>
                      {hasFilters && (
                        <Button variant="outline" size="sm" icon={<RotateCcw size={14} />} onClick={resetFilters}>
                          Đặt lại bộ lọc
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                items.map(log => {
                  const tone = ACTION_TONE[log.action]
                  const targetColor = TARGET_COLOR[log.targetType]
                  const { time, date } = splitTimestamp(log.createdAt)
                  const actorName = actorDisplayName(log)
                  const isSystemActor = log.actorId === null && !log.actorName
                  const target = formatTargetDisplay(log)
                  const targetRoute = getTargetRoute(log)

                  return (
                    <tr key={log.id} className="sm-row al-row">
                      <td className="al-time-cell">
                        <strong className="al-time-clock">{time}</strong>
                        <span className="al-time-date">{date}</span>
                      </td>
                      <td>
                        <div className="al-actor">
                          <span className={`al-avatar${isSystemActor ? ' al-avatar--system' : ''}`} aria-hidden="true">
                            {isSystemActor ? <Bot size={14} /> : actorInitials(actorName)}
                          </span>
                          <div className="al-actor-text">
                            <strong>{actorName}</strong>
                            {log.actorId !== null && <small>ID #{log.actorId}</small>}
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className={`al-action-badge al-action-badge--${tone}`}>
                          {TONE_ICONS[tone]}
                          <span>{ACTION_LABEL[log.action]}</span>
                        </span>
                      </td>
                      <td>
                        <div className="al-target-cell">
                          <span className={`al-target-pill al-target-pill--${targetColor}`}>
                            {TARGET_SHORT_LABEL[log.targetType]}
                          </span>
                          <div className="al-target-name">
                            {targetRoute ? (
                              <button
                                type="button"
                                className="al-target-link"
                                onClick={() => navigate(targetRoute)}
                              >
                                <span className="al-target-link-text">{target.label}</span>
                                {target.idText && <span className="al-target-id">{target.idText}</span>}
                                <ArrowUpRight size={13} className="al-target-link-icon" aria-hidden="true" />
                              </button>
                            ) : (
                              <span className="al-target-static">
                                <span>{target.label}</span>
                                {target.idText && <span className="al-target-id">{target.idText}</span>}
                                {target.deleted && <span className="al-deleted-chip">Đã xóa</span>}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="al-detail-cell">
                        {log.detail ? (
                          <button
                            type="button"
                            className="al-detail-trigger"
                            title="Nhấn để xem đầy đủ chi tiết"
                            onClick={() => setSelectedLog(log)}
                          >
                            <span className="al-detail-preview">{log.detail}</span>
                          </button>
                        ) : (
                          <span className="al-empty-dash">—</span>
                        )}
                      </td>
                      <td className="al-view-cell">
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Xem chi tiết"
                          aria-label={`Xem chi tiết nhật ký #${log.id}`}
                          onClick={() => setSelectedLog(log)}
                        >
                          <Eye size={15} />
                        </Button>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </ScrollArea>

        {totalElements > 0 && (
          <Pagination
            page={page}
            size={size}
            totalPages={totalPages}
            totalElements={totalElements}
            itemName="thao tác"
            loading={loading}
            onPageChange={setPage}
            onSizeChange={setSize}
          />
        )}
      </section>

      <AuditLogDetailModal
        log={selectedLog}
        onClose={() => setSelectedLog(null)}
        onOpenTarget={route => navigate(route)}
      />
    </div>
  )
}
