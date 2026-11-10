import { useCallback, useEffect, useState } from 'react'
import { FlaskConical, Play, RefreshCw, UserCheck } from 'lucide-react'
import Button from '../common/Button'
import MessageComponent from '../MessageComponent'
import { toast } from '../../lib/toast'
import { leaderboardService } from '../../services/leaderboardService'
import type { LeaderboardExclusion, LeaderboardJobRun } from '../../types'
import { formatDate, formatDateTime } from '../../utils/format'
import { JOB_STATUS_LABELS } from './leaderboardLabels'

const POLL_MS = 4000
/** After asking for a run the row may take a moment to appear, so keep refreshing for this long. */
const POLL_WINDOW_MS = 60_000

/** Admin operations: how the daily notification job went, re-running it, and who is excluded from rankings. */
export default function LeaderboardOperationsPanel() {
  const [runs, setRuns] = useState<LeaderboardJobRun[]>([])
  const [exclusions, setExclusions] = useState<LeaderboardExclusion[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [starting, setStarting] = useState<'dry' | 'real' | null>(null)
  const [confirmReal, setConfirmReal] = useState(false)
  const [pollUntil, setPollUntil] = useState(0)
  const [liftingId, setLiftingId] = useState<number | null>(null)

  const load = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true)
    try {
      const [jobRuns, excluded] = await Promise.all([leaderboardService.jobRuns(), leaderboardService.exclusions()])
      setRuns(jobRuns)
      setExclusions(excluded)
      setError('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải dữ liệu vận hành.')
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

  const rerun = async (dryRun: boolean) => {
    setStarting(dryRun ? 'dry' : 'real')
    setConfirmReal(false)
    try {
      await leaderboardService.rerun(dryRun)
      toast.success(dryRun ? 'Đã yêu cầu chạy thử, không gửi thông báo.' : 'Đã yêu cầu chạy lại job thông báo.')
      setPollUntil(Date.now() + POLL_WINDOW_MS)
      await load(true)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể chạy lại job.')
    } finally {
      setStarting(null)
    }
  }

  const lift = async (exclusion: LeaderboardExclusion) => {
    setLiftingId(exclusion.userId)
    try {
      await leaderboardService.include(exclusion.userId)
      toast.success(`Đã đưa ${exclusion.fullName} trở lại bảng xếp hạng.`)
      await load(true)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể đưa học viên trở lại.')
    } finally {
      setLiftingId(null)
    }
  }

  return (
    <div className="lb-panel">
      {error && <MessageComponent type="error" message={error} onClose={() => setError('')} />}

      <section className="tm-card lb-section" aria-labelledby="lb-jobs-title">
        <header className="lb-section-header">
          <div>
            <h2 id="lb-jobs-title">Job thông báo xếp hạng hằng ngày</h2>
            <p>Chạy lúc 19:30 mỗi ngày. Chạy lại an toàn: thông báo đã gửi trong ngày không bị gửi trùng.</p>
          </div>
          <div className="lb-section-actions">
            <Button variant="secondary" size="sm" icon={<RefreshCw size={14} />} loading={loading} onClick={() => void load()}>
              Làm mới
            </Button>
            <Button variant="outline" size="sm" icon={<FlaskConical size={14} />} loading={starting === 'dry'} disabled={starting !== null} onClick={() => void rerun(true)}>
              Chạy thử (không gửi)
            </Button>
            <Button variant="primary" size="sm" icon={<Play size={14} />} loading={starting === 'real'} disabled={starting !== null} onClick={() => setConfirmReal(true)}>
              Chạy lại và gửi
            </Button>
          </div>
        </header>

        {confirmReal && (
          <div className="lb-confirm" role="alert">
            <span>Gửi thông báo xếp hạng thật cho hôm nay?</span>
            <Button variant="primary" size="sm" onClick={() => void rerun(false)}>Xác nhận</Button>
            <Button variant="secondary" size="sm" onClick={() => setConfirmReal(false)}>Hủy</Button>
          </div>
        )}

        {runs.length === 0 ? (
          <p className="lb-section-empty">{loading ? 'Đang tải…' : 'Job chưa chạy lần nào.'}</p>
        ) : (
          <div className="tm-table-wrap">
            <table className="tm-table">
              <caption className="lb-sr-only">Lịch sử chạy job</caption>
              <thead>
                <tr>
                  <th scope="col">Ngày</th>
                  <th scope="col">Trạng thái</th>
                  <th scope="col">Toàn hệ thống</th>
                  <th scope="col">Khóa học</th>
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
                      {run.dryRun && <span className="lb-pill">Chạy thử</span>}
                      {run.error && <div className="lb-error-text">{run.error}</div>}
                    </td>
                    <td>{run.globalNotifications} thông báo</td>
                    <td>{run.courseNotifications} thông báo · {run.courseCount} khóa</td>
                    <td>{formatDateTime(run.startedAt)}</td>
                    <td>{formatDateTime(run.finishedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="tm-card lb-section" aria-labelledby="lb-exclusions-title">
        <header className="lb-section-header">
          <div>
            <h2 id="lb-exclusions-title">Học viên bị loại khỏi bảng xếp hạng</h2>
            <p>Thêm từ tab Xếp hạng bằng nút Loại ở mỗi dòng. Người bị loại không nhận thông báo xếp hạng.</p>
          </div>
        </header>
        {exclusions.length === 0 ? (
          <p className="lb-section-empty">{loading ? 'Đang tải…' : 'Chưa có học viên nào bị loại.'}</p>
        ) : (
          <div className="tm-table-wrap">
            <table className="tm-table">
              <caption className="lb-sr-only">Danh sách học viên bị loại</caption>
              <thead>
                <tr>
                  <th scope="col">Học viên</th>
                  <th scope="col">Lý do</th>
                  <th scope="col">Người thực hiện</th>
                  <th scope="col">Thời gian</th>
                  <th scope="col" className="tm-th-action"><span className="lb-sr-only">Thao tác</span></th>
                </tr>
              </thead>
              <tbody>
                {exclusions.map(item => (
                  <tr key={item.userId}>
                    <td>
                      <div className="lb-student">
                        <strong>{item.fullName}</strong>
                        <span>{item.email}</span>
                      </div>
                    </td>
                    <td className="lb-reason">{item.reason}</td>
                    <td>{item.excludedByName || '—'}</td>
                    <td>{formatDateTime(item.createdAt)}</td>
                    <td className="lb-actions">
                      <Button variant="ghost" size="sm" icon={<UserCheck size={14} />} loading={liftingId === item.userId} onClick={() => void lift(item)} aria-label={`Đưa ${item.fullName} trở lại bảng xếp hạng`}>
                        Đưa trở lại
                      </Button>
                    </td>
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
