import { useMemo } from 'react'
import ColumnChart, { type ChartTone, type ColumnDatum } from '../charts/ColumnChart'
import type { TeacherCourseSummary } from '../../services/teacherDashboardService'
import { dayMonth } from '../../utils/teacherOverview'
import PanelEmpty from './PanelEmpty'
import PanelSkeleton from './PanelSkeleton'

interface Props {
  summaries: TeacherCourseSummary[]
  loading: boolean
}

const SHOWN = 8
const TONES: Record<string, ChartTone> = { ok: 'emerald', warn: 'amber', bad: 'rose' }

/** The latest assignments past their deadline, oldest first, by the share of active students who submitted on time. */
export default function OnTimeByAssignment({ summaries, loading }: Props) {
  const view = useMemo(() => {
    const now = Date.now()
    const rows = summaries
      .flatMap(item => item.assignments.map(assignment => ({ assignment, course: item.course })))
      .filter(({ assignment }) => assignment.deadlineAt && new Date(assignment.deadlineAt).getTime() < now
        && (assignment.submissionStats?.activeStudents ?? 0) > 0)
      .sort((a, b) => new Date(b.assignment.deadlineAt as string).getTime() - new Date(a.assignment.deadlineAt as string).getTime())
      .slice(0, SHOWN)
      .reverse()
    let onTimeTotal = 0
    let expectedTotal = 0
    const data: ColumnDatum[] = rows.map(({ assignment, course }) => {
      const stats = assignment.submissionStats
      const active = stats?.activeStudents ?? 0
      const late = stats?.lateCount ?? 0
      const onTime = Math.max(0, (stats?.submittedCount ?? 0) - late)
      const missing = Math.max(0, active - (stats?.submittedCount ?? 0))
      const rate = Math.round(onTime / active * 100)
      onTimeTotal += onTime
      expectedTotal += active
      return {
        key: String(assignment.id),
        label: dayMonth(new Date(assignment.deadlineAt as string)),
        value: rate,
        tone: TONES[rate >= 80 ? 'ok' : rate >= 50 ? 'warn' : 'bad'],
        details: [assignment.title, course.name, `${onTime}/${active} đúng hạn · ${late} trễ · ${missing} chưa nộp`],
      }
    })
    return { data, overall: expectedTotal > 0 ? Math.round(onTimeTotal / expectedTotal * 100) : null }
  }, [summaries])

  if (loading) return <PanelSkeleton rows={1} tall />
  if (view.data.length === 0) return <PanelEmpty text="Chưa có bài tập nào đã hết hạn nộp." />

  return (
    <>
      <p className="td-chart-summary">
        <b>{view.overall}%</b>
        <span>lượt nộp đúng hạn trên {view.data.length} bài gần nhất</span>
      </p>
      <ColumnChart data={view.data} title="Tỉ lệ nộp đúng hạn theo bài" valueLabel="% đúng hạn" height={190} />
    </>
  )
}
