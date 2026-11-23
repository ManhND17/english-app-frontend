import type { FinalResult } from '../../services/teacherDashboardInsightsService'
import type { CefrLevel } from '../../types'
import { dayMonth, initials } from '../../utils/teacherOverview'
import PanelEmpty from './PanelEmpty'
import PanelSkeleton from './PanelSkeleton'

interface Props {
  results: FinalResult[]
  loading: boolean
  onOpen: (result: FinalResult) => void
}

const CEFR_ORDER: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']

/** The latest final assessments: the level a student had when they joined and the one they reached. */
export default function FinalResultsPanel({ results, loading, onOpen }: Props) {
  if (loading) return <PanelSkeleton rows={4} />
  if (results.length === 0) return <PanelEmpty text="Chưa có học viên nào làm bài kiểm tra cuối khóa." />

  const compared = results.filter(result => !result.skipped && result.status === 'READY' && result.cefrBefore)
  const improved = compared.filter(result => CEFR_ORDER.indexOf(result.cefrAfter) > CEFR_ORDER.indexOf(result.cefrBefore as CefrLevel)).length

  return (
    <>
      {compared.length > 0 && <p className="td-footnote"><b>{improved}/{compared.length}</b> học viên lên trình độ so với đầu khóa</p>}
      <ul className="ov-list">
        {results.map(result => {
          const up = result.cefrBefore !== null && CEFR_ORDER.indexOf(result.cefrAfter) > CEFR_ORDER.indexOf(result.cefrBefore)
          return (
            <li key={result.assessmentId}>
              <button type="button" className="ov-row" onClick={() => onOpen(result)}>
                <span className="td-avatar" aria-hidden="true">{initials(result.fullName)}</span>
                <span className="ov-row-main">
                  <strong>{result.fullName}</strong>
                  <small>{result.courseName} · {dayMonth(new Date(result.completedAt))}</small>
                </span>
                {result.skipped ? <span className="ov-chip ov-chip--gray">Bỏ qua</span>
                  : result.status === 'PENDING' ? <span className="ov-chip ov-chip--amber">Đang chấm</span>
                  : (
                    <span className="to-cefr">
                      <b>{result.cefrBefore ?? '?'}</b>→<b className={up ? 'to-cefr--up' : undefined}>{result.cefrAfter}</b>
                    </span>
                  )}
              </button>
            </li>
          )
        })}
      </ul>
    </>
  )
}
