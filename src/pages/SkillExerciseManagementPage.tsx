import { useCallback, useEffect, useMemo, useState } from 'react'
import { BookOpen, CheckCircle2, FileEdit, Layers, Plus, RefreshCw, RotateCcw, Search, Sparkles } from 'lucide-react'
import Button from '../components/common/Button'
import ConfirmDeleteModal from '../components/common/ConfirmDeleteModal'
import KpiCard from '../components/common/KpiCard'
import MessageComponent from '../components/MessageComponent'
import Pagination from '../components/common/Pagination'
import ScrollArea from '../components/common/ScrollArea'
import SkillExerciseActionModal from '../components/skill-exercises/SkillExerciseActionModal'
import SkillExerciseEditor from '../components/skill-exercises/SkillExerciseEditor'
import SkillExerciseGenerateModal from '../components/skill-exercises/SkillExerciseGenerateModal'
import SkillExercisePreview from '../components/skill-exercises/SkillExercisePreview'
import SkillExerciseTable from '../components/skill-exercises/SkillExerciseTable'
import { skillLabels, statusLabels } from '../components/skill-exercises/SkillExerciseStatusBadge'
import { useDebouncedSearch } from '../hooks/useDebouncedSearch'
import { toast } from '../lib/toast'
import { skillExerciseService } from '../services/skillExerciseService'
import { topicService } from '../services/topicService'
import { userService } from '../services/userService'
import { usePagination } from '../hooks/usePagination'
import type { CefrLevel, Topic } from '../types'
import type {
  ExerciseStatus,
  GrammarPoint,
  PracticeSkill,
  SkillExerciseDetail,
  SkillExerciseGenerationResponse,
  SkillExerciseSummary,
  SkillExerciseUpsertPayload,
} from '../skillExerciseTypes'

const CEFR_LEVELS: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1']

interface SkillExerciseManagementPageProps {
  /** Admins manage every exercise and publish; teachers author drafts and manage only their own. */
  isAdmin?: boolean
}

