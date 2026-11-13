import { useCallback, useEffect, useRef, useState } from 'react'
import { Download, RefreshCw, Search, UserX } from 'lucide-react'
import Button from '../common/Button'
import EmptyIllustration from '../common/EmptyIllustration'
import Pagination from '../common/Pagination'
import MessageComponent from '../MessageComponent'
import { toast } from '../../lib/toast'
import { leaderboardService } from '../../services/leaderboardService'
import type { AdminLeaderboardEntry, AdminLeaderboardPage, LeaderboardMetric, LeaderboardPeriod } from '../../types'
import { saveBlob } from '../../utils/csv'
import { formatDate, formatDateTime, formatNumber } from '../../utils/format'
import ExcludeStudentModal from './ExcludeStudentModal'
import LeaderboardFilters from './LeaderboardFilters'
import RankBadge from './RankBadge'
import { formatScore } from './leaderboardLabels'
import { usePagination } from '../../hooks/usePagination'

const SEARCH_DEBOUNCE_MS = 350

/** Admin view of the system-wide ranking: every student, searchable, exportable, with the power to exclude. */
export default function AdminRankingPanel() {
  const [metric, setMetric] = useState<LeaderboardMetric>('XP')
  const [period, setPeriod] = useState<LeaderboardPeriod>('WEEKLY')
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const { page, size, setPage, setSize } = usePagination({ defaultSize: 20 })
  const [data, setData] = useState<AdminLeaderboardPage | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [exporting, setExporting] = useState(false)
  const [excludeTarget, setExcludeTarget] = useState<AdminLeaderboardEntry | null>(null)
  const [excluding, setExcluding] = useState(false)
  /** Only the newest request may update the screen, so a slow older answer never overwrites a newer one. */
  const latestRequest = useRef(0)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim())
      setPage(0)
    }, SEARCH_DEBOUNCE_MS)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  const load = useCallback(async () => {
    const requestId = ++latestRequest.current
    setLoading(true)
    setError('')
    try {
      const result = await leaderboardService.adminPage(metric, period, search, page, size)
      if (requestId === latestRequest.current) setData(result)
    } catch (err) {
      if (requestId === latestRequest.current) setError(err instanceof Error ? err.message : 'Không thể tải bảng xếp hạng.')
    } finally {
      if (requestId === latestRequest.current) setLoading(false)
    }
  }, [metric, period, search, page, size])

  useEffect(() => { void load() }, [load])

  const exportCsv = async () => {
    setExporting(true)
    try {
      saveBlob(`bang-xep-hang-${metric.toLowerCase()}-${period.toLowerCase()}.csv`, await leaderboardService.exportCsv(metric, period))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể xuất tệp CSV.')
    } finally {
      setExporting(false)
    }
  }

  const confirmExclude = async (reason: string) => {
    if (!excludeTarget) return
    setExcluding(true)
    try {
      await leaderboardService.exclude(excludeTarget.userId, reason)
      toast.success(`Đã loại ${excludeTarget.fullName} khỏi bảng xếp hạng.`)
      setExcludeTarget(null)
      await load()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể loại học viên khỏi bảng xếp hạng.')
    } finally {
      setExcluding(false)
    }
  }

  const entries = data?.entries ?? []
  const matched = data?.matched ?? 0

  return (
    <div className="lb-panel">
      <div className="tm-toolbar">
        <div className="tm-search-wrap">
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            aria-label="Tìm học viên theo tên hoặc email"
            placeholder="Tìm theo tên hoặc email…"
            value={searchInput}
            onChange={event => setSearchInput(event.target.value)}
          />
        </div>
        <LeaderboardFilters
          metric={metric}
          period={period}
          onMetricChange={value => { setMetric(value); setPage(0) }}
          onPeriodChange={value => { setPeriod(value); setPage(0) }}
        />
        <Button variant="secondary" size="sm" icon={<Download size={14} />} loading={exporting} onClick={exportCsv}>
          Xuất CSV
        </Button>
        <Button variant="secondary" size="sm" icon={<RefreshCw size={14} />} loading={loading} onClick={() => void load()}>
          Làm mới
        </Button>
      </div>

      {error && <MessageComponent type="error" message={error} onClose={() => setError('')} />}

      {data && (
        <p className="lb-summary">
          {formatNumber(data.totalParticipants)} học viên có điểm · {formatDate(data.periodStart)} – {formatDate(data.periodEnd)}
          {data.resetsAt ? ` · đặt lại lúc ${formatDateTime(data.resetsAt)}` : ''}
          {search ? ` · ${formatNumber(matched)} kết quả khớp` : ''}
        </p>
      )}

      {!loading && entries.length === 0 ? (
        <div className="lb-empty">
          <EmptyIllustration />
          <h3>{search ? 'Không tìm thấy học viên phù hợp' : 'Chưa có dữ liệu xếp hạng'}</h3>
          <p>{search ? 'Thử từ khóa khác. Học viên không có điểm trong kỳ này sẽ không xuất hiện.' : 'Bảng xếp hạng cập nhật khi học viên học bài và nhận XP.'}</p>
        </div>
      ) : (
        <div className="tm-card">
          <div className="tm-table-wrap">
            <table className="tm-table">
              <caption className="lb-sr-only">Bảng xếp hạng toàn hệ thống</caption>
              <thead>
                <tr>
                  <th scope="col">Hạng</th>
                  <th scope="col">Học viên</th>
                  <th scope="col" className="lb-th-score">{metric === 'XP' ? 'XP' : 'Thời gian học'}</th>
                  <th scope="col" className="tm-th-action"><span className="lb-sr-only">Thao tác</span></th>
                </tr>
              </thead>
              <tbody>
                {entries.map(entry => (
                  <tr key={entry.userId}>
                    <td><RankBadge rank={entry.rank} /></td>
                    <td>
                      <div className="lb-student">
                        <strong>{entry.fullName}</strong>
                        <span>{entry.email}</span>
                      </div>
                    </td>
                    <td className="lb-score">{formatScore(metric, entry.score)}</td>
                    <td className="lb-actions">
                      <Button variant="ghost" size="sm" icon={<UserX size={14} />} onClick={() => setExcludeTarget(entry)} aria-label={`Loại ${entry.fullName} khỏi bảng xếp hạng`}>
                        Loại
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            page={page}
            size={size}
            totalElements={matched}
            totalPages={Math.ceil(matched / size)}
            itemName="học viên"
            loading={loading}
            onPageChange={setPage}
            onSizeChange={setSize}
          />
        </div>
      )}

      <ExcludeStudentModal student={excludeTarget} busy={excluding} onConfirm={reason => void confirmExclude(reason)} onCancel={() => setExcludeTarget(null)} />
    </div>
  )
}
