import { useEffect, useState } from 'react'
import { ArrowDownRight, ArrowRight, ArrowUpRight, Award, Sparkles } from 'lucide-react'
import { courseService } from '../../services/courseService'
import type { FinalAssessment } from '../../types'
import { formatDate, formatNumber } from '../../utils/format'
import { skillLabel } from './StudentProgressCards'

const RULE_LABELS: Record<string, string> = {
  LEVEL_UP: 'Lên bậc',
  HOLD: 'Giữ bậc, tập trung điểm yếu',
  REVIEW: 'Ôn lại ở bậc hiện tại',
}

/**
 * "Đánh giá cuối khóa" on the student page: the end-of-roadmap reports, newest first, one at a time.
 * Hidden when the student has none.
 */
export default function FinalAssessmentCard({ studentId }: { studentId: number }) {
  const [reports, setReports] = useState<FinalAssessment[] | null>(null)
  const [error, setError] = useState('')
  const [selectedId, setSelectedId] = useState<number | null>(null)

  useEffect(() => {
    let cancelled = false
    courseService.getStudentFinalAssessments(studentId)
      .then(result => { if (!cancelled) setReports(result) })
      .catch(err => { if (!cancelled) setError(err instanceof Error ? err.message : 'Không tải được báo cáo cuối khóa.') })
    return () => { cancelled = true }
  }, [studentId])

  if (error) return <section className="cc-form-card sd-card"><p className="sm-muted">{error}</p></section>
  if (!reports || reports.length === 0) return null

  const report = reports.find(item => item.id === selectedId) ?? reports[0]
  const feedbackFor = (skill: string, side: 'strengths' | 'weaknesses') =>
    report.feedback?.[side].find(entry => entry.skill === skill)

  return (
    <section className="cc-form-card sd-card fa-card">
      <div className="sd-card-head">
        <h2 className="cm-section-title"><Award size={17} /> Đánh giá cuối khóa
          <span className="sd-count">Lộ trình v{report.roadmapVersion}</span>
          <span className="sd-count">{formatDate(report.completedAt)}</span></h2>
        {reports.length > 1 && (
          <select className="fa-select" aria-label="Chọn báo cáo" value={report.id}
            onChange={event => setSelectedId(Number(event.target.value))}>
            {reports.map(item => <option key={item.id} value={item.id}>Lộ trình v{item.roadmapVersion} · {formatDate(item.completedAt)}</option>)}
          </select>
        )}
      </div>

      {report.skipped ? (
        <p className="sm-muted">Học viên đã bỏ qua bài kiểm tra cuối khóa. Trình độ hiện tại: <b>{report.cefrAfter}</b>.</p>
      ) : (
        <>
          <div className="fa-overall">
            <div className="fa-cefr">
              {report.cefrBefore ? <><span>{report.cefrBefore}</span><ArrowRight size={18} /></> : null}
              <strong>{report.cefrAfter}</strong>
            </div>
            <dl className="fa-overview">
              <div><dt>Thời gian</dt><dd>{report.overview.weeks} tuần</dd></div>
              <div><dt>Phút học</dt><dd>{formatNumber(report.overview.studyMinutes)}</dd></div>
              <div><dt>Ngày có học</dt><dd>{report.overview.activeDays}</dd></div>
              <div><dt>Hoạt động</dt><dd>{formatNumber(report.overview.activities)}</dd></div>
            </dl>
          </div>
          {report.placementSkipped && <p className="sm-muted">Học viên đã bỏ qua bài đầu vào nên không có số liệu trước khóa để so sánh.</p>}

          <table className="sm-table fa-table">
            <thead>
              <tr><th>Kỹ năng</th><th>Trước</th><th>Sau</th><th>Luyện tập</th></tr>
            </thead>
            <tbody>
              {report.skills.map(item => {
                const gain = item.levelGain ?? 0
                return (
                  <tr key={item.skill} className={item.inTest ? undefined : 'fa-row--practice'}>
                    <td>{skillLabel(item.skill)}{!item.inTest && <small> (không có trong bài kiểm tra)</small>}</td>
                    <td>{item.cefrBefore ?? '—'}{item.scoreBefore != null && <small> · {item.scoreBefore}</small>}</td>
                    <td className="fa-after">
                      {item.cefrAfter ?? '—'}{item.scoreAfter != null && <small> · {item.scoreAfter}</small>}
                      {item.levelGain != null && (gain > 0 ? <ArrowUpRight size={14} className="fa-up" />
                        : gain < 0 ? <ArrowDownRight size={14} className="fa-down" /> : null)}
                    </td>
                    <td>{item.practiceScore != null ? `${item.practiceScore} điểm` : '—'} · {item.evidence} lượt
                      {item.lowEvidence && <small className="fa-low"> · ít dữ liệu</small>}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>

          {report.status === 'PENDING' ? (
            <p className="sm-muted">Đang viết nhận xét…</p>
          ) : (
            <>
              {report.feedback?.summary && (
                <p className="fa-summary">{report.feedback.summary}
                  {report.feedbackSource === 'AI' && <span className="fa-source"><Sparkles size={12} /> AI</span>}</p>
              )}
              <div className="fa-columns">
                <div>
                  <h3 className="fa-subtitle fa-subtitle--good">Điểm mạnh</h3>
                  {report.strengths.length === 0 ? <p className="sm-muted">—</p> : (
                    <ul className="fa-list">
                      {report.strengths.map(skill => (
                        <li key={skill}><b>{skillLabel(skill)}</b>{feedbackFor(skill, 'strengths') && <>: {feedbackFor(skill, 'strengths')?.text}</>}</li>
                      ))}
                    </ul>
                  )}
                </div>
                <div>
                  <h3 className="fa-subtitle fa-subtitle--weak">Cần cải thiện</h3>
                  {report.weaknesses.length === 0 ? <p className="sm-muted">—</p> : (
                    <ul className="fa-list">
                      {report.weaknesses.map(skill => {
                        const entry = report.feedback?.weaknesses.find(item => item.skill === skill)
                        return (
                          <li key={skill}><b>{skillLabel(skill)}</b>{entry && <>: {entry.text}</>}
                            {entry?.advice && <span className="fa-advice">{entry.advice}</span>}</li>
                        )
                      })}
                    </ul>
                  )}
                </div>
              </div>
            </>
          )}
        </>
      )}

      {report.recommendation?.targetCefr && (
        <p className="fa-next">
          <b>Gợi ý lộ trình tiếp theo:</b> {RULE_LABELS[report.recommendation.rule ?? ''] ?? ''} · mục tiêu {report.recommendation.targetCefr}
          {report.recommendation.focusSkills && report.recommendation.focusSkills.length > 0
            && <> · tập trung {report.recommendation.focusSkills.map(skillLabel).join(', ')}</>}
          {report.nextRoadmapVersion && <> · đã tạo lộ trình v{report.nextRoadmapVersion}</>}
        </p>
      )}
    </section>
  )
}