export default function SkillExerciseManagementPage({ isAdmin = true }: SkillExerciseManagementPageProps) {
  const [currentUserId, setCurrentUserId] = useState<number | null>(null)
  const [exercises, setExercises] = useState<SkillExerciseSummary[]>([])
  const [topics, setTopics] = useState<Topic[]>([])
  const [grammarPoints, setGrammarPoints] = useState<GrammarPoint[]>([])
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState<number | null>(null)
  const { page, size, setPage, setSize } = usePagination({ defaultSize: 20 })
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState(0)
  const [stats, setStats] = useState<{ total: number; published: number; draft: number }>({
    total: 0,
    published: 0,
    draft: 0,
  })
  const [statsLoading, setStatsLoading] = useState(false)
  const [skill, setSkill] = useState<PracticeSkill | ''>('')
  const [cefrLevel, setCefrLevel] = useState<CefrLevel | ''>('')
  const [status, setStatus] = useState<ExerciseStatus | ''>('')
  const [topicId, setTopicId] = useState<number | ''>('')
  const [grammarPointId, setGrammarPointId] = useState<number | ''>('')
  const [search, setSearch] = useState('')
  const [keyword, setKeyword] = useState('')
  const [editorOpen, setEditorOpen] = useState(false)
  const [editing, setEditing] = useState<SkillExerciseDetail | null>(null)
  const [preview, setPreview] = useState<SkillExerciseDetail | null>(null)
  const [generateOpen, setGenerateOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<SkillExerciseSummary | null>(null)
  const [actionTarget, setActionTarget] = useState<{ action: 'PUBLISH' | 'ARCHIVE'; exercise: SkillExerciseSummary } | null>(null)
  const [deleting, setDeleting] = useState(false)

  useDebouncedSearch(search, value => { setKeyword(value); setPage(0) })

  const filteredGrammarPoints = useMemo(
    () => grammarPoints.filter(point => !cefrLevel || point.cefrLevel === cefrLevel),
    [grammarPoints, cefrLevel]
  )

  const hasActiveFilter = Boolean(search || skill || cefrLevel || status || topicId || grammarPointId)

  const fetchStats = useCallback(async () => {
    try {
      setStatsLoading(true)
      const [totalRes, pubRes, draftRes] = await Promise.all([
        skillExerciseService.list({ size: 1 }),
        skillExerciseService.list({ size: 1, status: 'PUBLISHED' }),
        skillExerciseService.list({ size: 1, status: 'DRAFT' }),
      ])
      setStats({
        total: totalRes.totalElements || 0,
        published: pubRes.totalElements || 0,
        draft: draftRes.totalElements || 0,
      })
    } catch (err: any) {
      console.warn('Could not load exercise stats:', err?.message)
    } finally {
      setStatsLoading(false)
    }
  }, [])

  const loadCatalogs = useCallback(async () => {
    const [topicResult, grammarResult] = await Promise.allSettled([
      topicService.list({ page: 0, size: 100, isActive: true }),
      skillExerciseService.grammarPoints(),
    ])
    if (topicResult.status === 'fulfilled') setTopics(topicResult.value.content)
    if (grammarResult.status === 'fulfilled') setGrammarPoints(grammarResult.value)
    if (topicResult.status === 'rejected' || grammarResult.status === 'rejected') {
      toast.warning('Một phần danh mục chưa tải được. Hãy thử làm mới trang.')
    }
  }, [])

  const loadExercises = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await skillExerciseService.list({
        page, size, skill, cefrLevel, status, keyword,
        topicId: skill === 'GRAMMAR' ? '' : topicId,
        grammarPointId: skill === 'GRAMMAR' ? grammarPointId : '',
      })
      setExercises(response.content)
      setTotalPages(response.totalPages)
      setTotalElements(response.totalElements)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách bài luyện.')
    } finally {
      setLoading(false)
    }
  }, [page, size, skill, cefrLevel, status, keyword, topicId, grammarPointId])

  useEffect(() => { void loadCatalogs() }, [loadCatalogs])
  useEffect(() => { void loadExercises() }, [loadExercises])
  useEffect(() => { void fetchStats() }, [fetchStats])

  async function detail(id: number): Promise<SkillExerciseDetail | null> {
    try {
      return await skillExerciseService.get(id)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể tải chi tiết bài luyện.')
      return null
    }
  }

  async function openPreview(exercise: SkillExerciseSummary) {
    const value = await detail(exercise.id)
    if (value) setPreview(value)
  }

  useEffect(() => {
    if (isAdmin) return
    userService.getProfile().then(profile => setCurrentUserId(profile.id)).catch(() => setCurrentUserId(null))
  }, [isAdmin])

  /** Mirrors the backend rule: teachers only change the drafts they created. */
  const canModify = useCallback(
    (exercise: SkillExerciseSummary) =>
      isAdmin || (exercise.status === 'DRAFT' && currentUserId != null && exercise.createdById === currentUserId),
    [isAdmin, currentUserId],
  )

  async function openEdit(exercise: SkillExerciseSummary) {
    const value = await detail(exercise.id)
    if (value) { setEditing(value); setEditorOpen(true); setPreview(null) }
  }

  async function save(payload: SkillExerciseUpsertPayload) {
    const saved = editing
      ? await skillExerciseService.update(editing.id, payload)
      : await skillExerciseService.create(payload)
    const successMsg = editing?.status === 'PUBLISHED'
      ? `Đã tạo bản nháp phiên bản ${saved.version} (#${saved.id}).`
      : 'Đã lưu bản nháp bài luyện thành công.'
    toast.success(successMsg)
    setNotice(successMsg)
    setEditorOpen(false)
    setEditing(null)
    await loadExercises()
    void fetchStats()
  }

  async function generateAudio(id: number): Promise<SkillExerciseDetail> {
    const updated = await skillExerciseService.generateAudio(id)
    setEditing(current => current?.id === id ? updated : current)
    setPreview(current => current?.id === id ? updated : current)
    const msg = 'Đã sinh audio bài Nghe thành công.'
    toast.success(msg)
    setNotice(msg)
    await loadExercises()
    return updated
  }

  async function tableAudio(exercise: SkillExerciseSummary) {
    setBusyId(exercise.id)
    try { await generateAudio(exercise.id) }
    catch (err) { toast.error(err instanceof Error ? err.message : 'Không thể sinh audio.') }
    finally { setBusyId(null) }
  }

  async function publishExercise(exercise: SkillExerciseSummary) {
    setBusyId(exercise.id)
    try {
      const current = await skillExerciseService.get(exercise.id)
      if (!current.publishValidation.valid) {
        setActionTarget(null)
        setPreview(current)
        toast.warning('Bài luyện còn lỗi và chưa thể xuất bản.')
        return
      }
      await skillExerciseService.publish(exercise.id)
      const msg = `Đã xuất bản bài luyện "${exercise.title}" thành công.`
      toast.success(msg)
      setNotice(msg)
      setActionTarget(null)
      await loadExercises()
      void fetchStats()
    } catch (err) { toast.error(err instanceof Error ? err.message : 'Không thể xuất bản bài luyện.') }
    finally { setBusyId(null) }
  }

  async function archiveExercise(exercise: SkillExerciseSummary) {
    setBusyId(exercise.id)
    try {
      await skillExerciseService.archive(exercise.id)
      const msg = `Đã ẩn bài luyện "${exercise.title}".`
      toast.success(msg)
      setNotice(msg)
      setActionTarget(null)
      await loadExercises()
      void fetchStats()
    } catch (err) { toast.error(err instanceof Error ? err.message : 'Không thể ẩn bài luyện.') }
    finally { setBusyId(null) }
  }

  async function confirmDelete() {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await skillExerciseService.remove(deleteTarget.id)
      const msg = `Đã xóa bản nháp "${deleteTarget.title}" thành công.`
      toast.success(msg)
      setNotice(msg)
      setDeleteTarget(null)
      await loadExercises()
      void fetchStats()
    } catch (err) { toast.error(err instanceof Error ? err.message : 'Không thể xóa bản nháp.') }
    finally { setDeleting(false) }
  }

  function generated(response: SkillExerciseGenerationResponse) {
    void loadExercises()
    void fetchStats()
    if (response.generatedCount) {
      const msg = `Đã tạo ${response.generatedCount} bản nháp bằng AI thành công.`
      toast.success(msg)
      setNotice(msg)
    }
    if (response.failedCount) toast.warning(`${response.failedCount} bản không vượt qua kiểm tra chất lượng.`)
    if (response.warnings.length) toast.warning(`${response.warnings.length} bài Nghe cần sinh lại audio.`)
  }

  function resetFilters() {
    setSkill('')
    setCefrLevel('')
    setStatus('')
    setTopicId('')
    setGrammarPointId('')
    setSearch('')
    setKeyword('')
    setPage(0)
  }

  if (editorOpen) {
    return (
      <SkillExerciseEditor
        exercise={editing}
        topics={topics}
        grammarPoints={grammarPoints}
        onCancel={() => { setEditorOpen(false); setEditing(null) }}
        onSave={save}
        onGenerateAudio={generateAudio}
      />
    )
  }

  return (
    <div className="sm-page se-page">
      <MessageComponent type="error" message={error} onClose={() => setError('')} />
      <MessageComponent type="success" message={notice} onClose={() => setNotice('')} />

      <div className="sm-kpi-grid">
        <KpiCard
          icon={<BookOpen size={18} />}
          label="Tổng số bài luyện"
          value={statsLoading ? '—' : String(stats.total)}
          sub="Kho học liệu kỹ năng LRG"
        />
        <KpiCard
          icon={<CheckCircle2 size={18} />}
          label="Đã xuất bản (Published)"
          value={statsLoading ? '—' : String(stats.published)}
          sub="Hiển thị cho học viên làm bài"
        />
        <KpiCard
          icon={<FileEdit size={18} />}
          label="Bản nháp (Draft)"
          value={statsLoading ? '—' : String(stats.draft)}
          sub="Đang biên tập hoặc chờ duyệt"
        />
        <KpiCard
          icon={<Layers size={18} />}
          label="Kỹ năng phủ (LRG)"
          value="3/3"
          sub="Đọc hiểu • Nghe hiểu • Ngữ pháp"
        />
      </div>

      <section className="sm-card sm-list-card">
        <div className="sm-list-toolbar se-list-toolbar">
          <div className="sm-toolbar-filters se-toolbar-filters">
            <label className="sm-search-wrap se-search-wrap">
              <Search size={15} />
              <input
                type="search"
                placeholder="Tìm tiêu đề..."
                value={search}
                onChange={event => setSearch(event.target.value)}
              />
            </label>
            <select
              className="cm-select se-select se-select--skill"
              value={skill}
              onChange={event => {
                setSkill(event.target.value as PracticeSkill | '')
                setTopicId('')
                setGrammarPointId('')
                setPage(0)
              }}
            >
              <option value="">Tất cả kỹ năng</option>
              {(Object.keys(skillLabels) as PracticeSkill[]).map(value => (
                <option value={value} key={value}>
                  {skillLabels[value]}
                </option>
              ))}
            </select>
            <select
              className="cm-select se-select se-select--cefr"
              value={cefrLevel}
              onChange={event => {
                setCefrLevel(event.target.value as CefrLevel | '')
                setGrammarPointId('')
                setPage(0)
              }}
            >
              <option value="">Tất cả CEFR</option>
              {CEFR_LEVELS.map(value => (
                <option value={value} key={value}>
                  {value}
                </option>
              ))}
            </select>
            <select
              className="cm-select se-select se-select--status"
              value={status}
              onChange={event => {
                setStatus(event.target.value as ExerciseStatus | '')
                setPage(0)
              }}
            >
              <option value="">Tất cả trạng thái</option>
              {(Object.keys(statusLabels) as ExerciseStatus[]).map(value => (
                <option value={value} key={value}>
                  {statusLabels[value]}
                </option>
              ))}
            </select>
            {skill === 'GRAMMAR' ? (
              <select
                className="cm-select se-select se-select--topic"
                value={grammarPointId}
                onChange={event => {
                  setGrammarPointId(event.target.value ? Number(event.target.value) : '')
                  setPage(0)
                }}
              >
                <option value="">Tất cả chủ điểm</option>
                {filteredGrammarPoints.map(point => (
                  <option key={point.id} value={point.id}>
                    {point.nameVi}
                  </option>
                ))}
              </select>
            ) : (
              <select
                className="cm-select se-select se-select--topic"
                value={topicId}
                onChange={event => {
                  setTopicId(event.target.value ? Number(event.target.value) : '')
                  setPage(0)
                }}
              >
                <option value="">Tất cả chủ đề</option>
                {topics.map(topic => (
                  <option key={topic.id} value={topic.id}>
                    {topic.nameVi}
                  </option>
                ))}
              </select>
            )}
            {hasActiveFilter && (
              <button type="button" className="se-reset-filter" onClick={resetFilters} title="Đặt lại bộ lọc">
                <RotateCcw size={14} />
                <span>Xóa bộ lọc</span>
              </button>
            )}
          </div>

          <div className="sm-list-actions se-list-actions">
            <Button
              variant="outline"
              size="icon"
              title="Làm mới"
              aria-label="Làm mới danh sách bài luyện"
              disabled={loading}
              onClick={() => {
                void loadExercises()
                void fetchStats()
              }}
            >
              <RefreshCw size={15} className={loading ? 'cm-spin' : ''} />
            </Button>
            <Button
              variant="secondary"
              icon={<Sparkles size={16} />}
              onClick={() => setGenerateOpen(true)}
            >
              Sinh bằng AI
            </Button>
            <Button
              variant="primary"
              icon={<Plus size={16} />}
              onClick={() => {
                setEditing(null)
                setEditorOpen(true)
              }}
            >
              Tạo thủ công
            </Button>
          </div>
        </div>

        <ScrollArea direction="horizontal" className="sm-table-wrap">
          <SkillExerciseTable
            exercises={exercises}
            loading={loading}
            busyId={busyId}
            canPublish={isAdmin}
            canModify={canModify}
            onView={openPreview}
            onEdit={openEdit}
            onAudio={tableAudio}
            onPublish={exercise => setActionTarget({ action: 'PUBLISH', exercise })}
            onArchive={exercise => setActionTarget({ action: 'ARCHIVE', exercise })}
            onDelete={setDeleteTarget}
          />
        </ScrollArea>

        <Pagination
          page={page}
          totalPages={totalPages}
          totalElements={totalElements}
          itemName="bài luyện"
          loading={loading}
          size={size}
          onPageChange={setPage}
          onSizeChange={next => {
            setSize(next)
            setPage(0)
          }}
        />
      </section>

      {generateOpen && (
        <SkillExerciseGenerateModal
          topics={topics}
          grammarPoints={grammarPoints}
          onClose={() => setGenerateOpen(false)}
          onGenerated={generated}
        />
      )}
      {preview && (
        <SkillExercisePreview
          exercise={preview}
          onClose={() => setPreview(null)}
          onEdit={
            preview.status === 'ARCHIVED' || !canModify(preview)
              ? undefined
              : () => {
                  setEditing(preview)
                  setEditorOpen(true)
                  setPreview(null)
                }
          }
        />
      )}
      {actionTarget && (
        <SkillExerciseActionModal
          action={actionTarget.action}
          exercise={actionTarget.exercise}
          busy={busyId === actionTarget.exercise.id}
          onClose={() => setActionTarget(null)}
          onConfirm={() =>
            actionTarget.action === 'PUBLISH'
              ? void publishExercise(actionTarget.exercise)
              : void archiveExercise(actionTarget.exercise)
          }
        />
      )}
      <ConfirmDeleteModal
        isOpen={Boolean(deleteTarget)}
        title="Xóa bản nháp bài luyện"
        itemName={deleteTarget?.title ?? ''}
        isDeleting={deleting}
        onConfirm={confirmDelete}
        onCancel={() => !deleting && setDeleteTarget(null)}
      />
    </div>
  )
}
