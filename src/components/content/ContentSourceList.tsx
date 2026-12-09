import { ExternalLink } from 'lucide-react'
import type { ContentSource } from '../../types'

export default function ContentSourceList({ sources }: { sources: ContentSource[] }) {
  if (sources.length === 0) return <p className="cs-muted">Chưa tải được danh sách nguồn.</p>
  return (
    <ul className="cs-source-list">
      {sources.map(source => (
        <li key={source.code}>
          <strong>
            {source.url
              ? <a href={source.url} target="_blank" rel="noreferrer">{source.name}<ExternalLink size={11} /></a>
              : source.name}
          </strong>
          {source.license && <span className="cs-chip">{source.license}</span>}
          {source.appliesTo && <span className="cs-applies">Dùng cho: {source.appliesTo}</span>}
          {source.attributionText && <p>{source.attributionText}</p>}
        </li>
      ))}
    </ul>
  )
}
