import React from 'react'
import type { QuestionBankStats } from '../../types'
import { formatNumber } from '../../utils/format'

interface PlacementQuestionStatsProps {
  stats: QuestionBankStats | null
  loading?: boolean
}

export const PlacementQuestionStats: React.FC<PlacementQuestionStatsProps> = ({ stats, loading = false }) => {
  const total = stats ? stats.totalActive + stats.totalInactive : 0
  const activePct = total > 0 && stats ? Math.round((stats.totalActive / total) * 100) : null
  const skillsCovered = stats?.bySkill ? Object.keys(stats.bySkill).length : 0

  return (
    <div className="pq-kpis">
      <div className="pq-kpi">
        <span className="pq-kpi-label">Tổng câu hỏi</span>
        <strong className="pq-kpi-value">{stats && !loading ? formatNumber(total) : '—'}</strong>
      </div>
      <div className="pq-kpi">
        <div className="pq-kpi-head">
          <span className="pq-kpi-label">Đang kích hoạt</span>
          {activePct !== null && !loading && <span className="pq-kpi-pill pq-kpi-pill--ok">{activePct}%</span>}
        </div>
        <strong className="pq-kpi-value">{stats && !loading ? formatNumber(stats.totalActive) : '—'}</strong>
      </div>
      <div className="pq-kpi">
        <span className="pq-kpi-label">Tạm tắt</span>
        <strong className="pq-kpi-value">{stats && !loading ? formatNumber(stats.totalInactive) : '—'}</strong>
      </div>
      <div className="pq-kpi">
        <span className="pq-kpi-label">Kỹ năng phủ</span>
        <strong className="pq-kpi-value">{stats && !loading ? `${skillsCovered}/5` : '—'}</strong>
      </div>
    </div>
  )
}
