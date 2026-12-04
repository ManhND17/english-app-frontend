import { useEffect, useRef, useState } from 'react'
import { Search } from 'lucide-react'
import { useDebouncedSearch } from '../../hooks/useDebouncedSearch'
import { leagueService } from '../../services/leaderboardService'
import type { LeagueStudentHit } from '../../types'
import LeagueTierBadge from './LeagueTierBadge'
import StudentAvatar from './StudentAvatar'

export interface LeagueStudentSearchProps {
  onSelect: (userId: number) => void
}

export default function LeagueStudentSearch({ onSelect }: LeagueStudentSearchProps) {
  const [input, setInput] = useState('')
  const [query, setQuery] = useState('')
  const [hits, setHits] = useState<LeagueStudentHit[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)
  const latestRequest = useRef(0)
  const rootRef = useRef<HTMLDivElement>(null)

  useDebouncedSearch(input, setQuery)

  useEffect(() => {
    const requestId = ++latestRequest.current
    if (!query) {
      setHits([])
      setError('')
      setLoading(false)
      return
    }
    setLoading(true)
    setError('')
    leagueService.searchStudents(query)
      .then(result => { if (requestId === latestRequest.current) setHits(result) })
      .catch(err => { if (requestId === latestRequest.current) setError(err instanceof Error ? err.message : 'Không thể tìm học viên.') })
      .finally(() => { if (requestId === latestRequest.current) setLoading(false) })
  }, [query])

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    return () => document.removeEventListener('mousedown', onPointerDown)
  }, [])

  const pick = (userId: number) => {
    setOpen(false)
    setInput('')
    setQuery('')
    onSelect(userId)
  }

  const showResults = open && input.trim().length > 0

  return (
    <div className="lb-student-search" ref={rootRef}>
      <label className="cm-search-wrap">
        <Search size={15} aria-hidden="true" />
        <input
          type="search"
          aria-label="Tra cứu học viên trong giải đấu"
          placeholder="Tra cứu học viên theo tên hoặc email…"
          value={input}
          onChange={event => { setInput(event.target.value); setOpen(true) }}
          onFocus={() => setOpen(true)}
          onKeyDown={event => { if (event.key === 'Escape') setOpen(false) }}
        />
      </label>

      {showResults && (
        <div className="lb-search-results" role="listbox" aria-label="Kết quả tra cứu học viên">
          {loading && <p className="lb-search-note">Đang tìm…</p>}
          {!loading && error && <p className="lb-search-note lb-error-text">{error}</p>}
          {!loading && !error && hits.length === 0 && query && <p className="lb-search-note">Không tìm thấy học viên phù hợp.</p>}
          {!loading && !error && hits.map(hit => (
            <button key={hit.userId} type="button" role="option" aria-selected="false" className="lb-search-hit" onClick={() => pick(hit.userId)}>
              <StudentAvatar name={hit.fullName} src={hit.avatarUrl} />
              <span className="sm-student-meta">
                <strong>{hit.fullName}</strong>
                <span>{hit.email}</span>
              </span>
              <span className="lb-search-hit-side">
                <LeagueTierBadge tier={hit.tier} />
                <span>{hit.cohortNumber === null ? 'Chưa vào nhóm' : `Nhóm ${hit.cohortNumber}`}</span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
