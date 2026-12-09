import { Archive, BookOpen, Edit3, Eye, Headphones, Send, Trash2 } from 'lucide-react'
import Button from '../common/Button'
import type { SkillExerciseSummary } from '../../skillExerciseTypes'
import SkillExerciseStatusBadge, { exerciseSourceLabels, originLabels, skillLabels } from './SkillExerciseStatusBadge'
import { ContentScopeBadge } from '../common/ContentScopeField'

interface Props {
  exercises: SkillExerciseSummary[]
  loading: boolean
  busyId: number | null
  /** Admin only: publish drafts and archive published exercises. */
  canPublish: boolean
  /** Whether the current user may edit, voice or delete this exercise. */
  canModify: (exercise: SkillExerciseSummary) => boolean
  onView: (exercise: SkillExerciseSummary) => void
  onEdit: (exercise: SkillExerciseSummary) => void
  onAudio: (exercise: SkillExerciseSummary) => void
  onPublish: (exercise: SkillExerciseSummary) => void
  onArchive: (exercise: SkillExerciseSummary) => void
  onDelete: (exercise: SkillExerciseSummary) => void
}

function formatDate(value?: string | null) {
  if (!value) return '—'
  return new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(value))
}

export default function SkillExerciseTable({
  exercises,
  loading,
  busyId,
  canPublish,
  canModify,
  onView,
  onEdit,
  onAudio,
  onPublish,
  onArchive,
  onDelete,
}: Props) {
  return (
    <table className="sm-table se-table">
      <thead>
        <tr>
          <th>Bài luyện</th>
          <th>Kỹ năng</th>
          <th>CEFR</th>
          <th>Chủ đề / Chủ điểm</th>
          <th>Trạng thái</th>
          <th>Nguồn</th>
          <th>Cập nhật</th>
          <th className="se-actions-column">Thao tác</th>
        </tr>
      </thead>
      <tbody>
        {loading ? (
          Array.from({ length: 5 }, (_, index) => (
            <tr key={index} className="cm-skeleton-row">
              <td><span className="cm-sk cm-sk-text" /></td>
              <td><span className="cm-sk cm-sk-badge" /></td>
              <td><span className="cm-sk cm-sk-code" /></td>
              <td><span className="cm-sk cm-sk-text" /></td>
              <td><span className="cm-sk cm-sk-badge" /></td>
              <td><span className="cm-sk cm-sk-text" /></td>
              <td><span className="cm-sk cm-sk-date" /></td>
              <td><span className="cm-sk cm-sk-actions" /></td>
            </tr>
          ))
        ) : exercises.length === 0 ? (
          <tr>
            <td colSpan={8}>
              <div className="sm-empty">
                <BookOpen size={32} />
                <strong>Chưa có bài luyện phù hợp bộ lọc</strong>
                <span>Thử thay đổi từ khóa hoặc bộ lọc kỹ năng, trình độ CEFR.</span>
              </div>
            </td>
          </tr>
        ) : (
          exercises.map(exercise => {
            const busy = busyId === exercise.id
            return (
              <tr key={exercise.id}>
                <td>
                  <button type="button" className="se-title-link" onClick={() => onView(exercise)}>
                    {exercise.title}<ContentScopeBadge scope={exercise.contentScope} />
                  </button>
                  <div className="se-row-meta">
                    v{exercise.version} · {exercise.estimatedMinutes} phút · #{exercise.id}
                  </div>
                </td>
                <td>
                  <span className="se-skill-tag">{skillLabels[exercise.skill]}</span>
                </td>
                <td>
                  <span className="se-cefr">{exercise.cefrLevel}</span>
                </td>
                <td>{exercise.topicName || exercise.grammarPointCode || '—'}</td>
                <td>
                  <SkillExerciseStatusBadge status={exercise.status} />
                </td>
                <td>
                  {originLabels[exercise.origin]}
                  {exercise.sourceCode && exerciseSourceLabels[exercise.sourceCode] && (
                    <div className="se-row-meta">{exerciseSourceLabels[exercise.sourceCode]}</div>
                  )}
                </td>
                <td>{formatDate(exercise.updatedAt)}</td>
                <td>
                  <div className="se-row-actions">
                    <Button
                      size="icon"
                      variant="ghost"
                      title="Xem trước"
                      aria-label="Xem trước"
                      onClick={() => onView(exercise)}
                      icon={<Eye size={16} />}
                    />
                    {exercise.status !== 'ARCHIVED' && canModify(exercise) && (
                      <Button
                        size="icon"
                        variant="ghost"
                        title={exercise.status === 'PUBLISHED' ? 'Tạo phiên bản mới' : 'Sửa'}
                        aria-label="Sửa bài"
                        onClick={() => onEdit(exercise)}
                        icon={<Edit3 size={16} />}
                      />
                    )}
                    {exercise.status === 'DRAFT' && exercise.skill === 'LISTENING' && canModify(exercise) && (
                      <Button
                        size="icon"
                        variant="ghost"
                        title="Sinh audio"
                        aria-label="Sinh audio"
                        loading={busy}
                        onClick={() => onAudio(exercise)}
                        icon={<Headphones size={16} />}
                      />
                    )}
                    {exercise.status === 'DRAFT' && canPublish && (
                      <Button
                        size="icon"
                        variant="ghost"
                        title="Xuất bản"
                        aria-label="Xuất bản"
                        disabled={busy}
                        onClick={() => onPublish(exercise)}
                        icon={<Send size={16} />}
                      />
                    )}
                    {exercise.status === 'PUBLISHED' && canPublish && (
                      <Button
                        size="icon"
                        variant="ghost"
                        title="Ẩn bài"
                        aria-label="Ẩn bài"
                        disabled={busy}
                        onClick={() => onArchive(exercise)}
                        icon={<Archive size={16} />}
                      />
                    )}
                    {exercise.status === 'DRAFT' && canModify(exercise) && (
                      <Button
                        size="icon"
                        variant="ghost"
                        title="Xóa bản nháp"
                        aria-label="Xóa bản nháp"
                        disabled={busy}
                        onClick={() => onDelete(exercise)}
                        icon={<Trash2 size={16} />}
                      />
                    )}
                  </div>
                </td>
              </tr>
            )
          })
        )}
      </tbody>
    </table>
  )
}

