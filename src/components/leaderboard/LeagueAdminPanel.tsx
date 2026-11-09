import { useCallback, useEffect, useState } from 'react'
import { Play, RefreshCw } from 'lucide-react'
import Button from '../common/Button'
import MessageComponent from '../MessageComponent'
import { toast } from '../../lib/toast'
import { leagueService } from '../../services/leaderboardService'
import type { LeaderboardJobRun, LeagueOverview } from '../../types'
import { formatDate, formatDateTime, formatNumber } from '../../utils/format'
import { JOB_STATUS_LABELS, TIER_LABELS } from './leaderboardLabels'

const POLL_MS = 4000
/** After asking for a run the row may take a moment to appear, so keep refreshing for this long. */
const POLL_WINDOW_MS = 60_000

/** Admin view of the weekly leagues: this week's cohorts per tier and the nightly settle-and-place job. */
export default function LeagueAdminPanel() {
  const [overview, setOverview] = useState<LeagueOverview | null>(null)
  const [runs, setRuns] = useState<LeaderboardJobRun[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [starting, setStarting] = useState(false)
  const [pollUntil, setPollUntil] = useState(0)

  const load = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true)
    try {
      const [summary, history] = await Promise.all([leagueService.overview(), leagueService.jobRuns()])
      setOverview(summary)
      setRuns(history)
      setError('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải dữ liệu giải đấu.')
    } finally {
      if (!quiet) setLoading(false)
    }
  }, [])

  useEffect(() => { void load() }, [load])

  const anyRunning = runs.some(run => run.status === 'RUNNING')
  useEffect(() => {
    if (!anyRunning && Date.now() >= pollUntil) return
    const timer = window.setInterval(() => {
      void load(true)
      if (Date.now() >= pollUntil) setPollUntil(0)
    }, POLL_MS)
    return () => window.clearInterval(timer)
  }, [anyRunning, pollUntil, load])

  const rerun = async () => {
    setStarting(true)
    try {
      await leagueService.rerun()
      toast.success('Đã yêu cầu chạy lại job giải đấu.')
      setPollUntil(Date.now() + POLL_WINDOW_MS)
      await load(true)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể chạy lại job giải đấu.')
    } finally {
      setStarting(false)
    }
  }

  return (
    <div className="lb-panel">
      {error && <MessageComponent type="error" message={error} onClose={() => setError('')} />}

      <section className="tm-card lb-section" aria-labelledby="lg-overview-title">
        <header className="lb-section-header">
          <div>
            <h2 id="lg-overview-title">Giải đấu tuần này</h2>
            <p>
              {overview ? `${formatDate(overview.weekStart)} – ${formatDate(overview.weekEnd)} · ${formatNumber(overview.totalMembers)} học viên` : 'Đang tải…'}
              . Học viên vào nhóm khi có XP đầu tiên trong tuần; cuối tuần top nhóm lên hạng, cuối nhóm xuống hạng.
            </p>
          </div>
          <Button variant="secondary" size="sm" icon={<RefreshCw size={14} />} loading={loading} onClick={() => void load()}>
            Làm mới
          </Button>
        </header>
        {overview && overview.tiers.length === 0 ? (
          <p className="lb-section-empty">Chưa có nhóm nào trong tuần này.</p>
        ) : (
          <div className="tm-table-wrap">
            <table className="tm-table">
              <caption className="lb-sr-only">Số nhóm và số học viên theo hạng</caption>
              <thead>
                <tr>
                  <th scope="col">Hạng</th>
                  <th scope="col" className="lb-th-score">Số nhóm</th>
                  <th scope="col" className="lb-th-score">Học viên</th>
                </tr>
              </thead>
              <tbody>
                {(overview?.tiers ?? []).map(row => (
                  <tr key={row.tier}>
                    <td><strong>{TIER_LABELS[row.tier]}</strong></td>
                    <td className="lb-score">{formatNumber(row.cohorts)}</td>
                    <td className="lb-score">{formatNumber(row.members)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="tm-card lb-section" aria-labelledby="lg-jobs-title">
        <header className="lb-section-header">
          <div>
            <h2 id="lg-jobs-title">Job giải đấu hằng đêm</h2>
            <p>Chạy lúc 00:05: chốt các nhóm đã hết tuần, xếp học viên vào nhóm mới và gửi kết quả vào thứ Hai. Chạy lại an toàn.</p>
          </div>
          <Button variant="primary" size="sm" icon={<Play size={14} />} loading={starting} onClick={() => void rerun()}>
            Chạy lại
          </Button>
        </header>
        {runs.length === 0 ? (
          <p className="lb-section-empty">{loading ? 'Đang tải…' : 'Job chưa chạy lần nào.'}</p>
        ) : (
          <div className="tm-table-wrap">
            <table className="tm-table">
              <caption className="lb-sr-only">Lịch sử chạy job giải đấu</caption>
              <thead>
                <tr>
                  <th scope="col">Ngày</th>
                  <th scope="col">Trạng thái</th>
                  <th scope="col">Nhóm đã chốt</th>
                  <th scope="col">Đã xếp nhóm</th>
                  <th scope="col">Thông báo</th>
                  <th scope="col">Bắt đầu</th>
                  <th scope="col">Kết thúc</th>
                </tr>
              </thead>
              <tbody>
                {runs.map(run => (
                  <tr key={run.id}>
                    <td>{formatDate(run.runDate)}</td>
                    <td>
                      <span className={`lb-status lb-status--${run.status.toLowerCase()}`}>{JOB_STATUS_LABELS[run.status]}</span>
                      {run.error && <div className="lb-error-text">{run.error}</div>}
                    </td>
                    <td>{formatNumber(run.courseCount)}</td>
                    <td>{formatNumber(run.courseNotifications)}</td>
                    <td>{formatNumber(run.globalNotifications)}</td>
                    <td>{formatDateTime(run.startedAt)}</td>
                    <td>{formatDateTime(run.finishedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
