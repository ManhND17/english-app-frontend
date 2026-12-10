import { ExternalLink } from 'lucide-react'
import type { ContentSource } from '../../types'

export default function ContentSourceList({ sources }: { sources: ContentSource[] }) {
  if (sources.length === 0) return <p className="cs-muted">Chưa tải được danh sách nguồn.</p>
  return (
    <div className="cs-table-wrap">
      <table className="cs-table">
        <colgroup><col className="cs-col-source" /><col className="cs-col-license" /><col className="cs-col-use" /></colgroup>
        <thead>
          <tr><th>Nguồn</th><th>Giấy phép</th><th>Dùng cho</th></tr>
        </thead>
        <tbody>
          {sources.map(source => (
            <tr key={source.code}>
              <td>
                <strong>
                  {source.url
                    ? <a href={source.url} target="_blank" rel="noreferrer">{source.name}<ExternalLink size={11} /></a>
                    : source.name}
                </strong>
                {source.attributionText && <p>{source.attributionText}</p>}
              </td>
              <td>{source.license ? <span className="cs-chip">{source.license}</span> : <span className="cs-muted">—</span>}</td>
              <td>{source.appliesTo || <span className="cs-muted">—</span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
