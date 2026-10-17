import React from 'react'
import { CheckCircle2, FileSpreadsheet, Layers, XCircle } from 'lucide-react'
import KpiCard from '../common/KpiCard'
import type { QuestionBankStats } from '../../types'

interface PlacementQuestionStatsProps {
  stats: QuestionBankStats | null
  loading?: boolean
}

export const PlacementQuestionStats: React.FC<PlacementQuestionStatsProps> = ({ stats, loading = false }) => {
  const total = stats ? stats.totalActive + stats.totalInactive : 0
  const activePercentage = total > 0 && stats ? Math.round((stats.totalActive / total) * 100) : 0
  const skillsCovered = stats && stats.bySkill ? Object.keys(stats.bySkill).length : 5

  return (
    <div className="sm-kpi-grid">
      <KpiCard
        icon={<FileSpreadsheet size={18} />}
        label="Tổng câu hỏi trong đề"
        value={stats && !loading ? String(total) : '—'}
        sub={stats ? `${stats.totalActive} kích hoạt • ${stats.totalInactive} tạm tắt` : 'Đang tải dữ liệu...'}
      />
      <KpiCard
        icon={<CheckCircle2 size={18} />}
        label="Đang kích hoạt (Active)"
        value={stats && !loading ? String(stats.totalActive) : '—'}
        progress={activePercentage}
        sub={stats && total > 0 ? `${activePercentage}% tổng số câu hỏi` : 'Đưa vào bài thi phân loại'}
      />
      <KpiCard
        icon={<XCircle size={18} />}
        label="Tạm vô hiệu hóa"
        value={stats && !loading ? String(stats.totalInactive) : '—'}
        sub="Đã rút khỏi vòng quay làm bài"
      />
      <KpiCard
        icon={<Layers size={18} />}
        label="Độ phủ 5 Kỹ năng"
        value={stats && !loading ? `${skillsCovered}/5` : '5/5'}
        sub="Từ vựng, Ngữ pháp, Đọc, Nghe, Phát âm"
      />
    </div>
  )
}
