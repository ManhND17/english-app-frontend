import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronRight, RefreshCw } from 'lucide-react'
import Button from '../common/Button'
import EmptyIllustration from '../common/EmptyIllustration'
import Pagination from '../common/Pagination'
import ScrollArea from '../common/ScrollArea'
import MessageComponent from '../MessageComponent'
import { usePagination } from '../../hooks/usePagination'
import { leagueService } from '../../services/leaderboardService'
import type { LeagueCohortPage, LeagueTier } from '../../types'
import { formatNumber } from '../../utils/format'

export interface LeagueCohortListProps {
  tier: LeagueTier
  weekStart: string
  onOpen: (cohortId: number) => void
}

export default function LeagueCohortList({ tier, weekStart, onOpen }: LeagueCohortListProps) {
  const { page, size, setPage, setSize } = usePagination({ defaultSize: 20 })
  const [data, setData] = useState<LeagueCohortPage | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const latestRequest = useRef(0)

  const load = useCallback(async () => {
    const requestId = ++latestRequest.current
    setLoading(true)
    setError('')
    try {
      const result = await leagueService.cohorts(tier, weekStart, page, size)
      if (requestId === latestRequest.current) setData(result)
    } catch (err) {
      if (requestId === latestRequest.current) setError(err instanceof Error ? err.message : 'Không thể tải danh sách nhóm.')
    } finally {
      if (requestId === latestRequest.current) setLoading(false)
    }
  }, [tier, weekStart, page, size])

  useEffect(() => { void load() }, [load])

  const cohorts = data?.cohorts ?? []
  const settled = cohorts.some(cohort => cohort.settled)
  const columns = settled ? 8 : 6

  return (
    <div className="lb-panel">
      <MessageComponent type="error" message={error} onClose={() => setError('')} />

      <section className="sm-card sm-list-card" aria-labelledby="lg-cohorts-title">
        <div className="sm-list-toolbar">
          <div>
            <h2 id="lg-cohorts-title" className="lb-section-title">Các nhóm trong hạng</h2>
            <p className="lb-section-desc">Mở một nhóm để xem từng thành viên, thứ hạng và vùng lên/xuống hạng.</p>
          </div>
          <div className="sm-list-actions">
            <Button variant="outline" size="icon" title="Làm mới" aria-label="Làm mới danh sách nhóm" disabled={loading} onClick={() => void load()}>
              <RefreshCw size={15} className={loading ? 'cm-spin' : ''} />
            </Button>
          </div>
        </div>

        <ScrollArea className="sm-table-wrap">
          <table className="sm-table sm-student-table">
            <caption className="lb-sr-only">Danh sách nhóm giải đấu</caption>
            <thead>
              <tr>
                <th scope="col">Nhóm</th>
                <th scope="col" className="lb-th-score">Số người</th>
                <th scope="col" className="lb-th-score">Tổng XP</th>
                <th scope="col" className="lb-th-score">XP cao nhất</th>
                {settled && <th scope="col" className="lb-th-score">Lên hạng</th>}
                {settled && <th scope="col" className="lb-th-score">Xuống hạng</th>}
                <th scope="col">Trạng thái</th>
                <th scope="col" className="lb-actions"><span className="lb-sr-only">Mở nhóm</span></th>
              </tr>
            </thead>
            <tbody>
              {loading && cohorts.length === 0 ? (
                <tr>
                  <td colSpan={columns}><div className="sm-empty"><span>Đang tải danh sách nhóm…</span></div></td>
                </tr>
              ) : cohorts.length === 0 ? (
                <tr>
                  <td colSpan={columns}>
                    <div className="sm-empty">
                      <EmptyIllustration />
                      <strong>Hạng này chưa có nhóm nào trong tuần đã chọn</strong>
                    </div>
                  </td>
                </tr>
              ) : (
                cohorts.map(cohort => (
                  <tr key={cohort.id} className="sm-row lb-row--clickable" onClick={() => onOpen(cohort.id)}>
                    <td>
                      <button type="button" className="lb-link-button" onClick={event => { event.stopPropagation(); onOpen(cohort.id) }}>
                        Nhóm {cohort.number}
                      </button>
                    </td>
                    <td className="lb-score">{formatNumber(cohort.members)}</td>
                    <td className="lb-score">{formatNumber(cohort.totalXp)}</td>
                    <td className="lb-score">{formatNumber(cohort.topXp)}</td>
                    {settled && <td className="lb-score">{formatNumber(cohort.promoted)}</td>}
                    {settled && <td className="lb-score">{formatNumber(cohort.demoted)}</td>}
                    <td>
                      <span className={`lb-status ${cohort.settled ? 'lb-status--success' : 'lb-status--running'}`}>
                        {cohort.settled ? 'Đã chốt' : 'Đang diễn ra'}
                      </span>
                    </td>
                    <td className="lb-actions"><ChevronRight size={16} aria-hidden="true" /></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </ScrollArea>

        {data && data.total > 0 && (
          <Pagination
            page={page}
            size={size}
            totalElements={data.total}
            totalPages={Math.ceil(data.total / size)}
            itemName="nhóm"
            loading={loading}
            onPageChange={setPage}
            onSizeChange={setSize}
          />
        )}
      </section>
    </div>
  )
}
