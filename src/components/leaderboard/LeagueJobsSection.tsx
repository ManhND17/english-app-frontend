import { useCallback, useEffect, useState } from 'react'
import { Play } from 'lucide-react'
import Button from '../common/Button'
import ScrollArea from '../common/ScrollArea'
import MessageComponent from '../MessageComponent'
import { toast } from '../../lib/toast'
import { leagueService } from '../../services/leaderboardService'
import type { LeaderboardJobRun } from '../../types'
import { formatDate, formatDateTime, formatNumber } from '../../utils/format'
import { JOB_STATUS_LABELS } from './leaderboardLabels'

const POLL_MS = 4000
const POLL_WINDOW_MS = 60_000

export interface LeagueJobsSectionProps {
  leagueEnabled: boolean
}

export default function LeagueJobsSection({ leagueEnabled }: LeagueJobsSectionProps) {
  const [runs, setRuns] = useState<LeaderboardJobRun[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [starting, setStarting] = useState(false)
  const [pollUntil, setPollUntil] = useState(0)

  const load = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true)
    try {
      setRuns(await leagueService.jobRuns())
      setError('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải lịch sử job giải đấu.')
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
    <section className="sm-card sm-list-card" aria-labelledby="lg-jobs-title">
      <MessageComponent type="error" message={error} onClose={() => setError('')} />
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
            disabled={!leagueEnabled}
            title={leagueEnabled ? undefined : 'Cần bật giải đấu trước khi chạy job'}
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
  )
}
