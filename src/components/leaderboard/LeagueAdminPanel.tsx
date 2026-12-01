import { useCallback, useEffect, useState } from 'react'
import { AlertTriangle, Award, Calendar, Play, RefreshCw, Users } from 'lucide-react'
import Button from '../common/Button'
import KpiCard from '../common/KpiCard'
import ScrollArea from '../common/ScrollArea'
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

  const totalCohorts = overview ? overview.tiers.reduce((sum, row) => sum + row.cohorts, 0) : 0
  const leagueOff = overview?.enabled === false

  return (
    <div className="lb-panel">
      <MessageComponent type="error" message={error} onClose={() => setError('')} />

      {leagueOff && (
        <div className="lb-off-notice" role="status">
          <AlertTriangle size={18} aria-hidden="true" />
          <p>
            <strong>Giải đấu đang tắt.</strong> Học viên mở mục Giải đấu trên app sẽ gặp lỗi và job hằng đêm không chạy.
            Bật bằng biến môi trường <code>LEAGUE_ENABLED=true</code> trên server rồi khởi động lại backend.
          </p>
        </div>
      )}

      <div className="sm-kpi-grid">
        <KpiCard
          icon={<Users size={18} />}
          label="Học viên tham gia"
          value={overview ? formatNumber(overview.totalMembers) : '—'}
          sub="Giải đấu tuần này"
        />
        <KpiCard
          icon={<Award size={18} />}
          label="Tổng số nhóm"
          value={overview ? formatNumber(totalCohorts) : '—'}
          sub={overview ? `${overview.tiers.length} hạng đấu` : 'Đang tải…'}
        />
        <KpiCard
          icon={<Calendar size={18} />}
          label="Tuần giải đấu"
          value={overview ? `${formatDate(overview.weekStart)} – ${formatDate(overview.weekEnd)}` : '—'}
          sub="Chốt tự động 00:05 thứ Hai"
        />
      </div>

      <section className="sm-card sm-list-card" aria-labelledby="lg-overview-title">
        <div className="sm-list-toolbar">
          <div>
            <h2 id="lg-overview-title" className="lb-section-title">Giải đấu tuần này</h2>
            <p className="lb-section-desc">
              Học viên vào nhóm khi có XP đầu tiên trong tuần; cuối tuần top nhóm lên hạng, cuối nhóm xuống hạng.
            </p>
          </div>
          <div className="sm-list-actions">
            <Button
              variant="outline"
              size="icon"
              title="Làm mới"
              aria-label="Làm mới dữ liệu giải đấu"
              disabled={loading}
              onClick={() => void load()}
            >
              <RefreshCw size={15} className={loading ? 'cm-spin' : ''} />
            </Button>
          </div>
        </div>

        <ScrollArea className="sm-table-wrap">
          <table className="sm-table sm-student-table">
            <caption className="lb-sr-only">Số nhóm và số học viên theo hạng</caption>
            <thead>
              <tr>
                <th scope="col">Hạng đấu</th>
                <th scope="col" className="lb-th-score">Số nhóm</th>
                <th scope="col" className="lb-th-score">Học viên</th>
              </tr>
            </thead>
            <tbody>
              {overview && overview.tiers.length === 0 ? (
                <tr>
                  <td colSpan={3}>
                    <div className="sm-empty">
                      <strong>{leagueOff ? 'Giải đấu đang tắt nên chưa có nhóm nào' : 'Chưa có nhóm nào trong tuần này'}</strong>
                    </div>
                  </td>
                </tr>
              ) : (
                (overview?.tiers ?? []).map(row => (
                  <tr key={row.tier} className="sm-row">
                    <td>
                      <span className={`lb-tier lb-tier--${row.tier.toLowerCase()}`}>
                        {TIER_LABELS[row.tier]}
                      </span>
                    </td>
                    <td className="lb-score">{formatNumber(row.cohorts)}</td>
                    <td className="lb-score">{formatNumber(row.members)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </ScrollArea>
      </section>

      <section className="sm-card sm-list-card" aria-labelledby="lg-jobs-title">
        <div className="sm-list-toolbar">
          <div>
            <h2 id="lg-jobs-title" className="lb-section-title">Job giải đấu hằng đêm</h2>
            <p className="lb-section-desc">
              Chạy lúc 00:05: chốt các nhóm đã hết tuần, xếp học viên vào nhóm mới và gửi kết quả vào thứ Hai. Chạy lại an toàn.
            </p>
          </div>
          <div className="sm-list-actions">
            <Button
              variant="primary"
              size="sm"
              icon={<Play size={14} />}
              loading={starting}
              disabled={leagueOff}
              title={leagueOff ? 'Cần bật giải đấu trước khi chạy job' : undefined}
              onClick={() => void rerun()}
            >
              Chạy lại
            </Button>
          </div>
        </div>

        <ScrollArea className="sm-table-wrap">
          <table className="sm-table sm-student-table">
            <caption className="lb-sr-only">Lịch sử chạy job giải đấu</caption>
            <thead>
              <tr>
                <th scope="col">Ngày</th>
                <th scope="col">Trạng thái</th>
                <th scope="col" className="lb-th-score">Nhóm đã chốt</th>
                <th scope="col" className="lb-th-score">Đã xếp nhóm</th>
                <th scope="col" className="lb-th-score">Thông báo</th>
                <th scope="col">Bắt đầu</th>
                <th scope="col">Kết thúc</th>
              </tr>
            </thead>
            <tbody>
              {runs.length === 0 ? (
                <tr>
                  <td colSpan={7}>
                    <div className="sm-empty">
                      <span>{loading ? 'Đang tải…' : 'Job chưa chạy lần nào.'}</span>
                    </div>
                  </td>
                </tr>
              ) : (
                runs.map(run => (
                  <tr key={run.id} className="sm-row">
                    <td>{formatDate(run.runDate)}</td>
                    <td>
                      <span className={`lb-status lb-status--${run.status.toLowerCase()}`}>{JOB_STATUS_LABELS[run.status]}</span>
                      {run.error && <div className="lb-error-text">{run.error}</div>}
                    </td>
                    <td className="lb-score">{formatNumber(run.courseCount)}</td>
                    <td className="lb-score">{formatNumber(run.courseNotifications)}</td>
                    <td className="lb-score">{formatNumber(run.globalNotifications)}</td>
                    <td>{formatDateTime(run.startedAt)}</td>
                    <td>{formatDateTime(run.finishedAt)}</td>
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
