import { useEffect, useState } from 'react'
import { ArrowRight, ChevronDown, History } from 'lucide-react'
import { courseService } from '../../services/courseService'
import type { RoadmapHistoryItem } from '../../types'
import { formatDate } from '../../utils/format'
import { RoadmapBody, type RoadmapView } from './StudentProgressCards'

/**
 * The student's earlier roadmaps, under the current one: one folded row each with the main facts; opening a row
 * loads that roadmap and shows it like the current one, with the progress saved when it was replaced.
 * Hidden when the student has only the current roadmap.
 */
export default function RoadmapHistoryCard({ studentId }: { studentId: number }) {
  const [items, setItems] = useState<RoadmapHistoryItem[] | null>(null)
  const [open, setOpen] = useState<number | null>(null)
  const [loaded, setLoaded] = useState<Record<number, RoadmapView>>({})
  const [loading, setLoading] = useState<number | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    courseService.getStudentRoadmaps(studentId)
      .then(result => { if (!cancelled) setItems(result.filter(item => !item.current)) })
      .catch(() => { if (!cancelled) setItems([]) })
    return () => { cancelled = true }
  }, [studentId])

  async function toggle(version: number) {
    if (open === version) { setOpen(null); return }
    setOpen(version)
    setError('')
    if (loaded[version]) return
    setLoading(version)
    try {
      const roadmap = await courseService.getStudentRoadmap(studentId, version)
      setLoaded(current => ({ ...current, [version]: roadmap }))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không tải được lộ trình.')
    } finally {
      setLoading(null)
    }
  }

  if (!items || items.length === 0) return null

  return (
    <section className="cc-form-card sd-card">
      <div className="sd-card-head">
        <h2 className="cm-section-title"><History size={17} /> Các lộ trình trước <span className="sd-count">{items.length}</span></h2>
      </div>
      <ul className="sd-rh-list">
        {items.map(item => {
          const expanded = open === item.version
          const roadmap = loaded[item.version]
          return (
            <li key={item.version} className={`sd-rh-item${expanded ? ' sd-rh-item--open' : ''}`}>
              <button type="button" className="sd-rh-head" aria-expanded={expanded} onClick={() => void toggle(item.version)}>
                <span className="sd-rh-version">v{item.version}</span>
                <span className="sd-rh-main">
                  <strong>
                    {item.cefrLevel ?? '—'}{item.targetCefrLevel ? <> <ArrowRight size={12} aria-hidden="true" /> {item.targetCefrLevel}</> : null}
                    <small> · {item.totalWeeks} chặng</small>
                  </strong>
                  <small>{formatDate(item.generatedAt)} – {item.supersededAt ? formatDate(item.supersededAt) : 'nay'}</small>
                </span>
                <span className="sd-rh-progress">
                  <span className="sm-progress"><span className="sm-progress-track"><i style={{ width: `${Math.min(100, Math.round(item.percentCompleted))}%` }} /></span>
                    <span>{Math.round(item.percentCompleted)}%</span></span>
                  <small>{item.completedModules}/{item.totalModules} module</small>
                </span>
                <span className="sd-rh-final">
                  {item.finalSkipped ? <span className="sd-rh-tag">Bỏ qua bài cuối khóa</span>
                    : item.finalCefrAfter ? <span className="sd-rh-tag sd-rh-tag--done">Cuối khóa: {item.finalCefrBefore ? `${item.finalCefrBefore} → ` : ''}{item.finalCefrAfter}</span>
                    : <span className="sd-rh-tag">Chưa làm bài cuối khóa</span>}
                </span>
                <span className="sd-rm-chevron" aria-hidden="true"><ChevronDown size={18} /></span>
              </button>
              {expanded && (
                <div className="sd-rh-body">
                  {loading === item.version ? <p className="sm-muted">Đang tải lộ trình…</p>
                    : roadmap ? <RoadmapBody roadmap={roadmap} startedAt={item.generatedAt} endedAt={item.supersededAt ?? null} />
                    : <p className="sm-muted">{error || 'Không tải được lộ trình.'}</p>}
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
