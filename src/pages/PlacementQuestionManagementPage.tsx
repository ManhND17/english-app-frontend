import { useCallback, useEffect, useState } from 'react'
import { Download, Grid, ListChecks, Plus, Upload, Volume2 } from 'lucide-react'
import Button from '../components/common/Button'
import ConfirmDeleteModal from '../components/common/ConfirmDeleteModal'
import MessageComponent from '../components/MessageComponent'
import { CefrSkillMatrix } from '../components/placement/CefrSkillMatrix'
import { PlacementCsvImportModal } from '../components/placement/PlacementCsvImportModal'
import { PlacementQuestionFormModal } from '../components/placement/PlacementQuestionFormModal'
import { PlacementQuestionPreviewModal } from '../components/placement/PlacementQuestionPreviewModal'
import { PlacementQuestionStats } from '../components/placement/PlacementQuestionStats'
import { PlacementQuestionTable } from '../components/placement/PlacementQuestionTable'
import { usePagination } from '../hooks/usePagination'
import { type QuestionFilterParams, placementQuestionService } from '../services/placementQuestionService'
import type {
  AdminPlacementQuestion,
  AdminQuestionRequestPayload,
  CefrLevel,
  QuestionBankStats,
  QuestionSkill,
} from '../types'

type PageTab = 'list' | 'matrix'

export interface PlacementQuestionManagementPageProps {
  canManage?: boolean
  onNavigate?: (key: string) => void
}

interface ParsedCsvContent {
  question?: string
  word?: string
  options?: string[]
}

const errorMessage = (err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback)

