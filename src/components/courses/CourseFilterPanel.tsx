import { useEffect, useState } from 'react'
import Button from '../common/Button'
import type { UserSummary } from '../../types'
import { CEFR_LEVELS, COURSE_PLANS } from './courseDisplay'
import { DATE_MODE_LABEL, dateFilterError, type CourseDateMode } from './courseDateFilter'
import { EMPTY_FILTERS, STATE_OPTIONS, type CourseListFilters, type CourseStateFilter, type CourseTypeFilter } from './courseListFilters'
import type { CefrLevel } from '../../types'

export interface CourseFilterPanelProps {
  value: CourseListFilters
  /** Shown only to the admin (a teacher sees only their own courses). */
  teachers?: UserSummary[]
  onApply: (filters: CourseListFilters) => void
}

/** "Bộ lọc nâng cao" of the course list: pick, then "Áp dụng"; "Đặt lại" clears every filter. */
export default function CourseFilterPanel({ value, teachers, onApply }: CourseFilterPanelProps) {
  const [draft, setDraft] = useState(value)
  useEffect(() => setDraft(value), [value])
  const set = (patch: Partial<CourseListFilters>) => setDraft(current => ({ ...current, ...patch }))
  const dateError = dateFilterError({ mode: draft.dateMode, from: draft.from, to: draft.to })

  return (
    <div className={`cm-filter-panel${teachers ? ' cm-filter-panel--admin' : ''}`}>
      <div className="cm-filter-grid">
        <label className="cm-filter-field">
          <span>Trạng thái</span>
          <select className="cm-select" value={draft.state} onChange={event => set({ state: event.target.value as CourseStateFilter })}>
            <option value="all">Tất cả</option>
            {STATE_OPTIONS.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
        </label>
        <label className="cm-filter-field">
          <span>Trình độ</span>
          <select className="cm-select" value={draft.level} onChange={event => set({ level: event.target.value as 'all' | CefrLevel })}>
            <option value="all">Tất cả</option>
            {CEFR_LEVELS.map(level => <option key={level.value} value={level.value}>CEFR {level.value}</option>)}
          </select>
        </label>
        <label className="cm-filter-field">
          <span>Loại khóa học</span>
          <select className="cm-select" value={draft.type} onChange={event => set({ type: event.target.value as CourseTypeFilter })}>
            <option value="all">Tất cả</option>
            {COURSE_PLANS.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
        </label>
        {teachers && (
          <label className="cm-filter-field">
            <span>Giáo viên</span>
            <select className="cm-select" value={draft.teacher} onChange={event => set({ teacher: event.target.value === 'all' ? 'all' : Number(event.target.value) })}>
              <option value="all">Tất cả</option>
              {teachers.map(teacher => <option key={teacher.id} value={teacher.id}>{teacher.fullName}</option>)}
            </select>
          </label>
        )}
        <label className="cm-filter-field">
          <span>Thời gian</span>
          <select className="cm-select" value={draft.dateMode} onChange={event => set({ dateMode: event.target.value as CourseDateMode })}>
            {(Object.keys(DATE_MODE_LABEL) as CourseDateMode[]).map(mode => <option key={mode} value={mode}>{DATE_MODE_LABEL[mode]}</option>)}
          </select>
        </label>
        <div className="cm-filter-field cm-filter-field--range">
          <span>Khoảng ngày</span>
          <div className="cm-date-range-row">
            <input
              className="cm-select cm-date-input"
              type="date"
              value={draft.from}
              onChange={event => set({ from: event.target.value })}
              aria-label="Từ ngày"
              title="Từ ngày"
            />
            <span className="cm-date-sep" aria-hidden="true">→</span>
            <input
              className="cm-select cm-date-input"
              type="date"
              value={draft.to}
              onChange={event => set({ to: event.target.value })}
              aria-label="Đến ngày"
              title="Đến ngày"
            />
          </div>
          {dateError && <small className="cm-date-error" role="alert">{dateError}</small>}
        </div>
        <div className="cm-filter-actions">
          <Button variant="outline" size="sm" onClick={() => { setDraft(EMPTY_FILTERS); onApply(EMPTY_FILTERS) }}>Đặt lại</Button>
          <Button variant="primary" size="sm" disabled={Boolean(dateError)} onClick={() => onApply(draft)}>Áp dụng</Button>
        </div>
      </div>
    </div>
  )
}
