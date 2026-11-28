import { useCallback, useEffect, useRef, useState } from 'react'
import { Download, RefreshCw, Search, UserX } from 'lucide-react'
import Button from '../common/Button'
import EmptyIllustration from '../common/EmptyIllustration'
import Pagination from '../common/Pagination'
import ScrollArea from '../common/ScrollArea'
import MessageComponent from '../MessageComponent'
import { toast } from '../../lib/toast'
import { leaderboardService } from '../../services/leaderboardService'
import type { AdminLeaderboardEntry, AdminLeaderboardPage, LeaderboardMetric, LeaderboardPeriod } from '../../types'
import { saveBlob } from '../../utils/csv'
import type { DateRange } from '../../utils/dateRange'
import ExcludeStudentModal from './ExcludeStudentModal'
import LeaderboardFilters from './LeaderboardFilters'
import RankBadge from './RankBadge'
import StudentAvatar from './StudentAvatar'
import { formatScore, METRIC_LABELS } from './leaderboardLabels'
import { usePagination } from '../../hooks/usePagination'

const SEARCH_DEBOUNCE_MS = 350

/**
 * System-wide ranking: every student, searchable and exportable. Teachers see the same table (their own students
 * marked); only admins can exclude a student.
 */
export default function AdminRankingPanel({ canExclude = true }: Readonly<{ canExclude?: boolean }>) {
  const [metric, setMetric] = useState<LeaderboardMetric>('XP')
  const [period, setPeriod] = useState<LeaderboardPeriod>('WEEKLY')
  const [customRange, setCustomRange] = useState<DateRange | null>(null)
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
  }, [searchInput, setPage])

  const load = useCallback(async () => {
    const requestId = ++latestRequest.current
    setLoading(true)
    setError('')
    try {
      const result = await leaderboardService.adminPage(metric, period, search, page, size, customRange)
      if (requestId === latestRequest.current) setData(result)
    } catch (err) {
      if (requestId === latestRequest.current) setError(err instanceof Error ? err.message : 'Không thể tải bảng xếp hạng.')
    } finally {
      if (requestId === latestRequest.current) setLoading(false)
    }
  }, [metric, period, customRange, search, page, size])

  useEffect(() => { void load() }, [load])

  const exportCsv = async () => {
    setExporting(true)
    try {
      const suffix = customRange ? `${customRange.from}-${customRange.to}` : period.toLowerCase()
      saveBlob(`bang-xep-hang-${metric.toLowerCase()}-${suffix}.csv`, await leaderboardService.exportCsv(metric, period, customRange))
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
      <MessageComponent type="error" message={error} onClose={() => setError('')} />

      <section className="sm-card sm-list-card">
        <div className="sm-list-toolbar">
          <div className="lb-toolbar-left">
            <label className="cm-search-wrap">
              <Search size={15} aria-hidden="true" />
              <input
                type="search"
                aria-label="Tìm học viên theo tên hoặc email"
                placeholder="Tìm theo tên hoặc email…"
                value={searchInput}
                onChange={event => setSearchInput(event.target.value)}
              />
            </label>
            <LeaderboardFilters
              metric={metric}
              period={period}
              customRange={customRange}
              onMetricChange={value => { setMetric(value); setPage(0) }}
              onPeriodChange={value => { setPeriod(value); setPage(0) }}
              onCustomRangeChange={range => { setCustomRange(range); setPage(0) }}
            />
          </div>

          <div className="sm-list-actions">
            <Button variant="outline" size="sm" icon={<Download size={14} />} loading={exporting} onClick={() => void exportCsv()}>
              Xuất CSV
            </Button>
            <Button
              variant="outline"
              size="icon"
              title="Làm mới"
              aria-label="Làm mới bảng xếp hạng"
              disabled={loading}
              onClick={() => void load()}
            >
              <RefreshCw size={15} className={loading ? 'cm-spin' : ''} />
            </Button>
          </div>
        </div>

        <ScrollArea className="sm-table-wrap">
          <table className="sm-table sm-student-table">
            <caption className="lb-sr-only">Bảng xếp hạng toàn hệ thống</caption>
            <thead>
              <tr>
                <th scope="col" className="lb-col-rank">Hạng</th>
                <th scope="col">Học viên</th>
                <th scope="col" className="lb-th-score">{METRIC_LABELS[metric]}</th>
                {canExclude && <th scope="col" className="lb-actions">Thao tác</th>}
              </tr>
            </thead>
            <tbody>
              {loading && entries.length === 0 ? (
                <tr>
                  <td colSpan={canExclude ? 4 : 3}>
                    <div className="sm-empty">
                      <span>Đang tải bảng xếp hạng…</span>
                    </div>
                  </td>
                </tr>
              ) : entries.length === 0 ? (
                <tr>
                  <td colSpan={canExclude ? 4 : 3}>
                    <div className="sm-empty">
                      <EmptyIllustration />
                      <strong>{search ? 'Không tìm thấy học viên phù hợp' : 'Chưa có dữ liệu xếp hạng'}</strong>
                      <span>
                        {search
                          ? 'Thử từ khóa khác. Học viên không có điểm trong kỳ này sẽ không xuất hiện.'
                          : 'Bảng xếp hạng cập nhật khi học viên học bài và nhận XP.'}
                      </span>
                    </div>
                  </td>
                </tr>
              ) : (
                entries.map(entry => (
                  <tr key={entry.userId} className={`sm-row${entry.myStudent ? ' lb-row--mine' : ''}`}>
                    <td><RankBadge rank={entry.rank} /></td>
                    <td>
                      <div className="lb-student-cell">
                        <StudentAvatar name={entry.fullName} src={entry.avatarUrl} />
                        <span className="sm-student-meta">
                          <span className="lb-student-name-row">
                            <strong>{entry.fullName}</strong>
                            {entry.myStudent && <span className="lb-pill">Học viên của tôi</span>}
                          </span>
                          <span>{entry.email}</span>
                        </span>
                      </div>
                    </td>
                    <td className={`lb-score${entry.rank <= 3 ? ' lb-score--top' : ''}`}>
                      {formatScore(metric, entry.score)}
                    </td>
                    {canExclude && (
                    <td className="lb-actions">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="cc-danger-button"
                        icon={<UserX size={14} />}
                        onClick={() => setExcludeTarget(entry)}
                        aria-label={`Loại ${entry.fullName} khỏi bảng xếp hạng`}
                      >
                        Loại
                      </Button>
                    </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </ScrollArea>

        {matched > 0 && (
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
        )}
      </section>

      <ExcludeStudentModal
        student={excludeTarget}
        busy={excluding}
        onConfirm={reason => void confirmExclude(reason)}
        onCancel={() => setExcludeTarget(null)}
      />
    </div>
  )
}
