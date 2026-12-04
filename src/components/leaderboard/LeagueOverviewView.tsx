import { useCallback, useEffect, useRef, useState } from 'react'
import { AlertTriangle, Award, Calendar, ChevronRight, RefreshCw, Users } from 'lucide-react'
import Button from '../common/Button'
import KpiCard from '../common/KpiCard'
import ScrollArea from '../common/ScrollArea'
import MessageComponent from '../MessageComponent'
import { leagueService } from '../../services/leaderboardService'
import type { LeagueOverview, LeagueTier } from '../../types'
import { formatDate, formatNumber } from '../../utils/format'
import LeagueJobsSection from './LeagueJobsSection'
import LeagueTierBadge from './LeagueTierBadge'

export interface LeagueOverviewViewProps {
  weekStart?: string
  onOpenTier: (tier: LeagueTier) => void
}

export default function LeagueOverviewView({ weekStart, onOpenTier }: LeagueOverviewViewProps) {
  const [overview, setOverview] = useState<LeagueOverview | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const latestRequest = useRef(0)

  const load = useCallback(async () => {
    const requestId = ++latestRequest.current
    setLoading(true)
    try {
      const result = await leagueService.overview(weekStart)
      if (requestId !== latestRequest.current) return
      setOverview(result)
      setError('')
    } catch (err) {
      if (requestId === latestRequest.current) setError(err instanceof Error ? err.message : 'Không thể tải dữ liệu giải đấu.')
    } finally {
      if (requestId === latestRequest.current) setLoading(false)
    }
  }, [weekStart])

  useEffect(() => { void load() }, [load])

  const totalCohorts = overview ? overview.tiers.reduce((sum, row) => sum + row.cohorts, 0) : 0
  const leagueOff = overview?.enabled === false
  const settled = overview?.settled ?? false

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
        <KpiCard icon={<Users size={18} />} label="Học viên tham gia" value={overview ? formatNumber(overview.totalMembers) : '—'}
          sub={settled ? 'Tuần đã chốt' : 'Giải đấu đang diễn ra'} />
        <KpiCard icon={<Award size={18} />} label="Tổng số nhóm" value={overview ? formatNumber(totalCohorts) : '—'}
          sub={overview ? `${overview.tiers.length} hạng đấu` : 'Đang tải…'} />
        <KpiCard icon={<Calendar size={18} />} label="Tuần giải đấu"
          value={overview ? `${formatDate(overview.weekStart)} – ${formatDate(overview.weekEnd)}` : '—'}
          sub={settled ? 'Đã chốt' : 'Chốt tự động 00:05 thứ Hai'} />
      </div>

      <section className="sm-card sm-list-card" aria-labelledby="lg-overview-title">
        <div className="sm-list-toolbar">
          <div>
            <h2 id="lg-overview-title" className="lb-section-title">Các hạng đấu</h2>
            <p className="lb-section-desc">Chọn một hạng để xem các nhóm và từng thành viên của nhóm.</p>
          </div>
          <div className="sm-list-actions">
            <Button variant="outline" size="icon" title="Làm mới" aria-label="Làm mới dữ liệu giải đấu" disabled={loading} onClick={() => void load()}>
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
                {settled && <th scope="col" className="lb-th-score">Lên hạng</th>}
                {settled && <th scope="col" className="lb-th-score">Xuống hạng</th>}
                {settled && <th scope="col" className="lb-th-score">Giữ hạng</th>}
                <th scope="col" className="lb-actions"><span className="lb-sr-only">Xem nhóm</span></th>
              </tr>
            </thead>
            <tbody>
              {overview && overview.tiers.length === 0 ? (
                <tr>
                  <td colSpan={settled ? 7 : 4}>
                    <div className="sm-empty">
                      <strong>{leagueOff ? 'Giải đấu đang tắt nên chưa có nhóm nào' : 'Chưa có nhóm nào trong tuần này'}</strong>
                    </div>
                  </td>
                </tr>
              ) : (
                (overview?.tiers ?? []).map(row => (
                  <tr key={row.tier} className="sm-row lb-row--clickable" onClick={() => onOpenTier(row.tier)}>
                    <td>
                      <button type="button" className="lb-link-button" onClick={event => { event.stopPropagation(); onOpenTier(row.tier) }}>
                        <LeagueTierBadge tier={row.tier} />
                      </button>
                    </td>
                    <td className="lb-score">{formatNumber(row.cohorts)}</td>
                    <td className="lb-score">{formatNumber(row.members)}</td>
                    {settled && <td className="lb-score">{formatNumber(row.promoted)}</td>}
                    {settled && <td className="lb-score">{formatNumber(row.demoted)}</td>}
                    {settled && <td className="lb-score">{formatNumber(row.kept)}</td>}
                    <td className="lb-actions"><ChevronRight size={16} aria-hidden="true" /></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </ScrollArea>
      </section>

      <LeagueJobsSection leagueEnabled={overview?.enabled !== false} />
    </div>
  )
}
