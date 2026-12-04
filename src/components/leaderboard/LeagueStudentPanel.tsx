import { useCallback, useEffect, useRef, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import Button from '../common/Button'
import ScrollArea from '../common/ScrollArea'
import MessageComponent from '../MessageComponent'
import { leagueService } from '../../services/leaderboardService'
import type { LeagueStudentDetail } from '../../types'
import { formatDate, formatNumber } from '../../utils/format'
import LeagueTierBadge from './LeagueTierBadge'
import StudentAvatar from './StudentAvatar'
import { INELIGIBLE_LABELS, OUTCOME_LABELS, ZONE_LABELS } from './leaderboardLabels'

export interface LeagueStudentPanelProps {
  userId: number
  onOpenCohort: (cohortId: number, weekStart: string) => void
  onLoaded?: (detail: LeagueStudentDetail) => void
}

export default function LeagueStudentPanel({ userId, onOpenCohort, onLoaded }: LeagueStudentPanelProps) {
  const [detail, setDetail] = useState<LeagueStudentDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const latestRequest = useRef(0)
  const onLoadedRef = useRef(onLoaded)
  onLoadedRef.current = onLoaded

  const load = useCallback(async () => {
    const requestId = ++latestRequest.current
    setLoading(true)
    setError('')
    try {
      const result = await leagueService.student(userId)
      if (requestId !== latestRequest.current) return
      setDetail(result)
      onLoadedRef.current?.(result)
    } catch (err) {
      if (requestId === latestRequest.current) setError(err instanceof Error ? err.message : 'Không thể tải giải đấu của học viên.')
    } finally {
      if (requestId === latestRequest.current) setLoading(false)
    }
  }, [userId])

  useEffect(() => { void load() }, [load])

  const week = detail?.currentWeek ?? null

  return (
    <div className="lb-panel">
      <MessageComponent type="error" message={error} onClose={() => setError('')} />

      <section className="sm-card sm-list-card" aria-labelledby="lg-student-title">
        <div className="sm-list-toolbar">
          <div className="lb-student-cell">
            {detail && <StudentAvatar name={detail.fullName} src={detail.avatarUrl} />}
            <span className="sm-student-meta">
              <strong id="lg-student-title">{detail?.fullName ?? 'Đang tải…'}</strong>
              <span>{detail?.email}</span>
            </span>
          </div>
          <div className="sm-list-actions">
            {detail && <LeagueTierBadge tier={detail.tier} />}
            {detail?.ineligibleReason && <span className="lb-status lb-status--partial">{INELIGIBLE_LABELS[detail.ineligibleReason]}</span>}
            <Button variant="outline" size="icon" title="Làm mới" aria-label="Làm mới giải đấu của học viên" disabled={loading} onClick={() => void load()}>
              <RefreshCw size={15} className={loading ? 'cm-spin' : ''} />
            </Button>
          </div>
        </div>

        <div className="lb-student-summary">
          {week ? (
            <>
              <div>
                <span className="lb-summary-label">Nhóm tuần này</span>
                <button type="button" className="lb-link-button" onClick={() => onOpenCohort(week.cohortId, week.weekStart)}>
                  Nhóm {week.cohortNumber} · {formatNumber(week.size)} người
                </button>
              </div>
              <div>
                <span className="lb-summary-label">Thứ hạng</span>
                <strong>{week.rank === null ? 'Chưa xếp hạng' : `#${week.rank}`}</strong>
              </div>
              <div>
                <span className="lb-summary-label">XP tuần này</span>
                <strong>{formatNumber(week.xp)} XP</strong>
              </div>
              <div>
                <span className="lb-summary-label">Vùng dự kiến</span>
                <strong>{week.zone ? ZONE_LABELS[week.zone] : '—'}</strong>
              </div>
            </>
          ) : (
            <p className="lb-section-desc">{loading ? 'Đang tải…' : 'Học viên chưa có XP trong tuần này nên chưa vào nhóm nào.'}</p>
          )}
        </div>
      </section>

      <section className="sm-card sm-list-card" aria-labelledby="lg-history-title">
        <div className="sm-list-toolbar">
          <div>
            <h2 id="lg-history-title" className="lb-section-title">Lịch sử các tuần đã chốt</h2>
            <p className="lb-section-desc">Hạng đấu, thứ hạng trong nhóm và kết quả của từng tuần.</p>
          </div>
        </div>
        <ScrollArea className="sm-table-wrap">
          <table className="sm-table sm-student-table">
            <caption className="lb-sr-only">Lịch sử giải đấu của học viên</caption>
            <thead>
              <tr>
                <th scope="col">Tuần bắt đầu</th>
                <th scope="col">Hạng đấu</th>
                <th scope="col">Nhóm</th>
                <th scope="col" className="lb-th-score">Thứ hạng</th>
                <th scope="col" className="lb-th-score">XP</th>
                <th scope="col">Kết quả</th>
              </tr>
            </thead>
            <tbody>
              {!detail || detail.history.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <div className="sm-empty">
                      <span>{loading ? 'Đang tải…' : 'Chưa có tuần nào được chốt.'}</span>
                    </div>
                  </td>
                </tr>
              ) : (
                detail.history.map(entry => (
                  <tr key={entry.weekStart} className="sm-row">
                    <td>{formatDate(entry.weekStart)}</td>
                    <td><LeagueTierBadge tier={entry.tier} /></td>
                    <td>
                      <button type="button" className="lb-link-button" onClick={() => onOpenCohort(entry.cohortId, entry.weekStart)}>
                        Nhóm {entry.cohortNumber}
                      </button>
                    </td>
                    <td className="lb-score">#{entry.rank}</td>
                    <td className="lb-score">{formatNumber(entry.xp)} XP</td>
                    <td>
                      <span className={`lb-zone lb-zone--${entry.outcome === 'PROMOTED' ? 'promotion' : entry.outcome === 'DEMOTED' ? 'demotion' : 'safe'}`}>
                        {OUTCOME_LABELS[entry.outcome]}
                      </span>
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
