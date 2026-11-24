import type { AdminEngagement } from '../../types'
import { formatNumber } from '../../utils/format'

const STRONG_PERCENT = 55

interface Props {
  cohorts: AdminEngagement['cohorts']
}

const weekLabel = (key: string) => {
  const [y, m, d] = key.split('-').map(Number)
  return new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit' }).format(new Date(y, m - 1, d))
}

export default function CohortTable({ cohorts }: Props) {
  const weeks = cohorts[0]?.retention.length ?? 0

  return (
    <div className="eg-cohort-scroll">
      <table className="eg-cohort" aria-label="Tỉ lệ học viên còn học theo tuần sau khi đăng ký">
        <thead>
          <tr>
            <th scope="col">Tuần đăng ký</th>
            <th scope="col">Học viên</th>
            {Array.from({ length: weeks }, (_, k) => (
              <th key={k} scope="col" title={k === 0 ? 'Học ngay trong tuần đăng ký' : `Học trong tuần thứ ${k} sau tuần đăng ký`}>
                {k === 0 ? 'Tuần 0' : `+${k}`}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {[...cohorts].reverse().map(cohort => (
            <tr key={cohort.week}>
              <th scope="row">Từ {weekLabel(cohort.week)}</th>
              <td className="eg-cohort-size">{formatNumber(cohort.size)}</td>
              {cohort.retention.map((value, k) => (
                <td key={k} className={`eg-cohort-cell${value === null ? ' is-empty' : value >= STRONG_PERCENT ? ' is-strong' : ''}`}>
                  {value !== null && (
                    <>
                      <i aria-hidden="true" style={{ opacity: Math.max(0.06, value / 100) }} />
                      <span>{value}%</span>
                    </>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
