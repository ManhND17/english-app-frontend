import React from 'react'
import { Bot, CheckCircle2, RefreshCw, Sparkles, Users } from 'lucide-react'
import type { SpeakingScenarioStats as StatsType } from '../../types'

interface SpeakingScenarioStatsProps {
  stats: StatsType
  loading?: boolean
}

export const SpeakingScenarioStats: React.FC<SpeakingScenarioStatsProps> = ({
  stats,
  loading = false,
}) => {
  const activePercent = stats.total > 0 ? Math.round((stats.activeCount / stats.total) * 100) : 0

  return (
    <div className="sp-stats-grid">
      {/* Stat 1: Total Scenarios */}
      <div className="sp-stat-card">
        <div className="sp-stat-icon-wrap indigo">
          <Bot size={24} />
        </div>
        <div className="sp-stat-info">
          <span className="sp-stat-label">Tổng kịch bản AI</span>
          <strong className="sp-stat-value">
            {loading ? <RefreshCw size={20} className="sp-spin" /> : stats.total}
          </strong>
          <span className="sp-stat-sub">Kho tình huống đàm thoại</span>
        </div>
      </div>

      {/* Stat 2: Active Scenarios */}
      <div className="sp-stat-card">
        <div className="sp-stat-icon-wrap emerald">
          <CheckCircle2 size={24} />
        </div>
        <div className="sp-stat-info">
          <span className="sp-stat-label">Đang kích hoạt</span>
          <strong className="sp-stat-value">
            {loading ? <RefreshCw size={20} className="sp-spin" /> : stats.activeCount}
          </strong>
          <span className="sp-stat-sub">{activePercent}% sẵn sàng cho học viên</span>
        </div>
      </div>

      {/* Stat 3: Learner / Custom Scenarios */}
      <div className="sp-stat-card">
        <div className="sp-stat-icon-wrap amber">
          <Users size={24} />
        </div>
        <div className="sp-stat-info">
          <span className="sp-stat-label">Kịch bản học viên</span>
          <strong className="sp-stat-value">
            {loading ? <RefreshCw size={20} className="sp-spin" /> : stats.customCount}
          </strong>
          <span className="sp-stat-sub">Người học tự tạo theo ngữ cảnh</span>
        </div>
      </div>

      {/* Stat 4: CEFR Level Diversity */}
      <div className="sp-stat-card">
        <div className="sp-stat-icon-wrap purple">
          <Sparkles size={24} />
        </div>
        <div className="sp-stat-info">
          <span className="sp-stat-label">Trình độ CEFR</span>
          <strong className="sp-stat-value" style={{ fontSize: '1.25rem', display: 'flex', gap: '0.25rem', marginTop: '0.15rem' }}>
            <span className="sp-cefr-badge sp-cefr-a1" style={{ fontSize: '0.7rem', padding: '0.1rem 0.35rem' }}>A1</span>
            <span className="sp-cefr-badge sp-cefr-a2" style={{ fontSize: '0.7rem', padding: '0.1rem 0.35rem' }}>A2</span>
            <span className="sp-cefr-badge sp-cefr-b1" style={{ fontSize: '0.7rem', padding: '0.1rem 0.35rem' }}>B1</span>
            <span className="sp-cefr-badge sp-cefr-b2" style={{ fontSize: '0.7rem', padding: '0.1rem 0.35rem' }}>B2</span>
            <span className="sp-cefr-badge sp-cefr-c1" style={{ fontSize: '0.7rem', padding: '0.1rem 0.35rem' }}>C1</span>
            <span className="sp-cefr-badge sp-cefr-c2" style={{ fontSize: '0.7rem', padding: '0.1rem 0.35rem' }}>C2</span>
          </strong>
          <span className="sp-stat-sub">Phủ đủ các cấp độ từ cơ bản đến nâng cao</span>
        </div>
      </div>
    </div>
  )
}
