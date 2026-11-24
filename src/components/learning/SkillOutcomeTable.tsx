import type { AdminLearning } from '../../types'
import { formatNumber } from '../../utils/format'
import { SKILL_LABEL } from './learningLabels'

interface Props {
  skills: AdminLearning['skills']
}

const score = (value: number | null) => (value === null ? '—' : String(value))

export default function SkillOutcomeTable({ skills }: Props) {
  return (
    <div className="lo-table-scroll">
      <table className="lo-table">
        <thead>
          <tr>
            <th scope="col">Kỹ năng</th>
            <th scope="col">Lượt học</th>
            <th scope="col">Học viên</th>
            <th scope="col" title="Điểm trung bình các lượt có chấm điểm trong khoảng (0–100)">Điểm TB</th>
            <th scope="col" title="Mức thành thạo trung bình hiện tại (0–100)">Thành thạo</th>
            <th scope="col" title="Số học viên có xu hướng tăng / giảm">Xu hướng</th>
          </tr>
        </thead>
        <tbody>
          {skills.map(row => (
            <tr key={row.skill}>
              <th scope="row">{SKILL_LABEL[row.skill]}</th>
              <td>{formatNumber(row.events)}</td>
              <td>{formatNumber(row.learners)}</td>
              <td>{score(row.averageScore)}</td>
              <td>
                {row.averageMastery === null ? '—' : (
                  <span className="lo-mastery">
                    <span className="ov-meter"><i style={{ width: `${row.averageMastery}%` }} /></span>
                    <b>{row.averageMastery}</b>
                  </span>
                )}
              </td>
              <td className="lo-trend">
                <span className="lo-up">↑ {formatNumber(row.improving)}</span>
                <span className="lo-down">↓ {formatNumber(row.declining)}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
