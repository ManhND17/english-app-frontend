import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { leagueService } from '../../services/leaderboardService'
import type { LeagueCohortDetail, LeagueStudentDetail, LeagueTier, LeagueWeek } from '../../types'
import LeagueBreadcrumb, { type LeagueBreadcrumbItem } from './LeagueBreadcrumb'
import LeagueCohortList from './LeagueCohortList'
import LeagueCohortView from './LeagueCohortView'
import LeagueOverviewView from './LeagueOverviewView'
import LeagueStudentPanel from './LeagueStudentPanel'
import LeagueStudentSearch from './LeagueStudentSearch'
import LeagueWeekSelect from './LeagueWeekSelect'
import { TIER_LABELS } from './leaderboardLabels'

const TIERS = Object.keys(TIER_LABELS) as LeagueTier[]

function positiveId(value: string | null): number | null {
  const id = Number(value)
  return Number.isInteger(id) && id > 0 ? id : null
}

/**
 * Admin view of the weekly leagues. The place being looked at (week, tier, cohort, student) lives in the URL, so the
 * browser's Back button steps out of a cohort and a link opens straight on it.
 */
export default function LeagueAdminPanel() {
  const [params, setParams] = useSearchParams()
  const [weeks, setWeeks] = useState<LeagueWeek[]>([])
  const [cohortMeta, setCohortMeta] = useState<Pick<LeagueCohortDetail, 'tier' | 'number'> | null>(null)
  const [studentName, setStudentName] = useState('')

  const week = params.get('week') ?? undefined
  const tierParam = params.get('tier')
  const tier = TIERS.find(item => item === tierParam) ?? null
  const cohortId = positiveId(params.get('cohort'))
  const studentId = positiveId(params.get('student'))

  useEffect(() => {
    let cancelled = false
    leagueService.weeks().then(result => { if (!cancelled) setWeeks(result) }).catch(() => { if (!cancelled) setWeeks([]) })
    return () => { cancelled = true }
  }, [])

  const go = useCallback((change: (next: URLSearchParams) => void) => {
    setParams(current => {
      const next = new URLSearchParams(current)
      change(next)
      return next
    })
  }, [setParams])

  const currentWeek = weeks.find(item => item.current)?.weekStart
  const selectedWeek = week ?? currentWeek ?? weeks[0]?.weekStart ?? ''

  const setWeek = (value: string) => go(next => {
    next.set('week', value)
    next.delete('cohort')
    next.delete('student')
  })
  const home = () => go(next => { next.delete('tier'); next.delete('cohort'); next.delete('student') })
  const openTier = (value: LeagueTier) => go(next => { next.set('tier', value); next.delete('cohort'); next.delete('student') })
  const openCohort = (id: number, weekStart?: string) => go(next => {
    next.set('cohort', String(id))
    next.delete('student')
    if (weekStart) next.set('week', weekStart)
  })
  const openStudent = (id: number) => go(next => next.set('student', String(id)))

  const crumbs: LeagueBreadcrumbItem[] = [{ label: 'Giải đấu', onClick: home }]
  if (studentId) {
    crumbs.push({ label: studentName || 'Học viên' })
  } else if (cohortId) {
    const cohortTier = cohortMeta?.tier ?? tier
    if (cohortTier) crumbs.push({ label: TIER_LABELS[cohortTier], onClick: () => go(next => { next.set('tier', cohortTier); next.delete('cohort') }) })
    crumbs.push({ label: cohortMeta ? `Nhóm ${cohortMeta.number}` : 'Nhóm' })
  } else if (tier) {
    crumbs.push({ label: TIER_LABELS[tier] })
  }

  const handleCohortLoaded = useCallback((detail: LeagueCohortDetail) => setCohortMeta({ tier: detail.tier, number: detail.number }), [])
  const handleStudentLoaded = useCallback((detail: LeagueStudentDetail) => setStudentName(detail.fullName), [])

  return (
    <div className="lb-panel">
      <div className="lb-league-bar">
        <LeagueBreadcrumb items={crumbs} />
        <div className="lb-league-tools">
          <LeagueStudentSearch onSelect={openStudent} />
          <LeagueWeekSelect weeks={weeks} value={selectedWeek} onChange={setWeek} />
        </div>
      </div>

      {studentId ? (
        <LeagueStudentPanel key={studentId} userId={studentId} onOpenCohort={openCohort} onLoaded={handleStudentLoaded} />
      ) : cohortId ? (
        <LeagueCohortView key={cohortId} cohortId={cohortId} onOpenStudent={openStudent} onLoaded={handleCohortLoaded} />
      ) : tier ? (
        <LeagueCohortList key={`${tier}-${selectedWeek}`} tier={tier} weekStart={selectedWeek} onOpen={openCohort} />
      ) : (
        <LeagueOverviewView weekStart={week} onOpenTier={openTier} />
      )}
    </div>
  )
}
