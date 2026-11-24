import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Calendar, RefreshCw, Trophy, Users } from 'lucide-react'
import Button from '../common/Button'
import EmptyIllustration from '../common/EmptyIllustration'
import KpiCard from '../common/KpiCard'
import ScrollArea from '../common/ScrollArea'
import MessageComponent from '../MessageComponent'
import { leaderboardService } from '../../services/leaderboardService'
import type { GlobalLeaderboardResponse, LeaderboardMetric, LeaderboardPeriod } from '../../types'
import type { DateRange } from '../../utils/dateRange'
import { formatDate, formatDateTime, formatNumber } from '../../utils/format'
import LeaderboardFilters from './LeaderboardFilters'
import RankBadge from './RankBadge'
import { formatLeaderboardPeriodRange, formatScore, METRIC_LABELS, PERIOD_LABELS, studentInitials } from './leaderboardLabels'

/** Read-only system-wide top 100 for teachers; their own students are named in full and can be filtered. */
export default function TeacherRankingPanel() {
  const [metric, setMetric] = useState<LeaderboardMetric>('XP')
  const [period, setPeriod] = useState<LeaderboardPeriod>('WEEKLY')
  const [customRange, setCustomRange] = useState<DateRange | null>(null)
  const [onlyMine, setOnlyMine] = useState(false)
  const [data, setData] = useState<GlobalLeaderboardResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const latestRequest = useRef(0)

  const load = useCallback(async () => {
    const requestId = ++latestRequest.current
    setLoading(true)
    setError('')
    try {
      const result = await leaderboardService.getGlobal(metric, period, 100, customRange)
      if (requestId === latestRequest.current) setData(result)
    } catch (err) {
      if (requestId === latestRequest.current) setError(err instanceof Error ? err.message : 'Không thể tải bảng xếp hạng.')
    } finally {
      if (requestId === latestRequest.current) setLoading(false)
    }
  }, [metric, period, customRange])

  useEffect(() => { void load() }, [load])

  const entries = useMemo(
    () => (data?.top ?? []).filter(entry => !onlyMine || entry.myStudent),
    [data, onlyMine],
  )

  const myStudentCount = useMemo(
    () => (data?.top ?? []).filter(entry => entry.myStudent).length,
    [data],
  )

  return (
    <div className="lb-panel">
      <MessageComponent type="error" message={error} onClose={() => setError('')} />

      <div className="sm-kpi-grid">
        <KpiCard
          icon={<Trophy size={18} />}
          label="Hiển thị"
          value={data ? `Top ${formatNumber(data.top.length)}` : '—'}
          sub={data ? `Trong ${formatNumber(data.totalParticipants)} học viên có điểm` : 'Toàn hệ thống'}
        />
        <KpiCard
          icon={<Calendar size={18} />}
          label="Kỳ xếp hạng"
          value={customRange ? 'Tùy chọn' : PERIOD_LABELS[period]}
          sub={
            !data
              ? 'Đang tải…'
              : customRange
                ? data.periodStart === data.periodEnd
                  ? formatDate(data.periodStart)
                  : `${formatDate(data.periodStart)} – ${formatDate(data.periodEnd)}`
                : period === 'ALL_TIME'
                  ? 'Toàn thời gian'
                  : `${formatLeaderboardPeriodRange(period, data.periodStart, data.periodEnd)}${data.resetsAt ? ` · Đặt lại ${formatDateTime(data.resetsAt)}` : ''}`
          }
        />
        <KpiCard
          icon={<Users size={18} />}
          label="Học viên của bạn"
          value={data ? formatNumber(myStudentCount) : '—'}
          sub="Trong top 100 hiện tại"
        />
      </div>

      <section className="sm-card sm-list-card">
        <div className="sm-list-toolbar">
          <div className="lb-toolbar-left">
            <LeaderboardFilters
              metric={metric}
              period={period}
              customRange={customRange}
              onMetricChange={setMetric}
              onPeriodChange={setPeriod}
              onCustomRangeChange={setCustomRange}
            />
            <label className="lb-check">
              <input type="checkbox" checked={onlyMine} onChange={event => setOnlyMine(event.target.checked)} />
              Chỉ học viên của tôi
            </label>
          </div>
          <div className="sm-list-actions">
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
              </tr>
            </thead>
            <tbody>
              {loading && entries.length === 0 ? (
                <tr>
                  <td colSpan={3}>
                    <div className="sm-empty">
                      <span>Đang tải bảng xếp hạng…</span>
                    </div>
                  </td>
                </tr>
              ) : entries.length === 0 ? (
                <tr>
                  <td colSpan={3}>
                    <div className="sm-empty">
                      <EmptyIllustration />
                      <strong>{onlyMine ? 'Chưa có học viên của bạn trong top 100' : 'Chưa có dữ liệu xếp hạng'}</strong>
                      <span>
                        {onlyMine
                          ? 'Chỉ 100 người đứng đầu được hiển thị cho giáo viên.'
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
                        <span className="sm-avatar" aria-hidden="true">{studentInitials(entry.displayName)}</span>
                        <span className="sm-student-meta">
                          <span className="lb-student-name-row">
                            <strong>{entry.displayName}</strong>
                            {entry.myStudent && <span className="lb-pill">Học viên của tôi</span>}
                          </span>
                        </span>
                      </div>
                    </td>
                    <td className={`lb-score${entry.rank <= 3 ? ' lb-score--top' : ''}`}>
                      {formatScore(metric, entry.score)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </ScrollArea>
      </section>
    </div>
  )
}
