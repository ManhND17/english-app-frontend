import { useCallback, useEffect, useState } from 'react'
import ConfirmDeleteModal from '../components/common/ConfirmDeleteModal'
import NoticeBanner from '../components/common/NoticeBanner'
import { CefrSkillMatrix } from '../components/placement/CefrSkillMatrix'
import { PlacementCsvImportModal } from '../components/placement/PlacementCsvImportModal'
import { PlacementQuestionFormModal } from '../components/placement/PlacementQuestionFormModal'
import { PlacementQuestionPreviewModal } from '../components/placement/PlacementQuestionPreviewModal'
import { PlacementQuestionStats } from '../components/placement/PlacementQuestionStats'
import { PlacementQuestionTable } from '../components/placement/PlacementQuestionTable'
import {
  QuestionFilterParams,
  placementQuestionService,
} from '../services/placementQuestionService'
import type {
  AdminPlacementQuestion,
  AdminQuestionRequestPayload,
  CefrLevel,
  QuestionBankStats,
  QuestionSkill,
} from '../types'

export interface PlacementQuestionManagementPageProps {
  canManage?: boolean
  onNavigate?: (key: string) => void
}

export default function PlacementQuestionManagementPage({
  canManage = true,
}: PlacementQuestionManagementPageProps) {
  // Data states
  const [questions, setQuestions] = useState<AdminPlacementQuestion[]>([])
  const [stats, setStats] = useState<QuestionBankStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [statsLoading, setStatsLoading] = useState(false)
  const [generatingAudio, setGeneratingAudio] = useState(false)
  const [togglingId, setTogglingId] = useState<number | null>(null)

  // Notification banners
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  // Filter & Pagination states
  const [selectedLevel, setSelectedLevel] = useState<CefrLevel | ''>('')
  const [selectedSkill, setSelectedSkill] = useState<QuestionSkill | ''>('')
  const [selectedStatus, setSelectedStatus] = useState<'' | 'true' | 'false'>('')
  const [keyword, setKeyword] = useState('')
  const [debouncedKeyword, setDebouncedKeyword] = useState('')
  const [page, setPage] = useState(0)
  const [size, setSize] = useState(20)
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState(0)

  // Modal states
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingQuestion, setEditingQuestion] = useState<AdminPlacementQuestion | null>(null)
  const [previewQuestion, setPreviewQuestion] = useState<AdminPlacementQuestion | null>(null)
  const [deletingQuestion, setDeletingQuestion] = useState<AdminPlacementQuestion | null>(null)
  const [isImportOpen, setIsImportOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  // Audio preview state in list
  const [activeAudioUrl, setActiveAudioUrl] = useState<string | null>(null)
  const [audioElement, setAudioElement] = useState<HTMLAudioElement | null>(null)

  // ─── Debounce Keyword Search (300ms) ─────────────────────────────────────────
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedKeyword(keyword)
      setPage(0)
    }, 300)
    return () => clearTimeout(handler)
  }, [keyword])

  // ─── Fetch Stats ────────────────────────────────────────────────────────────
  const fetchStats = useCallback(async () => {
    try {
      setStatsLoading(true)
      const data = await placementQuestionService.getStats()
      setStats(data)
    } catch (err: any) {
      console.warn('Could not load question bank stats:', err?.message)
    } finally {
      setStatsLoading(false)
    }
  }, [])

  // ─── Fetch Questions (Server-side with debouncedKeyword) ─────────────────────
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
    } catch (err: any) {
      setError(err?.message || 'Không thể tải danh sách câu hỏi. Vui lòng thử lại.')
    } finally {
      setLoading(false)
    }
  }, [page, size, selectedLevel, selectedSkill, selectedStatus, debouncedKeyword])

  useEffect(() => {
    fetchQuestions()
  }, [fetchQuestions])

  useEffect(() => {
    fetchStats()
  }, [fetchStats])

  // Stop audio when component unmounts or change audio
  useEffect(() => {
    return () => {
      if (audioElement) {
        audioElement.pause()
      }
    }
  }, [audioElement])

  // ─── Audio Play / Pause Helper ─────────────────────────────────────────────
  const handleToggleAudio = (url?: string | null) => {
    if (!url) return
    if (activeAudioUrl === url) {
      if (audioElement) {
        audioElement.pause()
        setActiveAudioUrl(null)
      }
    } else {
      if (audioElement) {
        audioElement.pause()
      }
      const audio = new Audio(url)
      audio.onended = () => setActiveAudioUrl(null)
      audio.onerror = () => {
        setActiveAudioUrl(null)
        setError('Không thể phát file âm thanh. URL có thể đã hết hạn hoặc không khả dụng.')
      }
      audio.play().catch(() => setActiveAudioUrl(null))
      setAudioElement(audio)
      setActiveAudioUrl(url)
    }
  }

  // ─── Toggle Active / Inactive ──────────────────────────────────────────────
  const handleToggleActive = async (q: AdminPlacementQuestion) => {
    try {
      setTogglingId(q.id)
      const nextState = !q.isActive
      await placementQuestionService.toggleActive(q.id, nextState)
      setQuestions((prev) =>
        prev.map((item) => (item.id === q.id ? { ...item, isActive: nextState } : item))
      )
      setNotice(`Đã ${nextState ? 'kích hoạt' : 'vô hiệu hóa'} câu hỏi #${q.id} thành công!`)
      fetchStats()
    } catch (err: any) {
      setError(err?.message || 'Không thể thay đổi trạng thái câu hỏi.')
    } finally {
      setTogglingId(null)
    }
  }

  // ─── Create & Update Handlers ──────────────────────────────────────────────
  const handleOpenCreate = () => {
    setEditingQuestion(null)
    setIsFormOpen(true)
  }

  const handleOpenEdit = (q: AdminPlacementQuestion) => {
    setEditingQuestion(q)
    setIsFormOpen(true)
  }

  const handleSaveQuestion = async (payload: AdminQuestionRequestPayload) => {
    try {
      setIsSaving(true)
      setError('')

      if (editingQuestion) {
        await placementQuestionService.updateQuestion(editingQuestion.id, payload)
        setNotice(`Đã cập nhật câu hỏi #${editingQuestion.id} thành công!`)
      } else {
        await placementQuestionService.createQuestion(payload)
        setNotice('Đã thêm câu hỏi Placement Test mới thành công!')
      }

      setIsFormOpen(false)
      setEditingQuestion(null)
      fetchQuestions()
      fetchStats()
    } catch (err: any) {
      setError(err?.message || 'Không thể lưu câu hỏi. Vui lòng kiểm tra lại thông tin.')
    } finally {
      setIsSaving(false)
    }
  }

  // ─── Delete Question ───────────────────────────────────────────────────────
  const handleConfirmDelete = async () => {
    if (!deletingQuestion) return
    try {
      setIsDeleting(true)
      await placementQuestionService.deleteQuestion(deletingQuestion.id)
      setNotice(`Đã xóa câu hỏi #${deletingQuestion.id} thành công!`)
      setDeletingQuestion(null)
      fetchQuestions()
      fetchStats()
    } catch (err: any) {
      setError(err?.message || 'Không thể xóa câu hỏi.')
    } finally {
      setIsDeleting(false)
    }
  }

  // ─── Generate Missing Audio (Azure TTS) ────────────────────────────────────
  const handleGenerateMissingAudio = async () => {
    try {
      setGeneratingAudio(true)
      setNotice('Đang yêu cầu hệ thống AI sinh âm thanh Azure TTS cho câu hỏi Listening...')
      const res = await placementQuestionService.generateMissingListeningAudio()
      const published = (res as any)?.publishedCount ?? (res as any)?.validatedCount ?? 0
      setNotice(
        `Hoàn tất đồng bộ âm thanh Listening! Đã tạo và cập nhật ${published} tệp audio chất lượng cao.`
      )
      fetchQuestions()
      fetchStats()
    } catch (err: any) {
      setError(err?.message || 'Không thể sinh audio tự động. Vui lòng kiểm tra dịch vụ Azure TTS.')
    } finally {
      setGeneratingAudio(false)
    }
  }

  // ─── Export CSV ────────────────────────────────────────────────────────────
  const handleExportCsv = async () => {
    try {
      setNotice('Đang chuẩn bị file CSV xuất câu hỏi...')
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
        setError('Không có câu hỏi nào để xuất CSV!')
        return
      }

      const headers = [
        'id',
        'cefrLevel',
        'skill',
        'questionType',
        'question',
        'options',
        'correctAnswer',
        'timeoutSeconds',
        'difficultyIndex',
        'isActive',
        'placementAudioUrl',
      ]

      const rows = list.map((q) => {
        let parsed: any = {}
        try {
          parsed = JSON.parse(q.contentJson) || {}
        } catch {}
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
      link.setAttribute(
        'download',
        `placement_questions_${new Date().toISOString().slice(0, 10)}.csv`
      )
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)

      setNotice(`Đã xuất ${list.length} câu hỏi ra file CSV thành công!`)
    } catch (err: any) {
      setError(err?.message || 'Không thể xuất file CSV.')
    }
  }

  // ─── Cell Click on Matrix ──────────────────────────────────────────────────
  const handleSelectMatrixCell = (level: CefrLevel, skill: QuestionSkill) => {
    if (selectedLevel === level && selectedSkill === skill) {
      setSelectedLevel('')
      setSelectedSkill('')
    } else {
      setSelectedLevel(level)
      setSelectedSkill(skill)
    }
    setPage(0)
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

  return (
    <div className="pq-container">
      {/* ─── Page Header ─── */}
      <div className="pq-header">
        <div className="pq-header-info">
          <h1 className="pq-title">
            <span>Ngân hàng câu hỏi Khảo sát đầu vào</span>
            <span className="pq-title-badge">Placement Test</span>
          </h1>
          <p className="pq-subtitle">
            Hệ thống quản lý toàn bộ câu hỏi kiểm tra năng lực đầu vào (Placement Test) theo ma trận 6 cấp độ CEFR (A1 - C2) và 5 kỹ năng ngôn ngữ.
          </p>
        </div>
      </div>

      {/* ─── Alert Notices ─── */}
      {notice && (
        <NoticeBanner
          type="success"
          message={notice}
          onDismiss={() => setNotice('')}
        />
      )}
      {error && (
        <NoticeBanner
          type="error"
          message={error}
          onDismiss={() => setError('')}
        />
      )}

      {/* Top Actions & KPI Cards */}
      <PlacementQuestionStats
        stats={stats}
        statsLoading={statsLoading}
        generatingAudio={generatingAudio}
        onRefresh={() => {
          fetchQuestions()
          fetchStats()
        }}
        onGenerateAudio={handleGenerateMissingAudio}
        onOpenCreate={handleOpenCreate}
        onOpenImport={() => setIsImportOpen(true)}
        onExportCsv={handleExportCsv}
        canManage={canManage}
      />

      {/* Interactive CEFR × Skill Matrix (6×5 Grid) */}
      <CefrSkillMatrix
        stats={stats}
        selectedLevel={selectedLevel}
        selectedSkill={selectedSkill}
        onSelectCell={handleSelectMatrixCell}
        onClearFilter={handleClearMatrixFilter}
      />

      {/* Filter Toolbar + Paginated Table */}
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
        onPageChange={setPage}
        onLevelChange={(lvl) => {
          setSelectedLevel(lvl)
          setPage(0)
        }}
        onSkillChange={(sk) => {
          setSelectedSkill(sk)
          setPage(0)
        }}
        onStatusChange={(st) => {
          setSelectedStatus(st)
          setPage(0)
        }}
        onKeywordChange={setKeyword}
        onResetFilters={handleResetAllFilters}
        onToggleAudio={handleToggleAudio}
        onToggleActive={handleToggleActive}
        onPreview={setPreviewQuestion}
        onEdit={handleOpenEdit}
        onDelete={setDeletingQuestion}
        onOpenCreate={handleOpenCreate}
      />

      {/* ─── Create & Edit Modal ─── */}
      <PlacementQuestionFormModal
        isOpen={isFormOpen}
        editingQuestion={editingQuestion}
        isSaving={isSaving}
        onClose={() => {
          setIsFormOpen(false)
          setEditingQuestion(null)
        }}
        onSave={handleSaveQuestion}
      />

      {/* ─── Preview Modal (Simulation as Student) ─── */}
      <PlacementQuestionPreviewModal
        question={previewQuestion}
        onClose={() => setPreviewQuestion(null)}
      />

      {/* ─── CSV Import Modal ─── */}
      <PlacementCsvImportModal
        isOpen={isImportOpen}
        onClose={() => setIsImportOpen(false)}
        onSuccess={() => {
          fetchQuestions()
          fetchStats()
        }}
      />

      {/* ─── Confirm Delete Modal ─── */}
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
