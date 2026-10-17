import React from 'react'
import {
  AlertTriangle,
  BookOpen,
  Check,
  Clock,
  Download,
  Edit3,
  Eye,
  FileText,
  Headphones,
  HelpCircle,
  LucideIcon,
  Mic,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  SpellCheck,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react'
import Button from '../common/Button'
import Pagination from '../common/Pagination'
import ScrollArea from '../common/ScrollArea'
import type { AdminPlacementQuestion, CefrLevel, PlacementQuestionType, QuestionSkill } from '../../types'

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
  generatingAudio?: boolean
  onPageChange: (newPage: number) => void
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
  onGenerateAudio?: () => void
  onOpenImport?: () => void
  onExportCsv?: () => void
}

const CEFR_LEVELS: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']

const SKILLS: { key: QuestionSkill; label: string; icon: LucideIcon }[] = [
  { key: 'VOCABULARY', label: 'Từ vựng', icon: SpellCheck },
  { key: 'GRAMMAR', label: 'Ngữ pháp', icon: BookOpen },
  { key: 'READING', label: 'Đọc hiểu', icon: FileText },
  { key: 'LISTENING', label: 'Nghe hiểu', icon: Headphones },
  { key: 'PRONUNCIATION', label: 'Phát âm', icon: Mic },
]

function parseContentJson(jsonStr: string): Record<string, any> {
  try {
    return JSON.parse(jsonStr) || {}
  } catch {
    return {}
  }
}

function getLevelBadgeClass(level: CefrLevel): string {
  const base = 'pq-badge pq-badge--cefr'
  switch (level) {
    case 'A1':
      return `${base} pq-badge--a1`
    case 'A2':
      return `${base} pq-badge--a2`
    case 'B1':
      return `${base} pq-badge--b1`
    case 'B2':
      return `${base} pq-badge--b2`
    case 'C1':
      return `${base} pq-badge--c1`
    case 'C2':
      return `${base} pq-badge--c2`
    default:
      return base
  }
}

function getSkillLabel(skill: QuestionSkill): string {
  switch (skill) {
    case 'VOCABULARY':
      return 'Từ vựng'
    case 'GRAMMAR':
      return 'Ngữ pháp'
    case 'READING':
      return 'Đọc hiểu'
    case 'LISTENING':
      return 'Nghe hiểu'
    case 'PRONUNCIATION':
      return 'Phát âm'
    default:
      return skill
  }
}

