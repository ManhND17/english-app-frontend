import { useCallback, useEffect, useState } from 'react'
import { AlertTriangle, BookOpen, Layers, ListFilter, Tags } from 'lucide-react'
import Pagination from '../common/Pagination'
import ScrollArea from '../common/ScrollArea'
import { studentLearningService } from '../../services/studentLearningService'
import type { LearningStatus, PageResponse, StudentVocabulary, StudentWord } from '../../types'
import { formatDate } from '../../utils/format'
import { usePagination } from '../../hooks/usePagination'

const STATUSES: { value: LearningStatus; label: string }[] = [
  { value: 'NEW', label: 'Mới' },
  { value: 'LEARNING', label: 'Đang học' },
  { value: 'REVIEWING', label: 'Đang ôn' },
  { value: 'MASTERED', label: 'Đã thuộc' },
]
const statusLabel = (status: string) => STATUSES.find(item => item.value === status)?.label ?? status
const percent = (done: number, total: number) => total > 0 ? Math.round(done / total * 100) : 0

/** Vocabulary of the student: words by status, topics played, words answered wrong, and every word page by page. */
export default function StudentVocabularyTab({ studentId }: { studentId: number }) {
  const [summary, setSummary] = useState<StudentVocabulary | null>(null)
  const [summaryError, setSummaryError] = useState('')
  const [status, setStatus] = useState<LearningStatus | ''>('')
  const [topicId, setTopicId] = useState<number | ''>('')
  const { page, size, setPage, setSize } = usePagination({ defaultSize: 20 })
  const [words, setWords] = useState<PageResponse<StudentWord> | null>(null)
  const [loadingWords, setLoadingWords] = useState(true)
  const [wordsError, setWordsError] = useState('')

  useEffect(() => {
    let cancelled = false
    studentLearningService.vocabulary(studentId)
      .then(result => { if (!cancelled) setSummary(result) })
      .catch(err => { if (!cancelled) setSummaryError(err instanceof Error ? err.message : 'Không tải được số liệu từ vựng.') })
    return () => { cancelled = true }
  }, [studentId])

  const loadWords = useCallback(async () => {
    setLoadingWords(true)
    setWordsError('')
    try {
      setWords(await studentLearningService.words(studentId, {
        status: status || undefined, topicId: topicId || undefined, page, size,
      }))
    } catch (err) {
      setWordsError(err instanceof Error ? err.message : 'Không tải được danh sách từ.')
    } finally {
      setLoadingWords(false)
    }
  }, [studentId, status, topicId, page, size])

  useEffect(() => { void loadWords() }, [loadWords])

  return (
    <div className="sd-tab-body">
      {summaryError && <p className="sm-muted">{summaryError}</p>}
      {summary && (
        <>
          <section className="sd-stats sd-stats--five" aria-label="Từ vựng theo trạng thái">
            <div className="sd-stat">
              <span className="sd-stat-label">Từ đã học</span>
              <strong className="sd-stat-value">{summary.totalWords}<small>từ</small></strong>
              <span className="sd-stat-sub">{summary.dueForReview > 0 ? `${summary.dueForReview} từ đến hạn ôn` : 'Không có từ đến hạn ôn'}</span>
            </div>
            {STATUSES.map(item => (
              <button key={item.value} type="button"
                className={`sd-stat sd-stat--button${status === item.value ? ' sd-stat--selected' : ''}`}
                title={`Lọc danh sách: ${item.label}`}
                onClick={() => { setStatus(current => current === item.value ? '' : item.value); setPage(0) }}>
                <span className="sd-stat-label">{item.label}</span>
                <strong className="sd-stat-value">{summary.statusCounts[item.value] ?? 0}<small>từ</small></strong>
                <span className="sd-stat-sub">{percent(summary.statusCounts[item.value] ?? 0, summary.totalWords)}% số từ đã học</span>
              </button>
            ))}
          </section>

          <div className="sd-two-col">
            <section className="cc-form-card sd-card">
              <div className="sd-card-head">
                <h2 className="cm-section-title"><Tags size={17} /> Chủ đề đã chơi <span className="sd-count">{summary.topics.length} chủ đề</span></h2>
              </div>
              {summary.topics.length === 0 ? <p className="sm-muted">Học viên chưa chơi mini-game chủ đề nào.</p> : (
                <ul className="sd-topic-list">
                  {summary.topics.map(topic => (
                    <li key={topic.topicId}>
                      <button type="button" className={`sd-topic${topicId === topic.topicId ? ' sd-topic--selected' : ''}`}
                        title="Xem các từ của chủ đề này"
                        onClick={() => { setTopicId(current => current === topic.topicId ? '' : topic.topicId); setPage(0) }}>
                        <span className="sd-topic-name">{topic.nameVi}<small>{topic.nameEn}</small></span>
                        <div className="sm-progress">
                          <div className="sm-progress-track"><i style={{ width: `${percent(topic.done, topic.total)}%` }} /></div>
                          <span>{topic.done}/{topic.total}</span>
                        </div>
                        <span className="sd-topic-meta">
                          {topic.averageScore != null ? `TB ${Math.round(topic.averageScore)}/100` : '—'} · {topic.mastered} thuộc
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="cc-form-card sd-card">
              <div className="sd-card-head">
                <h2 className="cm-section-title"><AlertTriangle size={17} /> Từ hay sai <span className="sd-count">{summary.frequentlyWrongWords.length} từ</span></h2>
              </div>
              {summary.frequentlyWrongWords.length === 0 ? <p className="sm-muted">Chưa có từ nào trả lời sai.</p> : (
                <ol className="sd-wrong-list">
                  {summary.frequentlyWrongWords.map((word, index) => (
                    <li key={word.vocabularyId}>
                      <span className="sd-wrong-rank">{index + 1}</span>
                      <strong>{word.word}</strong>
                      <span className="sd-wrong-count">{word.wrongAnswers} lần sai</span>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </div>
        </>
      )}

      <section className="cc-form-card sd-card sd-card--flush">
        <div className="sd-card-head sd-card-head--padded">
          <h2 className="cm-section-title"><Layers size={17} /> Danh sách từ {words && <span className="sd-count">{words.totalElements} từ</span>}</h2>
          <div className="sd-filters">
            <ListFilter size={15} aria-hidden="true" />
            <select className="cm-select" value={status} aria-label="Lọc theo trạng thái"
              onChange={event => { setStatus(event.target.value as LearningStatus | ''); setPage(0) }}>
              <option value="">Mọi trạng thái</option>
              {STATUSES.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
            <select className="cm-select" value={topicId} aria-label="Lọc theo chủ đề"
              onChange={event => { setTopicId(event.target.value ? Number(event.target.value) : ''); setPage(0) }}>
              <option value="">Mọi chủ đề</option>
              {summary?.topics.map(topic => <option key={topic.topicId} value={topic.topicId}>{topic.nameVi}</option>)}
            </select>
          </div>
        </div>
        <ScrollArea direction="horizontal" className="sm-table-wrap">
          <table className="sm-table sm-student-table">
            <thead>
              <tr>
                <th>Từ</th>
                <th>Chủ đề</th>
                <th className="sm-col-status">Trạng thái</th>
                <th>Đúng / sai</th>
                <th>Luyện gần nhất</th>
                <th>Ôn tiếp</th>
              </tr>
            </thead>
            <tbody>
              {loadingWords && !words ? (
                <tr><td colSpan={6}><span className="cm-muted">Đang tải danh sách từ…</span></td></tr>
              ) : wordsError ? (
                <tr><td colSpan={6}><span className="cm-muted">{wordsError}</span></td></tr>
              ) : !words || words.content.length === 0 ? (
                <tr><td colSpan={6}><div className="sm-empty"><BookOpen size={28} /><strong>Không có từ nào</strong><span>{status || topicId ? 'Thử bỏ bớt bộ lọc.' : 'Học viên chưa học từ nào.'}</span></div></td></tr>
              ) : words.content.map(word => (
                <tr key={word.vocabularyId} className="sm-row">
                  <td>
                    <div className="sd-assignment-cell">
                      <strong>{word.word}</strong>
                      {word.definitionVi && <span title={word.definitionVi}>{word.definitionVi}</span>}
                    </div>
                  </td>
                  <td className="sm-student-date">{word.topicName ?? '—'}</td>
                  <td><span className={`sd-word-status sd-word-status--${word.status.toLowerCase()}`}>{statusLabel(word.status)}</span></td>
                  <td className="sm-student-date">
                    <span className="sm-delta--up">{word.correctCount ?? 0}</span> / <span className="sm-delta--down">{word.incorrectCount ?? 0}</span>
                  </td>
                  <td className="sm-student-date">{formatDate(word.lastPracticedAt)}</td>
                  <td className="sm-student-date">{word.status === 'MASTERED' ? '—' : formatDate(word.nextReviewAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollArea>
        {words && words.totalElements > 0 && (
          <Pagination page={page} totalPages={words.totalPages} totalElements={words.totalElements} itemName="từ"
            loading={loadingWords} size={size} onPageChange={setPage} onSizeChange={setSize} />
        )}
      </section>
    </div>
  )
}
