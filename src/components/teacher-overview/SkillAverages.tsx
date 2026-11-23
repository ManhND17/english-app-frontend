import type { SkillSummary } from '../../services/teacherDashboardInsightsService'
import { moduleTypeLabels } from '../../utils/assignment'
import PanelEmpty from './PanelEmpty'
import PanelSkeleton from './PanelSkeleton'

interface Props {
  skills: SkillSummary[]
  loading: boolean
}

/** Average graded score per kind of assignment, weakest first so the skill to work on is on top. */
export default function SkillAverages({ skills, loading }: Props) {
  if (loading) return <PanelSkeleton rows={4} />
  const scored = skills.filter(skill => skill.averageScore !== null).sort((a, b) => (a.averageScore ?? 0) - (b.averageScore ?? 0))
  const empty = skills.filter(skill => skill.averageScore === null).map(skill => moduleTypeLabels[skill.moduleType])
  if (scored.length === 0) return <PanelEmpty text="Chưa có bài nào được chấm trong 30 ngày." />

  return (
    <>
      <ul className="td-skills">
        {scored.map(skill => {
          const delta = skill.previousAverage === null ? null : (skill.averageScore ?? 0) - skill.previousAverage
          return (
            <li key={skill.moduleType} title={`${skill.attempts} lượt chấm${skill.previousAverage !== null ? ` · 30 ngày trước: ${skill.previousAverage}` : ''}`}>
              <span className="td-skill-main">
                <strong>{moduleTypeLabels[skill.moduleType]}</strong>
                <span className="ov-meter"><i style={{ width: `${skill.averageScore}%` }} /></span>
              </span>
              <b>{skill.averageScore}</b>
              <small className={`tov-delta ${delta === null || delta === 0 ? '' : delta > 0 ? 'td-up' : 'td-down'}`}>
                {delta === null ? 'mới' : delta === 0 ? '±0' : `${delta > 0 ? '▲' : '▼'}${Math.abs(delta)}`}
              </small>
            </li>
          )
        })}
      </ul>
      {empty.length > 0 && <p className="td-footnote">{empty.join(', ')}: chưa có dữ liệu</p>}
    </>
  )
}
