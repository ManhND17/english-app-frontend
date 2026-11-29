import React, { useCallback, useEffect, useState } from 'react'
import {
  CheckCircle,
  Clock,
  Download,
  Lock,
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
  Unlock,
  X,
  XCircle,
} from 'lucide-react'
import Button from '../components/common/Button'
import ConfirmDeleteModal from '../components/common/ConfirmDeleteModal'
import KpiCard from '../components/common/KpiCard'
import MessageComponent from '../components/MessageComponent'
import { SpeakingScenarioTable } from '../components/speaking/SpeakingScenarioTable'
import { SpeakingSessionReportsTable } from '../components/speaking/SpeakingSessionReportsTable'
import { SpeakingScenarioFormModal } from '../components/speaking/SpeakingScenarioFormModal'
import { SpeakingScenarioPreviewModal } from '../components/speaking/SpeakingScenarioPreviewModal'
import { SpeakingSessionReportModal } from '../components/speaking/SpeakingSessionReportModal'
import { AssignSpeakingScenarioModal } from '../components/speaking/AssignSpeakingScenarioModal'
import { SpeakingScenarioSimulatorModal } from '../components/speaking/SpeakingScenarioSimulatorModal'
import { formatHintPhrasesToJson, speakingService } from '../services/speakingService'
import { topicService } from '../services/topicService'
import { usePagination } from '../hooks/usePagination'
import type {
  CefrLevel,
  ScenarioReviewStatus,
  SpeakingReportSummary,
  SpeakingScenario,
  SpeakingScenarioFilterParams,
  SpeakingScenarioRequest,
  SpeakingScenarioStats as StatsType,
  Topic,
} from '../types'
import { currentUserId } from '../lib/currentUser'

export interface SpeakingScenarioManagementPageProps {
  canManage?: boolean
  /**
   * Admins change any scenario and review teacher submissions; a teacher sees published scenarios plus their own and
   * changes only their own, which wait for admin review.
   */
  isAdmin?: boolean
  onNavigate?: (key: string) => void
}

type ActiveTab = 'system' | 'custom' | 'reports'

const CEFR_LEVELS: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']

