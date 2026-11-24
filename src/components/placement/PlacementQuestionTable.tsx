import React from 'react'
import {
  AlertTriangle,
  BookOpen,
  Check,
  Clock,
  Edit3,
  Eye,
  FileText,
  Headphones,
  HelpCircle,
  type LucideIcon,
  Mic,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  SpellCheck,
  Trash2,
  Volume2,
} from 'lucide-react'
import Button from '../common/Button'
import Pagination from '../common/Pagination'
import ScrollArea from '../common/ScrollArea'
import type { AdminPlacementQuestion, CefrLevel, PlacementQuestionType, QuestionSkill } from '../../types'

interface ParsedQuestionContent {
  question?: string
  word?: string
  passage?: string
  transcript?: string
  audioUrl?: string
  ipaTranscription?: string
  assessmentFocus?: string
  options?: string[]
}

interface PlacementQuestionTableProps {
  questions: AdminPlacementQuestion[]
  loading: boolean
  page: number
  size: number
  totalPages: number
  totalElements: number
  selectedLevel: CefrLevel | ''
  selectedSkill: QuestionSkill | ''
  selectedStatus: '' | 'true' | 'false'
  keyword: string
  togglingId: number | null
  canManage?: boolean
  activeAudioUrl: string | null
  statsLoading?: boolean
  onPageChange: (newPage: number) => void
  onSizeChange: (newSize: number) => void
  onLevelChange: (level: CefrLevel | '') => void
  onSkillChange: (skill: QuestionSkill | '') => void
  onStatusChange: (status: '' | 'true' | 'false') => void
  onKeywordChange: (keyword: string) => void
  onResetFilters: () => void
  onToggleAudio: (url?: string | null) => void
  onToggleActive: (question: AdminPlacementQuestion) => void
  onPreview: (question: AdminPlacementQuestion) => void
  onEdit: (question: AdminPlacementQuestion) => void
  onDelete: (question: AdminPlacementQuestion) => void
  onOpenCreate: () => void
  onRefresh?: () => void
}

const CEFR_LEVELS: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']

const SKILLS: { key: QuestionSkill; label: string; icon: LucideIcon }[] = [
  { key: 'VOCABULARY', label: 'Từ vựng', icon: SpellCheck },
  { key: 'GRAMMAR', label: 'Ngữ pháp', icon: BookOpen },
  { key: 'READING', label: 'Đọc hiểu', icon: FileText },
  { key: 'LISTENING', label: 'Nghe hiểu', icon: Headphones },
  { key: 'PRONUNCIATION', label: 'Phát âm', icon: Mic },
]

function parseContentJson(jsonStr: string): ParsedQuestionContent {
  try {
    const parsed: unknown = JSON.parse(jsonStr)
    if (parsed && typeof parsed === 'object') return parsed as ParsedQuestionContent
    return {}
  } catch {
    return {}
  }
}

function getLevelBadgeClass(level: CefrLevel): string {
  return `pq-badge pq-badge--cefr pq-badge--${level.toLowerCase()}`
}

function getSkillLabel(skill: QuestionSkill): string {
  return SKILLS.find((item) => item.key === skill)?.label ?? skill
}

function getSkillIcon(skill: QuestionSkill) {
  const Icon = SKILLS.find((item) => item.key === skill)?.icon
  return Icon ? <Icon size={13} aria-hidden="true" /> : null
}

function getQuestionTypeLabel(type: PlacementQuestionType): string {
  switch (type) {
    case 'MULTIPLE_CHOICE':
      return 'Trắc nghiệm'
    case 'FILL_BLANK':
      return 'Điền từ'
    case 'READING_COMPREHENSION':
      return 'Đọc hiểu'
    case 'LISTENING':
      return 'Nghe hiểu'
    case 'PRONUNCIATION':
      return 'Phát âm'
    default:
      return type
  }
}

