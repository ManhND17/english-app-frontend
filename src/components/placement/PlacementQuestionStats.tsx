import React from 'react'
import {
  BookOpen,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Headphones,
  Plus,
  RefreshCw,
  Sparkles,
  Upload,
  XCircle,
} from 'lucide-react'
import Button from '../common/Button'
import type { QuestionBankStats } from '../../types'

interface PlacementQuestionStatsProps {
  stats: QuestionBankStats | null
  statsLoading: boolean
  generatingAudio: boolean
  onRefresh: () => void
  onGenerateAudio: () => void
  onOpenCreate: () => void
  onOpenImport: () => void
  onExportCsv: () => void
  /** false = read-only (teacher): no audio generation, import or create. */
  canManage?: boolean
}

export const PlacementQuestionStats: React.FC<PlacementQuestionStatsProps> = ({
  stats,
  statsLoading,
  generatingAudio,
  onRefresh,
  onGenerateAudio,
  onOpenCreate,
  onOpenImport,
  onExportCsv,
  canManage = true,
}) => {
  const total = stats ? stats.totalActive + stats.totalInactive : 0
  const activePercentage = total > 0 && stats ? Math.round((stats.totalActive / total) * 100) : 0

  return (
    <div className="pq-stats-container">
      {/* Top action bar */}
      <div className="pq-actions-bar">
        <div className="pq-actions-left">
          <Button
            variant="secondary"
            onClick={onRefresh}
            disabled={statsLoading}
            className="pq-btn-refresh"
          >
            <RefreshCw size={15} className={statsLoading ? 'spin' : ''} />
            <span>Làm mới thống kê</span>
          </Button>

          {canManage && <Button
            variant="secondary"
            onClick={onGenerateAudio}
            disabled={generatingAudio}
            title="Duyệt qua các câu hỏi Listening chưa có audio URL HTTPS và tạo tự động qua Azure TTS"
          >
            {generatingAudio ? (
              <>
                <RefreshCw size={15} className="spin" />
                <span>Đang tạo Audio TTS...</span>
              </>
            ) : (
              <>
                <Sparkles size={15} />
                <span>Sinh Audio Listening (Azure TTS)</span>
              </>
            )}
          </Button>}
        </div>

        <div className="pq-actions-right">
          <Button
            variant="secondary"
            onClick={onExportCsv}
            title="Xuất toàn bộ câu hỏi ra định dạng CSV"
          >
            <Download size={15} />
            <span>Xuất CSV</span>
          </Button>

          {canManage && <>
          <Button
            variant="secondary"
            onClick={onOpenImport}
            title="Nhập danh sách câu hỏi hàng loạt từ file CSV"
          >
            <Upload size={15} />
            <span>Import CSV</span>
          </Button>

          <Button
            variant="primary"
            onClick={onOpenCreate}
            className="pq-btn-create"
          >
            <Plus size={16} />
            <span>Thêm câu hỏi mới</span>
          </Button>
          </>}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="pq-kpi-grid">
        <div className="pq-kpi-card">
          <div className="pq-kpi-head">
            <span className="pq-kpi-label">Tổng câu hỏi trong đề</span>
            <div className="pq-kpi-icon pq-kpi-icon--blue">
              <FileSpreadsheet size={18} />
            </div>
          </div>
          <strong className="pq-kpi-value">{stats ? total : '—'}</strong>
          <span className="pq-kpi-sub">
            {stats ? `${stats.totalActive} kích hoạt, ${stats.totalInactive} tạm tắt` : 'Đang tải dữ liệu...'}
          </span>
        </div>

        <div className="pq-kpi-card">
          <div className="pq-kpi-head">
            <span className="pq-kpi-label">Đang kích hoạt (Active)</span>
            <div className="pq-kpi-icon pq-kpi-icon--emerald">
              <CheckCircle2 size={18} />
            </div>
          </div>
          <strong className="pq-kpi-value">{stats ? stats.totalActive : '—'}</strong>
          <span className="pq-kpi-sub">
            {stats && total > 0 ? `${activePercentage}% tổng số câu hỏi` : 'Được đưa vào bài thi phân loại'}
          </span>
        </div>

        <div className="pq-kpi-card">
          <div className="pq-kpi-head">
            <span className="pq-kpi-label">Tạm vô hiệu hóa</span>
            <div className="pq-kpi-icon pq-kpi-icon--amber">
              <XCircle size={18} />
            </div>
          </div>
          <strong className="pq-kpi-value">{stats ? stats.totalInactive : '—'}</strong>
          <span className="pq-kpi-sub">Đã rút khỏi vòng quay làm bài</span>
        </div>

        <div className="pq-kpi-card">
          <div className="pq-kpi-head">
            <span className="pq-kpi-label">Độ phủ 5 Kỹ năng</span>
            <div className="pq-kpi-icon pq-kpi-icon--purple">
              <BookOpen size={18} />
            </div>
          </div>
          <strong className="pq-kpi-value">
            {stats && stats.bySkill ? Object.keys(stats.bySkill).length : 5}/5
          </strong>
          <span className="pq-kpi-sub">Từ vựng, Ngữ pháp, Đọc, Nghe, Phát âm</span>
        </div>
      </div>
    </div>
  )
}
