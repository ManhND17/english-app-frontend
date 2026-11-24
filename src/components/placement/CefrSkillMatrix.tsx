import React from 'react'
import { BookOpen, FileText, Headphones, type LucideIcon, Mic, SpellCheck, X } from 'lucide-react'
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
  const cellMap = React.useMemo(() => {
    const map = new Map<string, { active: number; inactive: number; total: number }>()
    stats?.breakdown?.forEach((item) => {
      const key = `${item.cefrLevel}_${item.skill}`
      map.set(key, {
        active: item.activeCount || 0,
        inactive: item.inactiveCount || 0,
        total: (item.activeCount || 0) + (item.inactiveCount || 0),
      })
    })
    return map
  }, [stats])

  const maxActive = React.useMemo(() => {
    let max = 1
    cellMap.forEach((cell) => {
      if (cell.active > max) max = cell.active
    })
    return max
  }, [cellMap])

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

  const hasActiveFilter = Boolean(selectedLevel || selectedSkill)

  return (
    <section className="pq-matrix-card">
      <div className="pq-matrix-header">
        <h2 className="pq-matrix-title">Phân bố theo CEFR &amp; Kỹ năng</h2>
        <div className="pq-matrix-header-right">
          <span className="pq-matrix-note">Đang bật / Tổng</span>
          {hasActiveFilter && (
            <button type="button" className="pq-clear-pill" onClick={onClearFilter}>
              <X size={13} />
              <span>
                Bỏ lọc{selectedLevel ? ` · ${selectedLevel}` : ''}
                {selectedSkill ? ` · ${SKILLS.find((s) => s.key === selectedSkill)?.label ?? selectedSkill}` : ''}
              </span>
            </button>
          )}
        </div>
      </div>

      <div className="pq-matrix-table-wrap">
        <table className="pq-matrix-table">
          <thead>
            <tr>
              <th className="pq-matrix-th-corner">Kỹ năng</th>
              {CEFR_LEVELS.map((lvl) => (
                <th
                  key={lvl}
                  className={`pq-matrix-th-col${selectedLevel === lvl ? ' pq-matrix-th-col--active' : ''}`}
                >
                  <span className={`pq-badge pq-badge--cefr pq-badge--${lvl.toLowerCase()}`}>{lvl}</span>
                </th>
              ))}
              <th className="pq-matrix-th-total">Tổng</th>
            </tr>
          </thead>
          <tbody>
            {SKILLS.map((sk) => {
              const Icon = sk.icon
              const rowTotal = skillTotals[sk.key] || { active: 0, total: 0 }
              return (
                <tr key={sk.key} className={selectedSkill === sk.key ? 'pq-matrix-row--active' : undefined}>
                  <td className="pq-matrix-td-label">
                    <div className="pq-matrix-skill-label">
                      <Icon size={15} />
                      <span>{sk.label}</span>
                    </div>
                  </td>
                  {CEFR_LEVELS.map((lvl) => {
                    const cell = cellMap.get(`${lvl}_${sk.key}`) || { active: 0, inactive: 0, total: 0 }
                    const isSelected = selectedLevel === lvl && selectedSkill === sk.key
                    const isEmpty = cell.total === 0
                    const intensity = Math.round((cell.active / maxActive) * 26)

                    return (
                      <td
                        key={lvl}
                        className={`pq-matrix-cell${isSelected ? ' pq-matrix-cell--selected' : ''}${isEmpty ? ' pq-matrix-cell--empty' : ''}`}
                        style={!isEmpty && !isSelected ? { background: `color-mix(in srgb, var(--brand) ${intensity}%, var(--surface))` } : undefined}
                        onClick={() => onSelectCell(lvl, sk.key)}
                        title={`${sk.label} · ${lvl}: ${cell.active} kích hoạt${cell.inactive > 0 ? `, ${cell.inactive} tạm tắt` : ''} — Bấm để xem`}
                      >
                        <div className="pq-matrix-cell-content">
                          {isEmpty ? (
                            <span className="pq-matrix-cell-zero">0</span>
                          ) : (
                            <>
                              <span className="pq-matrix-cell-active">{cell.active}</span>
                              {cell.total > cell.active && (
                                <span className="pq-matrix-subcount">/{cell.total}</span>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    )
                  })}
                  <td className="pq-matrix-td-rowtotal">
                    <strong>{rowTotal.active}</strong>
                    {rowTotal.total > rowTotal.active && <span className="pq-matrix-subcount">/{rowTotal.total}</span>}
                  </td>
                </tr>
              )
            })}
          </tbody>
          <tfoot>
            <tr>
              <td className="pq-matrix-tf-label">Tổng</td>
              {CEFR_LEVELS.map((lvl) => {
                const colTotal = levelTotals[lvl] || { active: 0, total: 0 }
                return (
                  <td key={lvl} className="pq-matrix-tf-coltotal">
                    <strong>{colTotal.active}</strong>
                    {colTotal.total > colTotal.active && <span className="pq-matrix-subcount">/{colTotal.total}</span>}
                  </td>
                )
              })}
              <td className="pq-matrix-tf-grandtotal">
                <strong>{stats?.totalActive ?? 0}</strong>
                {stats && stats.totalInactive > 0 && (
                  <span className="pq-matrix-subcount">/{stats.totalActive + stats.totalInactive}</span>
                )}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  )
}
