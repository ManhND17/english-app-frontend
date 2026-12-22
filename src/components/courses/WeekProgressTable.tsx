import { ACTIVITY_META } from './weeklyPlanDisplay'
import type { CourseWeekActivity, CourseWeekProgress } from '../../types'

interface Props {
  progress: CourseWeekProgress | null
  activities: CourseWeekActivity[]
}

type ProgressItem = CourseWeekProgress['studentProgressList'][number]['activities'][number]

function ResultCell({ item }: Readonly<{ item: ProgressItem }>) {
  if (!item.submitted) return <span className="cw-result">Chưa nộp</span>
  return (
    <span className={`cw-result ${item.late ? 'cw-result--late' : 'cw-result--done'}`}>
      {item.score ?? 'Đã nộp'}{item.late && ' · Trễ'}
    </span>
  )
}

export default function WeekProgressTable({ progress, activities }: Readonly<Props>) {
  if (!progress) return <p className="cm-muted">Đang tải tiến độ…</p>
  if (progress.studentProgressList.length === 0) return <p className="cm-muted">Khóa học chưa có học viên.</p>

  // Live sessions and materials have no submission, so counting them would keep everyone below 100%.
  const hasAssignment = (item: ProgressItem) => item.assignmentId != null
  const columns = progress.studentProgressList[0].activities.filter(hasAssignment)
  if (columns.length === 0) return <p className="cm-muted">Tuần này chưa có bài tập nào được giao.</p>

  const typeOf = new Map(activities.map(activity => [activity.id, activity.activityType]))

  return (
    <div className="cw-progress scroll-area scroll-area--horizontal">
      <table>
        <thead>
          <tr>
            <th scope="col">Học viên</th>
            <th scope="col">Hoàn thành</th>
            {columns.map(column => {
              const type = typeOf.get(column.activityId)
              return (
                <th key={column.activityId} scope="col" title={column.activityTitle}>
                  <span className="cw-progress-title">
                    {type && <i aria-hidden="true">{ACTIVITY_META[type].icon}</i>}
                    <span>{column.activityTitle}</span>
                  </span>
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody>
          {progress.studentProgressList.map(student => {
            const items = student.activities.filter(hasAssignment)
            const done = items.filter(item => item.submitted).length
            return (
              <tr key={student.studentId}>
                <th scope="row">
                  <b>{student.studentName}</b>
                  <small>{student.studentEmail}</small>
                </th>
                <td>
                  <span className={`cw-done${done === items.length ? ' is-full' : ''}`}>
                    <b>{done}/{items.length}</b>
                    <span className="cw-done-track"><i style={{ width: `${(done / items.length) * 100}%` }} /></span>
                  </span>
                </td>
                {items.map(item => <td key={item.activityId}><ResultCell item={item} /></td>)}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