export default function SpeakingScenarioManagementPage({
  canManage = true,
  isAdmin = true,
}: SpeakingScenarioManagementPageProps) {
  const [activeTab, setActiveTab] = useState<ActiveTab>('system')
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  const [scenarios, setScenarios] = useState<SpeakingScenario[]>([])
  const [loading, setLoading] = useState(true)
  const [togglingId, setTogglingId] = useState<number | null>(null)

  const [reports, setReports] = useState<SpeakingReportSummary[]>([])
  const [reportsLoading, setReportsLoading] = useState(false)
  const { page: reportPage, size: reportSize, setPage: setReportPage, setSize: setReportSize } = usePagination({ defaultSize: 10 })
  const [reportTotalPages, setReportTotalPages] = useState(0)
  const [reportTotalElements, setReportTotalElements] = useState(0)

  const [selectedLevel, setSelectedLevel] = useState<CefrLevel | ''>('')
  const [selectedTopicId, setSelectedTopicId] = useState<number | ''>('')
  const [selectedStatus, setSelectedStatus] = useState<'' | 'true' | 'false'>('')
  const [selectedReview, setSelectedReview] = useState<ScenarioReviewStatus | ''>('')
  const [keyword, setKeyword] = useState('')
  const [debouncedKeyword, setDebouncedKeyword] = useState('')
  const { page, size, setPage, setSize } = usePagination({ defaultSize: 10 })
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState(0)

  const [topics, setTopics] = useState<Topic[]>([])
  const [stats, setStats] = useState<StatsType>({
    total: 0,
    activeCount: 0,
    inactiveCount: 0,
    customCount: 0,
    byLevel: { A1: 0, A2: 0, B1: 0, B2: 0, C1: 0, C2: 0 },
  })
  const [pendingCount, setPendingCount] = useState(0)

  const [formModalState, setFormModalState] = useState<{
    isOpen: boolean
    scenario: SpeakingScenario | null
  }>({
    isOpen: false,
    scenario: null,
  })
  const [previewScenario, setPreviewScenario] = useState<SpeakingScenario | null>(null)
  const [selectedReportSessionId, setSelectedReportSessionId] = useState<number | null>(null)
  const [deletingScenario, setDeletingScenario] = useState<SpeakingScenario | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const [assignScenario, setAssignScenario] = useState<SpeakingScenario | null>(null)
  const [simulatorScenario, setSimulatorScenario] = useState<SpeakingScenario | null>(null)
  const [approvingScenario, setApprovingScenario] = useState<SpeakingScenario | null>(null)
  const [isApproving, setIsApproving] = useState(false)
  const [rejectingScenario, setRejectingScenario] = useState<SpeakingScenario | null>(null)
  const [rejectNote, setRejectNote] = useState('')
  const [isRejecting, setIsRejecting] = useState(false)
  const [exportingCsv, setExportingCsv] = useState(false)

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedKeyword(keyword)
      setPage(0)
    }, 300)
    return () => clearTimeout(handler)
  }, [keyword])

  useEffect(() => {
    topicService
      .list({ size: 100, isActive: true })
      .then((res) => setTopics(res.content || []))
      .catch((err) => console.warn('Could not load topics:', err?.message))
  }, [])

  const fetchStats = useCallback(async () => {
    try {
      const total = (params: SpeakingScenarioFilterParams) =>
        speakingService.getScenarios({ ...params, size: 1 }).then((res) => res.totalElements || 0).catch(() => 0)
      const [sysTotal, activeTotal, pendingTotal, customTotal] = await Promise.all([
        total({ custom: false }),
        total({ custom: false, isActive: true }),
        total({ custom: false, reviewStatus: 'PENDING' }),
        isAdmin ? total({ custom: true }) : Promise.resolve(0),
      ])

      setStats({
        total: sysTotal,
        activeCount: activeTotal,
        inactiveCount: Math.max(0, sysTotal - activeTotal),
        customCount: customTotal,
        byLevel: { A1: 0, A2: 0, B1: 0, B2: 0, C1: 0, C2: 0 },
      })
      setPendingCount(pendingTotal)
    } catch (err: any) {
      console.warn('Could not load speaking scenario stats:', err?.message)
    }
  }, [isAdmin])

  useEffect(() => {
    fetchStats()
  }, [fetchStats])

  const fetchScenarios = useCallback(async () => {
    try {
      setLoading(true)
      setError('')
      const params: SpeakingScenarioFilterParams = {
        page,
        size,
        custom: activeTab === 'custom',
        reviewStatus: activeTab === 'custom' ? undefined : selectedReview || undefined,
        cefrLevel: selectedLevel || undefined,
        topicId: selectedTopicId !== '' ? selectedTopicId : undefined,
        isActive: selectedStatus === '' ? undefined : selectedStatus === 'true',
        title: debouncedKeyword.trim() || undefined,
        sort: 'id,desc',
      }

      const res = await speakingService.getScenarios(params)
      setScenarios(res.content || [])
      setTotalPages(res.totalPages || 0)
      setTotalElements(res.totalElements || 0)
    } catch (err: any) {
      setError(err?.message || 'Không thể tải danh sách kịch bản luyện nói')
    } finally {
      setLoading(false)
    }
  }, [page, size, activeTab, selectedLevel, selectedTopicId, selectedStatus, selectedReview, debouncedKeyword])

  const fetchReports = useCallback(async () => {
    try {
      setReportsLoading(true)
      setError('')
      const res = await speakingService.getReports({
        page: reportPage,
        size: reportSize,
        sort: 'endedAt,desc',
      })
      setReports(res.content || [])
      setReportTotalPages(res.totalPages || 0)
      setReportTotalElements(res.totalElements || 0)
    } catch (err: any) {
      setError(err?.message || 'Không thể tải danh sách báo cáo phiên luyện nói')
    } finally {
      setReportsLoading(false)
    }
  }, [reportPage, reportSize])

  useEffect(() => {
    if (activeTab === 'reports') {
      fetchReports()
    } else {
      fetchScenarios()
    }
  }, [activeTab, fetchScenarios, fetchReports])

  const me = currentUserId()
  /** Mirrors the backend rule; the backend still checks every change. */
  const canChange = (sc: SpeakingScenario) => canManage
    && (isAdmin || (me !== null && sc.ownerId == null && sc.createdById === me))
  const canDeleteScenario = (sc: SpeakingScenario) => activeTab === 'system' && canChange(sc)

  const handleToggleActive = async (sc: SpeakingScenario) => {
    if (!canChange(sc)) return
    const nextActive = !sc.isActive
    try {
      setTogglingId(sc.id)
      await speakingService.toggleActive(sc.id, nextActive)
      setScenarios((prev) =>
        prev.map((item) => (item.id === sc.id ? { ...item, isActive: nextActive } : item))
      )
      setNotice(
        nextActive
          ? `Đã mở lại kịch bản "${sc.titleVi}".`
          : `Đã tạm ngưng kịch bản "${sc.titleVi}".`
      )
      fetchStats()
    } catch (err: any) {
      setError(err?.message || 'Lỗi khi cập nhật trạng thái kịch bản.')
    } finally {
      setTogglingId(null)
    }
  }

  const handleDeleteConfirm = async () => {
    if (!deletingScenario) return
    try {
      setIsDeleting(true)
      await speakingService.deleteScenario(deletingScenario.id)
      setNotice(`Đã xóa kịch bản "${deletingScenario.titleVi}".`)
      setDeletingScenario(null)
      fetchScenarios()
      fetchStats()
    } catch (err: any) {
      setError(err?.message || 'Không thể xóa kịch bản.')
    } finally {
      setIsDeleting(false)
    }
  }

  const handleOpenCreate = () => {
    setFormModalState({ isOpen: true, scenario: null })
  }

  const handlePreview = (sc: SpeakingScenario) => {
    setPreviewScenario(sc)
  }

  const handleEdit = (sc: SpeakingScenario) => {
    setFormModalState({ isOpen: true, scenario: sc })
  }

  const handleViewReport = (sessionId: number) => {
    setSelectedReportSessionId(sessionId)
  }

  const handleSaved = (saved: SpeakingScenario, isCreate: boolean) => {
    const action = isCreate ? `Đã tạo kịch bản "${saved.titleVi}"` : `Đã cập nhật kịch bản "${saved.titleVi}"`
    setNotice(saved.reviewStatus === 'PENDING' ? `${action}, đang chờ quản trị viên duyệt.` : `${action}.`)
    fetchScenarios()
    fetchStats()
  }

  const handleReview = async (sc: SpeakingScenario, decision: 'approve' | 'reject') => {
    if (decision === 'reject') {
      setRejectNote('')
      setRejectingScenario(sc)
      return
    }
    try {
      setError('')
      await speakingService.approveScenario(sc.id)
      setNotice(`Đã duyệt và công bố kịch bản "${sc.titleVi}".`)
      fetchScenarios()
      fetchStats()
    } catch (err: any) {
      setError(err?.message || 'Không thể duyệt kịch bản.')
    }
  }

  const handleConfirmReject = async () => {
    if (!rejectingScenario || !rejectNote.trim()) return
    try {
      setIsRejecting(true)
      setError('')
      await speakingService.rejectScenario(rejectingScenario.id, rejectNote.trim())
      setNotice(`Đã từ chối kịch bản "${rejectingScenario.titleVi}".`)
      setRejectingScenario(null)
      fetchScenarios()
      fetchStats()
    } catch (err: any) {
      setError(err?.message || 'Không thể từ chối kịch bản.')
    } finally {
      setIsRejecting(false)
    }
  }

  const handleConfirmApprove = async () => {
    if (!approvingScenario) return
    try {
      setIsApproving(true)
      setError('')
      const payload: SpeakingScenarioRequest = {
        titleVi: approvingScenario.titleVi,
        titleEn: approvingScenario.titleEn || approvingScenario.titleVi,
        contextDescription: approvingScenario.contextDescription || '',
        aiRoleName: approvingScenario.aiRoleName || 'AI Assistant',
        aiRoleAvatarUrl:
          approvingScenario.aiRoleAvatarUrl ||
          'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100',
        aiSystemPrompt:
          approvingScenario.aiSystemPrompt ||
          'You are a friendly conversation partner assisting the student in speaking English naturally.',
        goalDescription: approvingScenario.goalDescription || '',
        cefrLevel: approvingScenario.cefrLevel || 'A1',
        topicId: approvingScenario.topicId,
        hintPhrasesJson: formatHintPhrasesToJson(approvingScenario.hintPhrases || []),
        isActive: true,
      }
      await speakingService.createScenario(payload)
      setNotice(
        `Đã phê duyệt kịch bản "${approvingScenario.titleVi}" thành kịch bản hệ thống chính thức.`
      )
      setApprovingScenario(null)
      fetchScenarios()
      fetchStats()
    } catch (err: any) {
      setError(err?.message || 'Không thể phê duyệt kịch bản học viên.')
    } finally {
      setIsApproving(false)
    }
  }

  const handleExportReportsCsv = async () => {
    try {
      setExportingCsv(true)
      setError('')
      const res = await speakingService.getReports({ size: 500, sort: 'endedAt,desc' })
      const list = res.content && res.content.length > 0 ? res.content : reports
      if (!list || list.length === 0) {
        setError('Chưa có dữ liệu báo cáo để xuất file.')
        return
      }

      const headers = [
        'Mã phiên',
        'Mã kịch bản',
        'Tên kịch bản (VI)',
        'Tên kịch bản (EN)',
        'Trình độ CEFR',
        'Thời gian bắt đầu',
        'Thời gian hoàn thành',
        'Số gợi ý đã dùng',
        'Điểm lưu loát (Fluency)',
        'Điểm hoàn thành nhiệm vụ (Task)',
        'Điểm ngữ điệu (Intonation)',
        'XP thưởng',
      ]

      const escapeCsv = (val: any) => `"${String(val ?? '').replace(/"/g, '""')}"`

      const rows = list.map((r) => [
        escapeCsv(r.sessionId),
        escapeCsv(r.scenarioId ?? ''),
        escapeCsv(r.scenarioTitleVi ?? ''),
        escapeCsv(r.scenarioTitleEn ?? ''),
        escapeCsv(r.cefrLevel ?? ''),
        escapeCsv(r.startedAt ? new Date(r.startedAt).toLocaleString('vi-VN') : ''),
        escapeCsv(r.endedAt ? new Date(r.endedAt).toLocaleString('vi-VN') : ''),
        escapeCsv(r.hintUsedCount ?? 0),
        escapeCsv(r.fluencyScore !== null && r.fluencyScore !== undefined ? r.fluencyScore : ''),
        escapeCsv(
          r.taskCompletionScore !== null && r.taskCompletionScore !== undefined
            ? r.taskCompletionScore
            : ''
        ),
        escapeCsv(
          r.intonationScore !== null && r.intonationScore !== undefined ? r.intonationScore : ''
        ),
        escapeCsv(r.xpEarned ?? 0),
      ])

      const csvContent = [headers.join(','), ...rows.map((row) => row.join(','))].join('\r\n')
      const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      const nowStr = new Date().toISOString().slice(0, 10)
      link.href = url
      link.setAttribute('download', `speaking_reports_${nowStr}.csv`)
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)

      setNotice(`Đã xuất thành công ${list.length} báo cáo phiên luyện nói ra file CSV.`)
    } catch (err: any) {
      setError(err?.message || 'Không thể xuất báo cáo ra file CSV.')
    } finally {
      setExportingCsv(false)
    }
  }

  return (
    <div className="sm-page">
      <MessageComponent type="error" message={error} onClose={() => setError('')} />
      <MessageComponent type="success" message={notice} onClose={() => setNotice('')} />

      <div className="sm-kpi-grid">
        <KpiCard
          icon={<MessageSquare size={18} />}
          label="Tổng kịch bản"
          value={String(stats.total)}
          sub={isAdmin ? 'Kịch bản hệ thống' : 'Đã công bố và của bạn'}
        />
        <KpiCard
          icon={<Unlock size={18} />}
          label="Đang mở"
          value={String(stats.activeCount)}
          sub="Trong danh sách đang hiển thị"
        />
        <KpiCard
          icon={<Lock size={18} />}
          label="Tạm ngưng"
          value={String(stats.inactiveCount)}
          sub="Trong danh sách đang hiển thị"
        />
        <KpiCard
          icon={<Clock size={18} />}
          label="Chờ duyệt"
          value={String(pendingCount)}
          sub={isAdmin ? 'Giáo viên gửi lên' : 'Kịch bản bạn đã gửi'}
        />
      </div>

      <section className="sm-card sm-list-card">
        <div className="sm-subnav-bar">
          <div className="sm-subnav-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'system'}
              className={`sm-subnav-tab ${activeTab === 'system' ? 'active' : ''}`}
              onClick={() => {
                setActiveTab('system')
                setPage(0)
              }}
            >
              <span>Kịch bản hệ thống</span>
              <span className="sm-subnav-badge">{stats.total}</span>
            </button>

            {isAdmin && (
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'custom'}
                className={`sm-subnav-tab ${activeTab === 'custom' ? 'active' : ''}`}
                onClick={() => {
                  setActiveTab('custom')
                  setPage(0)
                }}
              >
                <span>Kịch bản học viên</span>
                <span className="sm-subnav-badge">{stats.customCount}</span>
              </button>
            )}

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'reports'}
              className={`sm-subnav-tab ${activeTab === 'reports' ? 'active' : ''}`}
              onClick={() => {
                setActiveTab('reports')
                setReportPage(0)
              }}
            >
              <span>Báo cáo đánh giá phiên</span>
            </button>
          </div>
        </div>

        <div className="sm-list-toolbar">
          <div className="sm-toolbar-filters">
            {activeTab !== 'reports' && (
              <>
                <label className="sm-search-wrap">
                  <Search size={15} />
                  <input
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    placeholder="Tìm tên kịch bản, nhân vật..."
                    aria-label="Tìm kiếm kịch bản"
                  />
                </label>

                <select
                  className="cm-select"
                  value={selectedStatus}
                  aria-label="Lọc theo trạng thái"
                  onChange={(e) => {
                    setSelectedStatus(e.target.value as '' | 'true' | 'false')
                    setPage(0)
                  }}
                >
                  <option value="">Tất cả trạng thái</option>
                  <option value="true">Đang mở</option>
                  <option value="false">Tạm ngưng</option>
                </select>

                {activeTab === 'system' && (
                  <select
                    className="cm-select"
                    value={selectedReview}
                    aria-label="Lọc theo trạng thái duyệt"
                    onChange={(e) => {
                      setSelectedReview(e.target.value as ScenarioReviewStatus | '')
                      setPage(0)
                    }}
                  >
                    <option value="">Tất cả trạng thái duyệt</option>
                    <option value="PENDING">Chờ duyệt</option>
                    <option value="APPROVED">Đã công bố</option>
                    <option value="REJECTED">Bị từ chối</option>
                  </select>
                )}

                <select
                  className="cm-select"
                  value={selectedLevel}
                  aria-label="Lọc theo trình độ"
                  onChange={(e) => {
                    setSelectedLevel(e.target.value as CefrLevel | '')
                    setPage(0)
                  }}
                >
                  <option value="">Tất cả trình độ</option>
                  {CEFR_LEVELS.map((level) => (
                    <option key={level} value={level}>
                      CEFR {level}
                    </option>
                  ))}
                </select>

                <select
                  className="cm-select"
                  value={selectedTopicId}
                  aria-label="Lọc theo chủ đề"
                  onChange={(e) => {
                    setSelectedTopicId(e.target.value === '' ? '' : Number(e.target.value))
                    setPage(0)
                  }}
                >
                  <option value="">Tất cả chủ đề</option>
                  {topics.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.nameVi || t.nameEn}
                    </option>
                  ))}
                </select>
              </>
            )}
            {activeTab === 'reports' && (
              <span style={{ fontSize: '13.5px', color: '#64748b', fontWeight: 500 }}>
                Hiển thị kết quả chấm điểm và lịch sử đàm thoại của học viên
              </span>
            )}
          </div>

          <div className="sm-list-actions">
            {activeTab === 'reports' && (
              <Button
                variant="outline"
                icon={<Download size={15} />}
                onClick={handleExportReportsCsv}
                loading={exportingCsv}
                loadingText="Đang xuất..."
                disabled={reportsLoading || (reports.length === 0 && reportTotalElements === 0)}
              >
                Xuất báo cáo (CSV)
              </Button>
            )}

            <Button
              variant="outline"
              size="icon"
              title="Làm mới"
              aria-label="Làm mới"
              disabled={loading || reportsLoading}
              onClick={() => {
                if (activeTab === 'reports') fetchReports()
                else fetchScenarios()
                fetchStats()
              }}
            >
              <RefreshCw size={15} className={loading || reportsLoading ? 'cm-spin' : ''} />
            </Button>

            {canManage && activeTab !== 'reports' && (
              <Button
                variant="primary"
                icon={<Plus size={16} />}
                onClick={handleOpenCreate}
              >
                Thêm kịch bản
              </Button>
            )}
          </div>
        </div>

        {/* Table Content */}
        {activeTab === 'reports' ? (
          <SpeakingSessionReportsTable
            reports={reports}
            loading={reportsLoading}
            page={reportPage}
            size={reportSize}
            totalPages={reportTotalPages}
            totalElements={reportTotalElements}
            onPageChange={setReportPage}
            onSizeChange={(newSize) => {
              setReportSize(newSize)
              setReportPage(0)
            }}
            onViewReport={handleViewReport}
          />
        ) : (
          <SpeakingScenarioTable
            scenarios={scenarios}
            loading={loading}
            page={page}
            size={size}
            totalPages={totalPages}
            totalElements={totalElements}
            topics={topics}
            togglingId={togglingId}
            canManage={canManage}
            canChange={canChange}
            canDelete={canDeleteScenario}
            isCustomTab={activeTab === 'custom'}
            onPageChange={setPage}
            onSizeChange={(newSize) => {
              setSize(newSize)
              setPage(0)
            }}
            onToggleActive={handleToggleActive}
            onPreview={handlePreview}
            onEdit={handleEdit}
            onDelete={setDeletingScenario}
            onApproveCustom={isAdmin ? setApprovingScenario : undefined}
            onReview={isAdmin ? handleReview : undefined}
          />
        )}
      </section>

      <SpeakingScenarioFormModal
        isOpen={formModalState.isOpen}
        scenario={formModalState.scenario}
        topics={topics}
        onClose={() => setFormModalState({ isOpen: false, scenario: null })}
        onSaved={handleSaved}
        requiresReview={!isAdmin}
      />

      <SpeakingScenarioPreviewModal
        scenario={previewScenario}
        topicName={
          previewScenario?.topicId
            ? topics.find((t) => t.id === previewScenario.topicId)?.nameVi || `Chủ đề #${previewScenario.topicId}`
            : undefined
        }
        canManage={canManage}
        canEdit={previewScenario ? canChange(previewScenario) : false}
        onClose={() => setPreviewScenario(null)}
        onEdit={(sc) => setFormModalState({ isOpen: true, scenario: sc })}
        onAssign={previewScenario?.reviewStatus === 'APPROVED' ? setAssignScenario : undefined}
        onSimulate={(sc) => setSimulatorScenario(sc)}
      />

      <AssignSpeakingScenarioModal
        scenario={assignScenario}
        isOpen={Boolean(assignScenario)}
        onClose={() => setAssignScenario(null)}
        onSuccess={(courseName) =>
          setNotice(`Đã giao bài tập "${assignScenario?.titleVi}" cho khóa học "${courseName}" thành công.`)
        }
      />

      <SpeakingScenarioSimulatorModal
        scenario={simulatorScenario}
        isOpen={Boolean(simulatorScenario)}
        onClose={() => setSimulatorScenario(null)}
      />

      <SpeakingSessionReportModal
        sessionId={selectedReportSessionId}
        onClose={() => setSelectedReportSessionId(null)}
      />

      {approvingScenario && (
        <div
          className="cc-modal-backdrop"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !isApproving) setApprovingScenario(null)
          }}
        >
          <section
            className="cc-modal cf-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="sm-approve-title"
            style={{ maxWidth: '520px', width: '100%' }}
          >
            <header className="cf-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <CheckCircle size={18} style={{ color: '#16a34a' }} />
                <h2 id="sm-approve-title" style={{ fontSize: '17px', fontWeight: 700 }}>
                  Phê duyệt kịch bản học viên
                </h2>
              </div>
              <button
                type="button"
                className="cc-modal-close"
                aria-label="Đóng"
                disabled={isApproving}
                onClick={() => setApprovingScenario(null)}
              >
                <X size={18} />
              </button>
            </header>

            <div className="cf-modal-body" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <p style={{ margin: 0, fontSize: '14px', color: '#334155', lineHeight: 1.5 }}>
                Bạn có chắc chắn muốn duyệt kịch bản <strong>"{approvingScenario.titleVi}"</strong> do học viên tạo để đưa lên thành kịch bản hệ thống chính thức?
              </p>
              <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '8px', padding: '10px 14px', fontSize: '13px', color: '#166534' }}>
                Sau khi duyệt, kịch bản sẽ được công khai và hiển thị trong danh sách <strong>Kịch bản hệ thống</strong> cho toàn bộ học viên cùng luyện tập.
              </div>
            </div>

            <footer className="cc-modal-footer">
              <Button variant="secondary" disabled={isApproving} onClick={() => setApprovingScenario(null)}>
                Hủy
              </Button>
              <Button
                variant="primary"
                icon={<CheckCircle size={15} />}
                loading={isApproving}
                loadingText="Đang phê duyệt..."
                onClick={handleConfirmApprove}
              >
                Phê duyệt kịch bản
              </Button>
            </footer>
          </section>
        </div>
      )}

      {rejectingScenario && (
        <div
          className="cc-modal-backdrop"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !isRejecting) setRejectingScenario(null)
          }}
        >
          <section
            className="cc-modal cf-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="sm-reject-title"
            style={{ maxWidth: '520px', width: '100%' }}
          >
            <header className="cf-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <XCircle size={18} style={{ color: '#dc2626' }} />
                <h2 id="sm-reject-title" style={{ fontSize: '17px', fontWeight: 700 }}>
                  Từ chối kịch bản
                </h2>
              </div>
              <button
                type="button"
                className="cc-modal-close"
                aria-label="Đóng"
                disabled={isRejecting}
                onClick={() => setRejectingScenario(null)}
              >
                <X size={18} />
              </button>
            </header>

            <div className="cf-modal-body" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <p style={{ margin: 0, fontSize: '14px', color: '#334155', lineHeight: 1.5 }}>
                Kịch bản <strong>"{rejectingScenario.titleVi}"</strong>
                {rejectingScenario.createdByName ? ` của ${rejectingScenario.createdByName}` : ''} sẽ không được công bố.
                Giáo viên thấy lý do và có thể sửa rồi gửi lại.
              </p>
              <label htmlFor="sm-reject-note" style={{ fontSize: '13px', fontWeight: 600, color: '#334155' }}>
                Lý do từ chối
              </label>
              <textarea
                id="sm-reject-note"
                className="cm-textarea"
                rows={4}
                maxLength={500}
                value={rejectNote}
                disabled={isRejecting}
                onChange={(e) => setRejectNote(e.target.value)}
                placeholder="Ví dụ: Mục tiêu đàm thoại chưa rõ, gợi ý câu chưa phù hợp trình độ..."
              />
            </div>

            <footer className="cc-modal-footer">
              <Button variant="secondary" disabled={isRejecting} onClick={() => setRejectingScenario(null)}>
                Hủy
              </Button>
              <Button
                variant="danger"
                icon={<XCircle size={15} />}
                loading={isRejecting}
                loadingText="Đang từ chối..."
                disabled={!rejectNote.trim()}
                onClick={handleConfirmReject}
              >
                Từ chối
              </Button>
            </footer>
          </section>
        </div>
      )}

      {deletingScenario && (
        <ConfirmDeleteModal
          isOpen={Boolean(deletingScenario)}
          title="Xóa kịch bản luyện nói"
          itemName={`kịch bản "${deletingScenario.titleVi}"`}
          isDeleting={isDeleting}
          onConfirm={handleDeleteConfirm}
          onCancel={() => setDeletingScenario(null)}
        />
      )}
    </div>
  )
}