export const PlacementQuestionTable: React.FC<PlacementQuestionTableProps> = ({
  questions,
  loading,
  page,
  size,
  totalPages,
  totalElements,
  selectedLevel,
  selectedSkill,
  selectedStatus,
  keyword,
  togglingId,
  canManage = true,
  activeAudioUrl,
  statsLoading,
  onPageChange,
  onSizeChange,
  onLevelChange,
  onSkillChange,
  onStatusChange,
  onKeywordChange,
  onResetFilters,
  onToggleAudio,
  onToggleActive,
  onPreview,
  onEdit,
  onDelete,
  onOpenCreate,
  onRefresh,
}) => {
  const hasActiveFilters = Boolean(selectedLevel || selectedSkill || selectedStatus || keyword)

  return (
    <div className="pq-table-section">
      <div className="pq-toolbar">
        <div className="pq-toolbar-filters">
          <label className="pq-search">
            <Search size={15} aria-hidden="true" />
            <input
              type="text"
              placeholder="Tìm nội dung câu hỏi, từ vựng…"
              value={keyword}
              onChange={(e) => onKeywordChange(e.target.value)}
              aria-label="Tìm kiếm câu hỏi"
            />
          </label>

          <select
            value={selectedLevel}
            onChange={(e) => onLevelChange(e.target.value as CefrLevel | '')}
            aria-label="Lọc theo bậc CEFR"
          >
            <option value="">Mọi bậc CEFR</option>
            {CEFR_LEVELS.map((lvl) => (
              <option key={lvl} value={lvl}>Bậc {lvl}</option>
            ))}
          </select>

          <select
            value={selectedSkill}
            onChange={(e) => onSkillChange(e.target.value as QuestionSkill | '')}
            aria-label="Lọc theo kỹ năng"
          >
            <option value="">Mọi kỹ năng</option>
            {SKILLS.map((sk) => (
              <option key={sk.key} value={sk.key}>{sk.label}</option>
            ))}
          </select>

          <select
            value={selectedStatus}
            onChange={(e) => onStatusChange(e.target.value as '' | 'true' | 'false')}
            aria-label="Lọc theo trạng thái"
          >
            <option value="">Mọi trạng thái</option>
            <option value="true">Đang kích hoạt</option>
            <option value="false">Tạm tắt</option>
          </select>

          {hasActiveFilters && (
            <button type="button" onClick={onResetFilters} className="pq-reset-btn" title="Xóa bộ lọc">
              <RotateCcw size={13} />
              <span>Xóa lọc</span>
            </button>
          )}
        </div>

        {onRefresh && (
          <Button
            variant="outline"
            size="icon"
            title="Làm mới"
            aria-label="Làm mới"
            disabled={loading || statsLoading}
            onClick={onRefresh}
          >
            <RefreshCw size={15} className={loading ? 'cm-spin' : ''} />
          </Button>
        )}
      </div>

      <ScrollArea direction="horizontal" className="sm-table-wrap">
        <table className="sm-table pq-table">
          <thead>
            <tr>
              <th className="pq-col-id">Mã</th>
              <th className="pq-col-meta">Phân loại</th>
              <th>Nội dung câu hỏi</th>
              <th className="pq-col-status">Kích hoạt</th>
              <th className="pq-col-actions">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {loading && questions.length === 0 ? (
              <tr>
                <td colSpan={5} className="pq-loading-cell">
                  <RefreshCw size={20} className="cm-spin pq-loading-icon" />
                  <span>Đang tải danh sách câu hỏi…</span>
                </td>
              </tr>
            ) : questions.length === 0 ? (
              <tr>
                <td colSpan={5}>
                  <div className="sm-empty pq-empty">
                    <HelpCircle size={28} />
                    <strong>Không có câu hỏi phù hợp</strong>
                    {canManage && !hasActiveFilters && (
                      <Button variant="primary" size="sm" icon={<Plus size={14} />} onClick={onOpenCreate}>
                        Thêm câu hỏi
                      </Button>
                    )}
                  </div>
                </td>
              </tr>
            ) : (
              questions.map((q) => {
                const content = parseContentJson(q.contentJson)
                const isListening = q.questionType === 'LISTENING'
                const isReading = q.questionType === 'READING_COMPREHENSION'
                const isPronunciation = q.questionType === 'PRONUNCIATION'
                const audioUrl = q.placementAudioUrl || content.audioUrl

                return (
                  <tr key={q.id} className={q.isActive ? undefined : 'pq-row--inactive'}>
                    <td className="pq-col-id">
                      <span className="pq-id">{q.id}</span>
                    </td>

                    <td className="pq-col-meta">
                      <div className="pq-meta-stack">
                        <div className="pq-meta-top">
                          <span className={getLevelBadgeClass(q.cefrLevel)}>{q.cefrLevel}</span>
                          <span className="pq-skill">
                            {getSkillIcon(q.skill)}
                            <span>{getSkillLabel(q.skill)}</span>
                          </span>
                        </div>
                        <div className="pq-meta-sub">
                          <span>{getQuestionTypeLabel(q.questionType)}</span>
                          <span aria-hidden="true">·</span>
                          <span className="pq-time">
                            <Clock size={11} aria-hidden="true" />
                            {q.timeoutSeconds || 30}s
                          </span>
                        </div>
                      </div>
                    </td>

                    <td>
                      <div className="pq-content">
                        <button
                          type="button"
                          className="pq-q-link"
                          title={isPronunciation ? (content.word || q.correctAnswer) : content.question}
                          onClick={() => onPreview(q)}
                        >
                          {isPronunciation ? (content.word || q.correctAnswer || '—') : (content.question || '—')}
                        </button>

                        <div className="pq-q-summary">
                          {isListening && (
                            audioUrl ? (
                              <button
                                type="button"
                                className={`pq-audio-btn${activeAudioUrl === audioUrl ? ' is-playing' : ''}`}
                                onClick={() => onToggleAudio(audioUrl)}
                              >
                                <Volume2 size={12} />
                                <span>{activeAudioUrl === audioUrl ? 'Đang phát…' : 'Nghe'}</span>
                              </button>
                            ) : (
                              <span className="pq-audio-missing">
                                <AlertTriangle size={12} /> Thiếu audio
                              </span>
                            )
                          )}

                          {isReading && content.passage && (
                            <span className="pq-tag">Đoạn văn</span>
                          )}

                          {isPronunciation ? (
                            content.ipaTranscription && <span className="pq-tag">{content.ipaTranscription}</span>
                          ) : (
                            q.correctAnswer && (
                              <span className="pq-inline-answer" title={q.correctAnswer}>
                                <Check size={12} aria-hidden="true" />
                                <span className="pq-inline-answer-text">{q.correctAnswer}</span>
                              </span>
                            )
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="pq-col-status">
                      <label className="pq-switch" aria-label={`Bật/tắt câu hỏi #${q.id}`}>
                        <input
                          type="checkbox"
                          checked={q.isActive}
                          disabled={!canManage || togglingId === q.id}
                          onChange={() => onToggleActive(q)}
                        />
                        <span className="pq-slider" />
                      </label>
                    </td>

                    <td className="pq-col-actions">
                      <div className="pq-action-btns">
                        <button
                          type="button"
                          className="pq-btn-icon"
                          onClick={() => onPreview(q)}
                          title="Xem trước"
                          aria-label={`Xem trước câu hỏi #${q.id}`}
                        >
                          <Eye size={15} />
                        </button>
                        {canManage && (
                          <>
                            <button
                              type="button"
                              className="pq-btn-icon"
                              onClick={() => onEdit(q)}
                              title="Chỉnh sửa"
                              aria-label={`Chỉnh sửa câu hỏi #${q.id}`}
                            >
                              <Edit3 size={15} />
                            </button>
                            <button
                              type="button"
                              className="pq-btn-icon pq-btn-icon--danger"
                              onClick={() => onDelete(q)}
                              title="Xóa"
                              aria-label={`Xóa câu hỏi #${q.id}`}
                            >
                              <Trash2 size={15} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </ScrollArea>

      {totalElements > 0 && (
        <Pagination
          page={page}
          totalPages={totalPages}
          totalElements={totalElements}
          itemName="câu hỏi"
          loading={loading}
          size={size}
          onPageChange={onPageChange}
          onSizeChange={onSizeChange}
        />
      )}
    </div>
  )
}
