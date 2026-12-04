import { useCallback, useEffect, useRef, useState } from 'react'
import { RefreshCw, UserCheck, UserX } from 'lucide-react'
import Button from '../common/Button'
import ScrollArea from '../common/ScrollArea'
import MessageComponent from '../MessageComponent'
import { toast } from '../../lib/toast'
import { leaderboardService, leagueService } from '../../services/leaderboardService'
import type { LeagueCohortDetail, LeagueCohortMember } from '../../types'
import { formatNumber } from '../../utils/format'
import ExcludeStudentModal from './ExcludeStudentModal'
import LeagueTierBadge from './LeagueTierBadge'
import RankBadge from './RankBadge'
import StudentAvatar from './StudentAvatar'
import { INELIGIBLE_LABELS, OUTCOME_LABELS, ZONE_LABELS, leagueWeekLabel } from './leaderboardLabels'

export interface LeagueCohortViewProps {
  cohortId: number
  onOpenStudent: (userId: number) => void
  onLoaded?: (detail: LeagueCohortDetail) => void
}

export default function LeagueCohortView({ cohortId, onOpenStudent, onLoaded }: LeagueCohortViewProps) {
  const [detail, setDetail] = useState<LeagueCohortDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [excludeTarget, setExcludeTarget] = useState<LeagueCohortMember | null>(null)
  const [busy, setBusy] = useState(false)
  const latestRequest = useRef(0)
  const onLoadedRef = useRef(onLoaded)
  onLoadedRef.current = onLoaded

  const load = useCallback(async () => {
    const requestId = ++latestRequest.current
    setLoading(true)
    setError('')
    try {
      const result = await leagueService.cohort(cohortId)
      if (requestId !== latestRequest.current) return
      setDetail(result)
      onLoadedRef.current?.(result)
    } catch (err) {
      if (requestId === latestRequest.current) setError(err instanceof Error ? err.message : 'Không thể tải nhóm giải đấu.')
    } finally {
      if (requestId === latestRequest.current) setLoading(false)
    }
  }, [cohortId])

  useEffect(() => { void load() }, [load])

  const exclude = async (reason: string) => {
    if (!excludeTarget) return
    setBusy(true)
    try {
      await leaderboardService.exclude(excludeTarget.userId, reason)
      toast.success(`Đã loại ${excludeTarget.fullName} khỏi bảng xếp hạng.`)
      setExcludeTarget(null)
      await load()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể loại học viên khỏi bảng xếp hạng.')
    } finally {
      setBusy(false)
    }
  }

  const include = async (member: LeagueCohortMember) => {
    setBusy(true)
    try {
      await leaderboardService.include(member.userId)
      toast.success(`Đã đưa ${member.fullName} trở lại bảng xếp hạng.`)
      await load()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể đưa học viên trở lại.')
    } finally {
      setBusy(false)
    }
  }

  const members = detail?.members ?? []
  const settled = detail?.settled ?? false

  return (
    <div className="lb-panel">
      <MessageComponent type="error" message={error} onClose={() => setError('')} />

      <section className="sm-card sm-list-card" aria-labelledby="lg-cohort-title">
        <div className="sm-list-toolbar">
          <div>
            <h2 id="lg-cohort-title" className="lb-section-title lb-title-row">
              {detail ? <LeagueTierBadge tier={detail.tier} /> : null}
              {detail ? `Nhóm ${detail.number}` : 'Nhóm giải đấu'}
            </h2>
            <p className="lb-section-desc">
              {detail
                ? `${leagueWeekLabel({ weekStart: detail.weekStart, weekEnd: detail.weekEnd, current: !detail.settled, settled: detail.settled })}`
                  + ` · ${formatNumber(detail.rankedCount)} người được xếp hạng`
                  + ` · ${detail.promoteSlots} lên hạng (cần từ ${formatNumber(detail.minXpToPromote)} XP), ${detail.demoteSlots} xuống hạng`
                : 'Đang tải…'}
            </p>
            {detail && !settled && (
              <p className="lb-section-desc">Vùng lên/xuống hạng là dự kiến theo thứ hạng hiện tại và còn thay đổi đến hết tuần.</p>
            )}
          </div>
          <div className="sm-list-actions">
            <Button variant="outline" size="icon" title="Làm mới" aria-label="Làm mới nhóm" disabled={loading} onClick={() => void load()}>
              <RefreshCw size={15} className={loading ? 'cm-spin' : ''} />
            </Button>
          </div>
        </div>

        <ScrollArea className="sm-table-wrap">
          <table className="sm-table sm-student-table">
            <caption className="lb-sr-only">Thành viên của nhóm</caption>
            <thead>
              <tr>
                <th scope="col" className="lb-col-rank">Hạng</th>
                <th scope="col">Học viên</th>
                <th scope="col" className="lb-th-score">XP</th>
                <th scope="col">{settled ? 'Kết quả' : 'Vùng dự kiến'}</th>
                <th scope="col" className="lb-actions">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading && members.length === 0 ? (
                <tr><td colSpan={5}><div className="sm-empty"><span>Đang tải thành viên…</span></div></td></tr>
              ) : members.length === 0 ? (
                <tr><td colSpan={5}><div className="sm-empty"><strong>Nhóm này chưa có thành viên</strong></div></td></tr>
              ) : (
                members.map((member, index) => {
                  const next = members[index + 1]
                  const zoneEnds = member.zone !== null && next?.zone !== member.zone
                  return (
                    <tr
                      key={member.userId}
                      className={`sm-row${member.ineligibleReason ? ' lb-row--muted' : ''}${member.zone ? ` lb-zone-row--${member.zone.toLowerCase()}` : ''}${zoneEnds ? ' lb-zone-row--end' : ''}`}
                    >
                      <td>{member.rank === null ? <span className="lb-rank">—</span> : <RankBadge rank={member.rank} />}</td>
                      <td>
                        <button type="button" className="lb-student-cell lb-student-button" onClick={() => onOpenStudent(member.userId)}>
                          <StudentAvatar name={member.fullName} src={member.avatarUrl} />
                          <span className="sm-student-meta">
                            <strong>{member.fullName}</strong>
                            <span>{member.email}</span>
                          </span>
                        </button>
                      </td>
                      <td className="lb-score">{formatNumber(member.xp)} XP</td>
                      <td>
                        {member.ineligibleReason
                          ? <span className="lb-status lb-status--partial">{INELIGIBLE_LABELS[member.ineligibleReason]}</span>
                          : member.zone && (
                            <span className={`lb-zone lb-zone--${member.zone.toLowerCase()}`}>
                              {settled && member.outcome ? OUTCOME_LABELS[member.outcome] : ZONE_LABELS[member.zone]}
                            </span>
                          )}
                      </td>
                      <td className="lb-actions">
                        {member.ineligibleReason === 'EXCLUDED' ? (
                          <Button variant="ghost" size="sm" icon={<UserCheck size={14} />} disabled={busy} onClick={() => void include(member)}
                            aria-label={`Đưa ${member.fullName} trở lại bảng xếp hạng`}>
                            Đưa trở lại
                          </Button>
                        ) : member.ineligibleReason === null && (
                          <Button variant="ghost" size="sm" className="cc-danger-button" icon={<UserX size={14} />} disabled={busy}
                            onClick={() => setExcludeTarget(member)} aria-label={`Loại ${member.fullName} khỏi bảng xếp hạng`}>
                            Loại
                          </Button>
                        )}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </ScrollArea>
      </section>

      <ExcludeStudentModal student={excludeTarget} busy={busy} onConfirm={reason => void exclude(reason)} onCancel={() => setExcludeTarget(null)} />
    </div>
  )
}