export default function PlacementQuestionManagementPage({
  canManage = true,
}: PlacementQuestionManagementPageProps) {
  const [tab, setTab] = useState<PageTab>('list')
  const [questions, setQuestions] = useState<AdminPlacementQuestion[]>([])
  const [stats, setStats] = useState<QuestionBankStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [statsLoading, setStatsLoading] = useState(false)
  const [generatingAudio, setGeneratingAudio] = useState(false)
  const [togglingId, setTogglingId] = useState<number | null>(null)

  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  const [selectedLevel, setSelectedLevel] = useState<CefrLevel | ''>('')
  const [selectedSkill, setSelectedSkill] = useState<QuestionSkill | ''>('')
  const [selectedStatus, setSelectedStatus] = useState<'' | 'true' | 'false'>('')
  const [keyword, setKeyword] = useState('')
  const [debouncedKeyword, setDebouncedKeyword] = useState('')
  const { page, size, setPage, setSize } = usePagination({ defaultSize: 20 })
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState(0)

  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingQuestion, setEditingQuestion] = useState<AdminPlacementQuestion | null>(null)
  const [previewQuestion, setPreviewQuestion] = useState<AdminPlacementQuestion | null>(null)
  const [deletingQuestion, setDeletingQuestion] = useState<AdminPlacementQuestion | null>(null)
  const [isImportOpen, setIsImportOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  const [activeAudioUrl, setActiveAudioUrl] = useState<string | null>(null)
  const [audioElement, setAudioElement] = useState<HTMLAudioElement | null>(null)

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedKeyword(keyword)
      setPage(0)
    }, 300)
    return () => clearTimeout(handler)
  }, [keyword, setPage])

  const fetchStats = useCallback(async () => {
    try {
      setStatsLoading(true)
      setStats(await placementQuestionService.getStats())
    } catch {
      // Non-blocking: table can still load even if stats fail.
    } finally {
      setStatsLoading(false)
    }
  }, [])

  const fetchQuestions = useCallback(async () => {
    try {
      setLoading(true)
      setError('')
      const params: QuestionFilterParams = {
        page,
        size,
        level: selectedLevel,
        skill: selectedSkill,
        isActive: selectedStatus === '' ? '' : selectedStatus === 'true',
        keyword: debouncedKeyword.trim() || undefined,
        sort: 'id,desc',
      }
      const res = await placementQuestionService.getQuestions(params)
      setQuestions(res.content || [])
      setTotalPages(res.totalPages || 0)
      setTotalElements(res.totalElements || 0)
    } catch (err: unknown) {
      setError(errorMessage(err, 'Không thể tải danh sách câu hỏi.'))
    } finally {
      setLoading(false)
    }
  }, [page, size, selectedLevel, selectedSkill, selectedStatus, debouncedKeyword])

  useEffect(() => { void fetchQuestions() }, [fetchQuestions])
  useEffect(() => { void fetchStats() }, [fetchStats])

  useEffect(() => {
    return () => { audioElement?.pause() }
  }, [audioElement])

  const handleToggleAudio = (url?: string | null) => {
    if (!url) return
    if (activeAudioUrl === url) {
      audioElement?.pause()
      setActiveAudioUrl(null)
      return
    }
    audioElement?.pause()
    const audio = new Audio(url)
    audio.onended = () => setActiveAudioUrl(null)
    audio.onerror = () => {
      setActiveAudioUrl(null)
      setError('Không thể phát file âm thanh.')
    }
    audio.play().catch(() => setActiveAudioUrl(null))
    setAudioElement(audio)
    setActiveAudioUrl(url)
  }

  const handleToggleActive = async (q: AdminPlacementQuestion) => {
    try {
      setTogglingId(q.id)
      const nextState = !q.isActive
      await placementQuestionService.toggleActive(q.id, nextState)
      setQuestions((prev) => prev.map((item) => (item.id === q.id ? { ...item, isActive: nextState } : item)))
      setNotice(`Đã ${nextState ? 'kích hoạt' : 'tạm tắt'} câu hỏi #${q.id}.`)
      void fetchStats()
    } catch (err: unknown) {
      setError(errorMessage(err, 'Không thể thay đổi trạng thái câu hỏi.'))
    } finally {
      setTogglingId(null)
    }
  }

  const handleSaveQuestion = async (payload: AdminQuestionRequestPayload) => {
    try {
      setIsSaving(true)
      setError('')
      if (editingQuestion) {
        await placementQuestionService.updateQuestion(editingQuestion.id, payload)
        setNotice(`Đã cập nhật câu hỏi #${editingQuestion.id}.`)
      } else {
        await placementQuestionService.createQuestion(payload)
        setNotice('Đã thêm câu hỏi mới.')
      }
      setIsFormOpen(false)
      setEditingQuestion(null)
      void fetchQuestions()
      void fetchStats()
    } catch (err: unknown) {
      setError(errorMessage(err, 'Không thể lưu câu hỏi.'))
    } finally {
      setIsSaving(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (!deletingQuestion) return
    try {
      setIsDeleting(true)
      await placementQuestionService.deleteQuestion(deletingQuestion.id)
      setNotice(`Đã xóa câu hỏi #${deletingQuestion.id}.`)
      setDeletingQuestion(null)
      void fetchQuestions()
      void fetchStats()
    } catch (err: unknown) {
      setError(errorMessage(err, 'Không thể xóa câu hỏi.'))
    } finally {
      setIsDeleting(false)
    }
  }

  const handleGenerateMissingAudio = async () => {
    try {
      setGeneratingAudio(true)
      setNotice('Đang sinh audio cho các câu hỏi Nghe hiểu còn thiếu…')
      const res = await placementQuestionService.generateMissingListeningAudio() as { publishedCount?: number; validatedCount?: number } | null
      const published = res?.publishedCount ?? res?.validatedCount ?? 0
      setNotice(`Đã đồng bộ ${published} tệp audio Listening.`)
      void fetchQuestions()
      void fetchStats()
    } catch (err: unknown) {
      setError(errorMessage(err, 'Không thể sinh audio tự động.'))
    } finally {
      setGeneratingAudio(false)
    }
  }

  const handleExportCsv = async () => {
    try {
      const res = await placementQuestionService.getQuestions({
        size: 500,
        level: selectedLevel,
        skill: selectedSkill,
        isActive: selectedStatus === '' ? '' : selectedStatus === 'true',
        keyword: debouncedKeyword.trim() || undefined,
        sort: 'id,asc',
      })
      const list = res.content || []
      if (list.length === 0) {
        setError('Không có câu hỏi nào để xuất CSV.')
        return
      }

      const headers = [
        'id', 'cefrLevel', 'skill', 'questionType', 'question', 'options',
        'correctAnswer', 'timeoutSeconds', 'difficultyIndex', 'isActive', 'placementAudioUrl',
      ]
      const rows = list.map((q) => {
        let parsed: ParsedCsvContent = {}
        try {
          parsed = (JSON.parse(q.contentJson) as ParsedCsvContent) || {}
        } catch {
          parsed = {}
        }
        const opts = Array.isArray(parsed.options) ? parsed.options.join('|') : ''
        const qText = parsed.question || parsed.word || ''
        return [
          q.id,
          q.cefrLevel,
          q.skill,
          q.questionType,
          `"${qText.replace(/"/g, '""')}"`,
          `"${opts.replace(/"/g, '""')}"`,
          `"${(q.correctAnswer || '').replace(/"/g, '""')}"`,
          q.timeoutSeconds,
          q.difficultyIndex ?? '',
          q.isActive ? 'true' : 'false',
          `"${(q.placementAudioUrl || '').replace(/"/g, '""')}"`,
        ].join(',')
      })

      const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\r\n')
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `placement_questions_${new Date().toISOString().slice(0, 10)}.csv`)
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
      setNotice(`Đã xuất ${list.length} câu hỏi ra file CSV.`)
    } catch (err: unknown) {
      setError(errorMessage(err, 'Không thể xuất file CSV.'))
    }
  }

  const handleSelectMatrixCell = (level: CefrLevel, skill: QuestionSkill) => {
    setSelectedLevel(level)
    setSelectedSkill(skill)
    setPage(0)
    setTab('list')
  }

  const handleClearMatrixFilter = () => {
    setSelectedLevel('')
    setSelectedSkill('')
    setPage(0)
  }

  const handleResetAllFilters = () => {
    setSelectedLevel('')
    setSelectedSkill('')
    setSelectedStatus('')
    setKeyword('')
    setDebouncedKeyword('')
    setPage(0)
  }

  const totalCount = stats ? stats.totalActive + stats.totalInactive : totalElements

  return (
    <div className="sm-page pq-page">
      <MessageComponent type="error" message={error} onClose={() => setError('')} />
      <MessageComponent type="success" message={notice} onClose={() => setNotice('')} />

      <div className="pq-topbar">
        <div className="pq-tabs" role="tablist" aria-label="Ngân hàng câu hỏi">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'list'}
            className={`pq-tab${tab === 'list' ? ' is-active' : ''}`}
            onClick={() => setTab('list')}
          >
            <ListChecks size={15} aria-hidden="true" />
            <span>Câu hỏi</span>
            {totalCount > 0 && <span className="pq-tab-badge">{totalCount}</span>}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'matrix'}
            className={`pq-tab${tab === 'matrix' ? ' is-active' : ''}`}
            onClick={() => setTab('matrix')}
          >
            <Grid size={15} aria-hidden="true" />
            <span>Ma trận độ phủ</span>
          </button>
        </div>

        <div className="pq-top-actions">
          {canManage && (
            <Button
              variant="outline"
              size="sm"
              icon={<Volume2 size={14} />}
              disabled={generatingAudio}
              title="Sinh audio cho câu hỏi Nghe hiểu còn thiếu"
              onClick={() => void handleGenerateMissingAudio()}
            >
              {generatingAudio ? 'Đang sinh…' : 'Sinh audio'}
            </Button>
          )}
          <Button variant="outline" size="sm" icon={<Download size={14} />} onClick={() => void handleExportCsv()}>
            Xuất CSV
          </Button>
          {canManage && (
            <>
              <Button variant="outline" size="sm" icon={<Upload size={14} />} onClick={() => setIsImportOpen(true)}>
                Import CSV
              </Button>
              <Button
                variant="primary"
                size="sm"
                icon={<Plus size={15} />}
                onClick={() => { setEditingQuestion(null); setIsFormOpen(true) }}
              >
                Thêm câu hỏi
              </Button>
            </>
          )}
        </div>
      </div>

      <PlacementQuestionStats stats={stats} loading={statsLoading} />

      {tab === 'list' ? (
        <section className="sm-card sm-list-card pq-list-card">
          <PlacementQuestionTable
            questions={questions}
            loading={loading}
            page={page}
            size={size}
            totalPages={totalPages}
            totalElements={totalElements}
            selectedLevel={selectedLevel}
            selectedSkill={selectedSkill}
            selectedStatus={selectedStatus}
            keyword={keyword}
            togglingId={togglingId}
            canManage={canManage}
            activeAudioUrl={activeAudioUrl}
            statsLoading={statsLoading}
            onPageChange={setPage}
            onSizeChange={setSize}
            onLevelChange={(lvl) => { setSelectedLevel(lvl); setPage(0) }}
            onSkillChange={(sk) => { setSelectedSkill(sk); setPage(0) }}
            onStatusChange={(st) => { setSelectedStatus(st); setPage(0) }}
            onKeywordChange={setKeyword}
            onResetFilters={handleResetAllFilters}
            onToggleAudio={handleToggleAudio}
            onToggleActive={handleToggleActive}
            onPreview={setPreviewQuestion}
            onEdit={(q) => { setEditingQuestion(q); setIsFormOpen(true) }}
            onDelete={setDeletingQuestion}
            onOpenCreate={() => { setEditingQuestion(null); setIsFormOpen(true) }}
            onRefresh={() => { void fetchQuestions(); void fetchStats() }}
          />
        </section>
      ) : (
        <CefrSkillMatrix
          stats={stats}
          selectedLevel={selectedLevel}
          selectedSkill={selectedSkill}
          onSelectCell={handleSelectMatrixCell}
          onClearFilter={handleClearMatrixFilter}
        />
      )}

      <PlacementQuestionFormModal
        isOpen={isFormOpen}
        editingQuestion={editingQuestion}
        isSaving={isSaving}
        onClose={() => { setIsFormOpen(false); setEditingQuestion(null) }}
        onSave={handleSaveQuestion}
      />

      <PlacementQuestionPreviewModal question={previewQuestion} onClose={() => setPreviewQuestion(null)} />

      <PlacementCsvImportModal
        isOpen={isImportOpen}
        onClose={() => setIsImportOpen(false)}
        onSuccess={() => { void fetchQuestions(); void fetchStats() }}
      />

      <ConfirmDeleteModal
        isOpen={Boolean(deletingQuestion)}
        title={`Xóa câu hỏi #${deletingQuestion?.id}`}
        itemName={`câu hỏi #${deletingQuestion?.id} (${deletingQuestion?.cefrLevel} - ${deletingQuestion?.skill})`}
        isDeleting={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingQuestion(null)}
      />
    </div>
  )
}
