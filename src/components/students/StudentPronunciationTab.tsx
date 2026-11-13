import { useCallback, useEffect, useState } from 'react'
import { History, Volume2 } from 'lucide-react'
import Pagination from '../common/Pagination'
import ScrollArea from '../common/ScrollArea'
import { studentLearningService } from '../../services/studentLearningService'
import type { PageResponse, StudentPronunciation, StudentPronunciationPractice } from '../../types'
import { formatDate, formatDateTime } from '../../utils/format'
import { usePagination } from '../../hooks/usePagination'

const TYPE_LABELS: Record<string, string> = {
  VOWEL_MONO: 'Nguyên âm đơn',
  VOWEL_DIPH: 'Nguyên âm đôi',
  CONSONANT: 'Phụ âm',
}
/** Score band: below 60 needs work, 60–79 fair, 80+ good. */
const band = (score?: number | null) => score == null ? 'none' : score < 60 ? 'low' : score < 80 ? 'mid' : 'high'
const value = (score?: number | null) => score == null ? '—' : String(Math.round(score))

/** IPA practice of the student: totals, each phoneme practised (weakest first) and every attempt. */
export default function StudentPronunciationTab({ studentId }: { studentId: number }) {
  const [summary, setSummary] = useState<StudentPronunciation | null>(null)
  const [summaryError, setSummaryError] = useState('')
  const [phonemeId, setPhonemeId] = useState<number | ''>('')
  const { page, size, setPage, setSize } = usePagination({ defaultSize: 20 })
  const [practices, setPractices] = useState<PageResponse<StudentPronunciationPractice> | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    studentLearningService.pronunciation(studentId)
      .then(result => { if (!cancelled) setSummary(result) })
      .catch(err => { if (!cancelled) setSummaryError(err instanceof Error ? err.message : 'Không tải được số liệu phát âm.') })
    return () => { cancelled = true }
  }, [studentId])

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setPractices(await studentLearningService.pronunciationPractices(studentId, { phonemeId: phonemeId || undefined, page, size }))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không tải được lịch sử luyện phát âm.')
    } finally {
      setLoading(false)
    }
  }, [studentId, phonemeId, page, size])

  useEffect(() => { void load() }, [load])

  const selected = summary?.phonemes.find(item => item.phonemeId === phonemeId)

  return (
    <div className="sd-tab-body">
      {summaryError && <p className="sm-muted">{summaryError}</p>}
      {summary && (
        <>
          <section className="sd-stats sd-stats--four" aria-label="Tổng quan phát âm">
            <div className="sd-stat">
              <span className="sd-stat-label">Lần luyện</span>
              <strong className="sd-stat-value">{summary.practiceCount}<small>lần</small></strong>
              <span className="sd-stat-sub">Luyện âm IPA qua từ ví dụ</span>
            </div>
            <div className="sd-stat">
              <span className="sd-stat-label">Điểm trung bình</span>
              <strong className={`sd-stat-value sd-score--${band(summary.averageScore)}`}>{value(summary.averageScore)}<small>/100</small></strong>
              <span className="sd-stat-sub">Do Azure chấm từng lần đọc</span>
            </div>
            <div className="sd-stat">
              <span className="sd-stat-label">Âm đã luyện</span>
              <strong className="sd-stat-value">{summary.phonemesPracticed}<small>/{summary.phonemesTotal} âm</small></strong>
              <span className="sd-stat-sub">{summary.phonemesTotal > 0 ? `${Math.round(summary.phonemesPracticed / summary.phonemesTotal * 100)}% bảng IPA` : '—'}</span>
            </div>
            <div className="sd-stat">
              <span className="sd-stat-label">Luyện gần nhất</span>
              <strong className="sd-stat-value sd-stat-value--date">{summary.lastPracticedAt ? formatDate(summary.lastPracticedAt) : '—'}</strong>
              <span className="sd-stat-sub">{summary.lastPracticedAt ? `lúc ${summary.lastPracticedAt.slice(11, 16)}` : 'Chưa luyện lần nào'}</span>
            </div>
          </section>

          <section className="cc-form-card sd-card">
            <div className="sd-card-head">
              <h2 className="cm-section-title"><Volume2 size={17} /> Các âm đã luyện <span className="sd-count">{summary.phonemes.length} âm</span></h2>
            </div>
            {summary.phonemes.length === 0 ? <p className="sm-muted">Học viên chưa luyện âm nào.</p> : (
              <ul className="sd-phoneme-grid">
                {summary.phonemes.map(item => (
                  <li key={item.phonemeId}>
                    <button type="button"
                      className={`sd-phoneme sd-phoneme--${band(item.averageScore)}${phonemeId === item.phonemeId ? ' sd-phoneme--selected' : ''}`}
                      onClick={() => { setPhonemeId(current => current === item.phonemeId ? '' : item.phonemeId); setPage(0) }}>
                      <div className="sd-phoneme-top">
                        <span className="sd-phoneme-symbol">/{item.symbol}/</span>
                        <strong className="sd-phoneme-score">{value(item.averageScore)}</strong>
                      </div>
                      <span className="sd-phoneme-name">{item.nameVi || TYPE_LABELS[item.type] || ''}</span>
                      <div className="sm-progress-track"><i style={{ width: `${Math.min(100, item.averageScore ?? 0)}%` }} /></div>
                      <span className="sd-phoneme-meta">
                        {item.practiceCount} lần · cao nhất {item.bestScore ?? '—'}
                        {item.commonVietnameseError && <em>Hay sai</em>}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}

      <section className="cc-form-card sd-card sd-card--flush">
        <div className="sd-card-head sd-card-head--padded">
          <h2 className="cm-section-title"><History size={17} /> Lịch sử luyện {selected ? <span className="sd-phoneme-filter">/{selected.symbol}/</span> : ''}
            {practices && <span className="sd-count">{practices.totalElements} lần</span>}</h2>
          {selected && <button type="button" className="cm-link-button" onClick={() => { setPhonemeId(''); setPage(0) }}>Xem tất cả âm</button>}
        </div>
        <ScrollArea direction="horizontal" className="sm-table-wrap">
          <table className="sm-table sm-student-table">
            <thead>
              <tr>
                <th>Thời gian</th>
                <th>Từ</th>
                <th>Âm</th>
                <th>Tổng</th>
                <th>Trôi chảy</th>
                <th>Đầy đủ</th>
                <th>Trọng âm</th>
              </tr>
            </thead>
            <tbody>
              {loading && !practices ? (
                <tr><td colSpan={7}><span className="cm-muted">Đang tải…</span></td></tr>
              ) : error ? (
                <tr><td colSpan={7}><span className="cm-muted">{error}</span></td></tr>
              ) : !practices || practices.content.length === 0 ? (
                <tr><td colSpan={7}><div className="sm-empty"><Volume2 size={28} /><strong>Chưa có lần luyện nào</strong></div></td></tr>
              ) : practices.content.map(item => (
                <tr key={item.id} className="sm-row">
                  <td className="sm-student-date">{formatDateTime(item.practicedAt)}</td>
                  <td>
                    <div className="sd-assignment-cell">
                      <strong>{item.word} <span className="sd-ipa">{item.ipaTranscription}</span></strong>
                      {item.meaningVi && <span>{item.meaningVi}</span>}
                    </div>
                  </td>
                  <td className="sd-ipa">/{item.phonemeSymbol}/</td>
                  <td><strong className={`sd-score sd-score--${band(item.overallScore)}`}>{value(item.overallScore)}</strong></td>
                  <td className="sm-student-date">{value(item.fluencyScore)}</td>
                  <td className="sm-student-date">{value(item.completenessScore)}</td>
                  <td>{item.stressCorrect == null ? <span className="cm-muted">—</span>
                    : <span className={item.stressCorrect ? 'sm-delta--up' : 'sm-delta--down'}>{item.stressCorrect ? 'Đúng' : 'Chưa đúng'}</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollArea>
        {practices && practices.totalElements > 0 && (
          <Pagination page={page} totalPages={practices.totalPages} totalElements={practices.totalElements} itemName="lần luyện"
            loading={loading} size={size} onPageChange={setPage} onSizeChange={setSize} />
        )}
      </section>
    </div>
  )
}
