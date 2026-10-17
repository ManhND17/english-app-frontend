import React from 'react'
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  FileText,
  Grid,
  Headphones,
  LucideIcon,
  Mic,
  SpellCheck,
  X,
} from 'lucide-react'
import type { CefrLevel, QuestionBankStats, QuestionSkill } from '../../types'

interface CefrSkillMatrixProps {
  stats: QuestionBankStats | null
  selectedLevel: CefrLevel | ''
  selectedSkill: QuestionSkill | ''
  onSelectCell: (level: CefrLevel, skill: QuestionSkill) => void
  onClearFilter: () => void
}

const CEFR_LEVELS: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']

const SKILLS: { key: QuestionSkill; label: string; icon: LucideIcon }[] = [
  { key: 'VOCABULARY', label: 'Từ vựng', icon: SpellCheck },
  { key: 'GRAMMAR', label: 'Ngữ pháp', icon: BookOpen },
  { key: 'READING', label: 'Đọc hiểu', icon: FileText },
  { key: 'LISTENING', label: 'Nghe hiểu', icon: Headphones },
  { key: 'PRONUNCIATION', label: 'Phát âm', icon: Mic },
]

export const CefrSkillMatrix: React.FC<CefrSkillMatrixProps> = ({
  stats,
  selectedLevel,
  selectedSkill,
  onSelectCell,
  onClearFilter,
}) => {
  const [isCollapsed, setIsCollapsed] = React.useState(false)

  // Map breakdown by `${level}_${skill}`
  const cellMap = React.useMemo(() => {
    const map = new Map<string, { active: number; inactive: number; total: number }>()
    if (stats?.breakdown) {
      stats.breakdown.forEach((item) => {
        const key = `${item.cefrLevel}_${item.skill}`
        map.set(key, {
          active: item.activeCount || 0,
          inactive: item.inactiveCount || 0,
          total: (item.activeCount || 0) + (item.inactiveCount || 0),
        })
      })
    }
    return map
  }, [stats])

  // Calculate totals by level (columns)
  const levelTotals = React.useMemo(() => {
    const totals: Record<string, { active: number; total: number }> = {}
    CEFR_LEVELS.forEach((lvl) => {
      let active = 0
      let total = 0
      SKILLS.forEach((sk) => {
        const cell = cellMap.get(`${lvl}_${sk.key}`)
        if (cell) {
          active += cell.active
          total += cell.total
        }
      })
      totals[lvl] = { active, total }
    })
    return totals
  }, [cellMap])

  // Calculate totals by skill (rows)
  const skillTotals = React.useMemo(() => {
    const totals: Record<string, { active: number; total: number }> = {}
    SKILLS.forEach((sk) => {
      let active = 0
      let total = 0
      CEFR_LEVELS.forEach((lvl) => {
        const cell = cellMap.get(`${lvl}_${sk.key}`)
        if (cell) {
          active += cell.active
          total += cell.total
        }
      })
      totals[sk.key] = { active, total }
    })
    return totals
  }, [cellMap])

  const hasActiveCellFilter = Boolean(selectedLevel && selectedSkill)

  return (
    <div className="pq-matrix-card">
      <div className="pq-matrix-header">
        <div className="pq-matrix-header-info">
          <div className="pq-matrix-title">
            <Grid size={18} className="pq-matrix-title-icon" />
            <span>Ma trận Phân bố Câu hỏi (CEFR × Kỹ năng)</span>
            <span className="pq-matrix-badge">6 × 5 = 30 Ô</span>
          </div>
          <p className="pq-matrix-subtitle">
            Bấm vào bất kỳ ô nào để lọc ngay danh sách câu hỏi theo bậc CEFR và kỹ năng tương ứng.
          </p>
        </div>

        <div className="pq-matrix-header-actions">
          {hasActiveCellFilter && (
            <button
              type="button"
              className="pq-matrix-clear-btn"
              onClick={onClearFilter}
              title="Xóa bộ lọc ô ma trận"
            >
              <X size={13} />
              <span>Bỏ lọc: Bậc {selectedLevel} • {SKILLS.find((s) => s.key === selectedSkill)?.label || selectedSkill}</span>
            </button>
          )}

          <button
            type="button"
            className="pq-matrix-toggle-btn"
            onClick={() => setIsCollapsed((prev) => !prev)}
            aria-label="Thu gọn/Mở rộng ma trận"
          >
            {isCollapsed ? <ChevronDown size={18} /> : <ChevronUp size={18} />}
            <span>{isCollapsed ? 'Mở rộng' : 'Thu gọn'}</span>
          </button>
        </div>
      </div>

      {!isCollapsed && (
        <div className="pq-matrix-body">
          <div className="pq-matrix-table-wrap">
            <table className="pq-matrix-table">
              <thead>
                <tr>
                  <th className="pq-matrix-th-corner">Kỹ năng / CEFR</th>
                  {CEFR_LEVELS.map((lvl) => {
                    const isColSelected = selectedLevel === lvl
                    return (
                      <th
                        key={lvl}
                        className={`pq-matrix-th-col ${isColSelected ? 'pq-matrix-th-col--active' : ''}`}
                      >
                        <span className={`pq-badge pq-badge--cefr pq-badge--${lvl.toLowerCase()}`}>
                          {lvl}
                        </span>
                      </th>
                    )
                  })}
                  <th className="pq-matrix-th-total">Tổng kỹ năng</th>
                </tr>
              </thead>
              <tbody>
                {SKILLS.map((sk) => {
                  const Icon = sk.icon
                  const isRowSelected = selectedSkill === sk.key
                  const rowTotal = skillTotals[sk.key] || { active: 0, total: 0 }

                  return (
                    <tr
                      key={sk.key}
                      className={isRowSelected ? 'pq-matrix-row--active' : ''}
                    >
                      <td className="pq-matrix-td-label">
                        <div className="pq-matrix-skill-label">
                          <Icon size={16} />
                          <span>{sk.label}</span>
                        </div>
                      </td>

                      {CEFR_LEVELS.map((lvl) => {
                        const cell = cellMap.get(`${lvl}_${sk.key}`) || { active: 0, inactive: 0, total: 0 }
                        const isCellSelected = selectedLevel === lvl && selectedSkill === sk.key
                        const isEmpty = cell.total === 0

                        return (
                          <td
                            key={lvl}
                            className={`pq-matrix-cell ${
                              isCellSelected ? 'pq-matrix-cell--selected' : ''
                            } ${isEmpty ? 'pq-matrix-cell--empty' : ''}`}
                            onClick={() => onSelectCell(lvl, sk.key)}
                            title={`${sk.label} - Bậc ${lvl}: ${cell.active} active${
                              cell.inactive > 0 ? `, ${cell.inactive} inactive` : ''
                            }. Click để lọc`}
                          >
                            <div className="pq-matrix-cell-content">
                              {isEmpty ? (
                                <span className="pq-matrix-cell-zero">0</span>
                              ) : (
                                <>
                                  <span className="pq-matrix-cell-active">{cell.active}</span>
                                  {cell.inactive > 0 && (
                                    <span className="pq-matrix-cell-inactive" title={`${cell.inactive} câu tạm tắt`}>
                                      +{cell.inactive}
                                    </span>
                                  )}
                                </>
                              )}
                            </div>
                          </td>
                        )
                      })}

                      <td className="pq-matrix-td-rowtotal">
                        <strong>{rowTotal.active}</strong>
                        {rowTotal.total > rowTotal.active && (
                          <span className="pq-matrix-subcount">/{rowTotal.total}</span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
              <tfoot>
                <tr>
                  <td className="pq-matrix-tf-label">Tổng theo bậc</td>
                  {CEFR_LEVELS.map((lvl) => {
                    const colTotal = levelTotals[lvl] || { active: 0, total: 0 }
                    return (
                      <td key={lvl} className="pq-matrix-tf-coltotal">
                        <strong>{colTotal.active}</strong>
                        {colTotal.total > colTotal.active && (
                          <span className="pq-matrix-subcount">/{colTotal.total}</span>
                        )}
                      </td>
                    )
                  })}
                  <td className="pq-matrix-tf-grandtotal">
                    <strong>{stats?.totalActive ?? 0}</strong>
                    {stats && stats.totalInactive > 0 && (
                      <span className="pq-matrix-subcount">/{(stats.totalActive + stats.totalInactive)}</span>
                    )}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          <div className="pq-matrix-legend">
            <div className="pq-matrix-legend-item">
              <span className="pq-matrix-legend-dot pq-matrix-legend-dot--active" />
              <span>Số câu đang kích hoạt (Active)</span>
            </div>
            <div className="pq-matrix-legend-item">
              <span className="pq-matrix-legend-dot pq-matrix-legend-dot--inactive" />
              <span>Số câu tạm tắt (Inactive)</span>
            </div>
            <div className="pq-matrix-legend-item">
              <span className="pq-matrix-legend-dot pq-matrix-legend-dot--selected" />
              <span>Ô đang được chọn làm bộ lọc</span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
