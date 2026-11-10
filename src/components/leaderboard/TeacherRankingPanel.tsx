import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import Button from '../common/Button'
import EmptyIllustration from '../common/EmptyIllustration'
import MessageComponent from '../MessageComponent'
import { leaderboardService } from '../../services/leaderboardService'
import type { GlobalLeaderboardResponse, LeaderboardMetric, LeaderboardPeriod } from '../../types'
import { formatDate, formatDateTime, formatNumber } from '../../utils/format'
import LeaderboardFilters from './LeaderboardFilters'
import RankBadge from './RankBadge'
import { formatScore } from './leaderboardLabels'

/** Read-only system-wide top 100 for teachers; their own students are named in full and can be filtered. */
export default function TeacherRankingPanel() {
  const [metric, setMetric] = useState<LeaderboardMetric>('XP')
  const [period, setPeriod] = useState<LeaderboardPeriod>('WEEKLY')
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
      const result = await leaderboardService.getGlobal(metric, period)
      if (requestId === latestRequest.current) setData(result)
    } catch (err) {
      if (requestId === latestRequest.current) setError(err instanceof Error ? err.message : 'Không thể tải bảng xếp hạng.')
    } finally {
      if (requestId === latestRequest.current) setLoading(false)
    }
  }, [metric, period])

  useEffect(() => { void load() }, [load])

  const entries = useMemo(
    () => (data?.top ?? []).filter(entry => !onlyMine || entry.myStudent),
    [data, onlyMine],
  )

  return (
    <div className="lb-panel">
      <div className="tm-toolbar">
        <LeaderboardFilters metric={metric} period={period} onMetricChange={setMetric} onPeriodChange={setPeriod} />
        <label className="lb-check">
          <input type="checkbox" checked={onlyMine} onChange={event => setOnlyMine(event.target.checked)} />
          Chỉ học viên của tôi
        </label>
        <Button variant="secondary" size="sm" icon={<RefreshCw size={14} />} loading={loading} onClick={() => void load()}>
          Làm mới
        </Button>
      </div>

      {error && <MessageComponent type="error" message={error} onClose={() => setError('')} />}

      {data && (
        <p className="lb-summary">
          Top {formatNumber(data.top.length)} trong {formatNumber(data.totalParticipants)} học viên có điểm · {formatDate(data.periodStart)} – {formatDate(data.periodEnd)}
          {data.resetsAt ? ` · đặt lại lúc ${formatDateTime(data.resetsAt)}` : ''}
        </p>
      )}

      {!loading && entries.length === 0 ? (
        <div className="lb-empty">
          <EmptyIllustration />
          <h3>{onlyMine ? 'Chưa có học viên của bạn trong top 100' : 'Chưa có dữ liệu xếp hạng'}</h3>
          <p>{onlyMine ? 'Chỉ 100 người đứng đầu được hiển thị cho giáo viên.' : 'Bảng xếp hạng cập nhật khi học viên học bài và nhận XP.'}</p>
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
                </tr>
              </thead>
              <tbody>
                {entries.map(entry => (
                  <tr key={entry.userId} className={entry.myStudent ? 'lb-row--mine' : undefined}>
                    <td><RankBadge rank={entry.rank} /></td>
                    <td>
                      <div className="lb-student">
                        <strong>{entry.displayName}</strong>
                        {entry.myStudent && <span className="lb-pill">Học viên của tôi</span>}
                      </div>
                    </td>
                    <td className="lb-score">{formatScore(metric, entry.score)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