function getSkillIcon(skill: QuestionSkill) {
  switch (skill) {
    case 'VOCABULARY':
      return <SpellCheck size={13} />
    case 'GRAMMAR':
      return <BookOpen size={13} />
    case 'READING':
      return <FileText size={13} />
    case 'LISTENING':
      return <Headphones size={13} />
    case 'PRONUNCIATION':
      return <Mic size={13} />
    default:
      return null
  }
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
  generatingAudio,
  onPageChange,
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
  onGenerateAudio,
  onOpenImport,
  onExportCsv,
}) => {
  const hasActiveFilters = Boolean(selectedLevel || selectedSkill || selectedStatus || keyword)

  return (
    <div className="pq-table-section">
      <div className="sm-list-toolbar pq-toolbar">
        <div className="sm-toolbar-filters pq-toolbar-filters">
          <label className="sm-search-wrap pq-search-wrap">
            <Search size={14} />
            <input
              type="text"
              placeholder="Tìm câu hỏi, từ vựng..."
              value={keyword}
              onChange={(e) => onKeywordChange(e.target.value)}
              aria-label="Tìm kiếm câu hỏi"
            />
          </label>

          <select
            className="cm-select pq-select pq-select--cefr"
            value={selectedLevel}
            onChange={(e) => onLevelChange(e.target.value as CefrLevel | '')}
            aria-label="Lọc theo bậc CEFR"
          >
            <option value="">Bậc CEFR</option>
            {CEFR_LEVELS.map((lvl) => (
              <option key={lvl} value={lvl}>
                Bậc {lvl}
              </option>
            ))}
          </select>

          <select
            className="cm-select pq-select pq-select--skill"
            value={selectedSkill}
            onChange={(e) => onSkillChange(e.target.value as QuestionSkill | '')}
            aria-label="Lọc theo kỹ năng"
          >
            <option value="">Kỹ năng</option>
            {SKILLS.map((sk) => (
              <option key={sk.key} value={sk.key}>
                {sk.label}
              </option>
            ))}
          </select>

          <select
            className="cm-select pq-select pq-select--status"
            value={selectedStatus}
            onChange={(e) => onStatusChange(e.target.value as '' | 'true' | 'false')}
            aria-label="Lọc theo trạng thái"
          >
            <option value="">Trạng thái</option>
            <option value="true">Đang kích hoạt</option>
            <option value="false">Tạm dừng</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="pq-reset-btn"
              title="Đặt lại toàn bộ bộ lọc"
            >
              <RotateCcw size={12} />
              <span>Đặt lại</span>
            </button>
          )}
        </div>

        <div className="sm-list-actions pq-toolbar-actions">
          {onRefresh && (
            <Button
              variant="outline"
              size="icon"
              title="Làm mới danh sách"
              aria-label="Làm mới"
              disabled={loading || statsLoading}
              onClick={onRefresh}
            >
              <RefreshCw size={14} className={loading ? 'cm-spin' : ''} />
            </Button>
          )}

          {canManage && onGenerateAudio && (
            <Button
              variant="outline"
              icon={<Volume2 size={14} />}
              onClick={onGenerateAudio}
              disabled={generatingAudio}
              title="Sinh audio cho các câu hỏi Listening còn thiếu"
            >
              {generatingAudio ? 'Đang sinh...' : 'Sinh Audio'}
            </Button>
          )}

          {onExportCsv && (
            <Button
              variant="outline"
              icon={<Download size={14} />}
              onClick={onExportCsv}
              title="Xuất file CSV"
            >
              Xuất CSV
            </Button>
          )}

          {canManage && onOpenImport && (
            <Button
              variant="outline"
              icon={<Upload size={14} />}
              onClick={onOpenImport}
              title="Import từ CSV"
            >
              Import CSV
            </Button>
          )}

          {canManage && (
            <Button
              variant="primary"
              icon={<Plus size={15} />}
              onClick={onOpenCreate}
            >
              Thêm câu hỏi
            </Button>
          )}
        </div>
      </div>

      <div className="sm-table-wrap">
        <ScrollArea direction="horizontal">
          <table className="sm-table pq-table">
            <colgroup>
              <col style={{ width: '55px' }} />
              <col style={{ width: '125px' }} />
              <col style={{ width: '120px' }} />
              <col style={{ width: '42%' }} />
              <col style={{ width: '185px' }} />
              <col style={{ width: '80px' }} />
              <col style={{ width: '105px' }} />
            </colgroup>
            <thead>
              <tr>
                <th>ID</th>
                <th>Trình độ / Kỹ năng</th>
                <th>Dạng câu / Thời gian</th>
                <th>Nội dung câu hỏi & Lựa chọn</th>
                <th>Đáp án đúng</th>
                <th style={{ textAlign: 'center' }}>Trạng thái</th>
                <th style={{ textAlign: 'center' }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '3.5rem' }}>
                    <RefreshCw size={24} className="spin" style={{ color: 'var(--brand)', margin: '0 auto 0.75rem' }} />
                    <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.9rem' }}>
                      Đang tải danh sách câu hỏi...
                    </p>
                  </td>
                </tr>
              ) : questions.length === 0 ? (
                <tr>
                  <td colSpan={7}>
                    <div className="sm-empty pq-empty">
                      <HelpCircle size={32} />
                      <strong>Không tìm thấy câu hỏi nào</strong>
                      <span>Không có dữ liệu phù hợp với bộ lọc hiện tại. Thử đổi điều kiện tìm kiếm hoặc tạo câu hỏi mới.</span>
                      {canManage && (
                        <Button
                          variant="primary"
                          onClick={onOpenCreate}
                          style={{ marginTop: '0.5rem' }}
                        >
                          <Plus size={15} />
                          <span>Tạo câu hỏi mới</span>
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
                    <tr key={q.id}>
                      <td>
                        <strong style={{ color: 'var(--muted)', fontSize: '0.82rem' }}>
                          #{q.id}
                        </strong>
                      </td>

                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                          <div>
                            <span className={getLevelBadgeClass(q.cefrLevel)}>{q.cefrLevel}</span>
                          </div>
                          <span className="pq-skill-badge">
                            {getSkillIcon(q.skill)}
                            <span>{getSkillLabel(q.skill)}</span>
                          </span>
                        </div>
                      </td>

                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                          <span className="pq-type-tag">{getQuestionTypeLabel(q.questionType)}</span>
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.5rem',
                              fontSize: '0.78rem',
                              color: 'var(--muted)',
                            }}
                          >
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
                              <Clock size={12} /> {q.timeoutSeconds || 30}s
                            </span>
                            {q.difficultyIndex != null && (
                              <span title="Chỉ số độ khó IRT">
                                IRT: {Number(q.difficultyIndex).toFixed(2)}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      <td>
                        <div className="pq-q-content-box">
                          {isReading && content.passage && (
                            <div className="pq-q-passage" title={content.passage}>
                              <strong>Đoạn văn: </strong>
                              {content.passage}
                            </div>
                          )}

                          {isListening && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                              {audioUrl ? (
                                <button
                                  type="button"
                                  className="pq-audio-bar"
                                  onClick={() => onToggleAudio(audioUrl)}
                                  title="Bấm để nghe âm thanh"
                                >
                                  <Volume2 size={14} />
                                  <span>{activeAudioUrl === audioUrl ? 'Đang phát...' : 'Nghe Audio'}</span>
                                </button>
                              ) : (
                                <span className="pq-audio-bar pq-audio-bar--missing">
                                  <AlertTriangle size={13} /> Chưa có audio
                                </span>
                              )}
                              {content.transcript && (
                                <span
                                  className="pq-transcript-snippet"
                                  title={`Transcript: ${content.transcript}`}
                                >
                                  {content.transcript}
                                </span>
                              )}
                            </div>
                          )}

                          {isPronunciation ? (
                            <div style={{ minWidth: 0, overflow: 'hidden' }}>
                              <p
                                className="pq-q-text pq-q-text--pronunciation"
                                title={content.word || q.correctAnswer}
                              >
                                {content.word || q.correctAnswer}
                              </p>
                              <div className="pq-ipa-meta">
                                {content.ipaTranscription && (
                                  <span
                                    className="pq-ipa-badge"
                                    title={`IPA: ${content.ipaTranscription}`}
                                  >
                                    IPA: {content.ipaTranscription}
                                  </span>
                                )}
                                {content.assessmentFocus && (
                                  <span
                                    className="pq-focus-badge"
                                    title={`Trọng tâm: ${content.assessmentFocus}`}
                                  >
                                    Trọng tâm: {content.assessmentFocus}
                                  </span>
                                )}
                              </div>
                            </div>
                          ) : (
                            <p className="pq-q-text" title={content.question}>
                              {content.question || 'Nội dung câu hỏi'}
                            </p>
                          )}

                          {Array.isArray(content.options) && content.options.length > 0 && (
                            <div className="pq-q-options">
                              {content.options.map((opt: string, idx: number) => {
                                const isCorrect =
                                  opt.trim().toLowerCase() === q.correctAnswer?.trim().toLowerCase()
                                return (
                                  <span
                                    key={idx}
                                    className={`pq-opt-chip ${isCorrect ? 'pq-opt-chip--correct' : ''}`}
                                    title={opt}
                                  >
                                    {isCorrect && <Check size={12} />}
                                    <span>
                                      {String.fromCharCode(65 + idx)}. {opt}
                                    </span>
                                  </span>
                                )
                              })}
                            </div>
                          )}
                        </div>
                      </td>

                      <td>
                        <div
                          className="pq-answer-badge"
                          title={q.correctAnswer}
                        >
                          <Check size={13} style={{ flexShrink: 0 }} />
                          <span className="pq-answer-text">
                            {q.correctAnswer}
                          </span>
                        </div>
                      </td>

                      <td style={{ textAlign: 'center' }}>
                        <label className="pq-switch">
                          <input
                            type="checkbox"
                            checked={q.isActive}
                            disabled={!canManage || togglingId === q.id}
                            onChange={() => onToggleActive(q)}
                          />
                          <span className="pq-slider" />
                        </label>
                      </td>

                      <td>
                        <div className="pq-action-btns" style={{ justifyContent: 'center' }}>
                          <button
                            type="button"
                            className="pq-btn-icon"
                            onClick={() => onPreview(q)}
                            title="Xem trước câu hỏi (học viên)"
                          >
                            <Eye size={15} />
                          </button>

                          {canManage && (
                            <>
                              <button
                                type="button"
                                className="pq-btn-icon"
                                onClick={() => onEdit(q)}
                                title="Chỉnh sửa câu hỏi"
                              >
                                <Edit3 size={15} />
                              </button>

                              <button
                                type="button"
                                className="pq-btn-icon pq-btn-icon--danger"
                                onClick={() => onDelete(q)}
                                title="Xóa câu hỏi"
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
      </div>

      {totalPages > 1 && (
        <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'flex-end' }}>
          <Pagination
            page={page}
            size={size}
            totalPages={totalPages}
            totalElements={totalElements}
            itemName="câu hỏi"
            loading={loading}
            onPageChange={onPageChange}
          />
        </div>
      )}
    </div>
  )
}
