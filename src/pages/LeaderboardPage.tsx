import { useSearchParams } from 'react-router-dom'
import { Award, SlidersHorizontal, Trophy } from 'lucide-react'
import AdminRankingPanel from '../components/leaderboard/AdminRankingPanel'
import LeagueAdminPanel from '../components/leaderboard/LeagueAdminPanel'
import LeaderboardOperationsPanel from '../components/leaderboard/LeaderboardOperationsPanel'

type Tab = 'ranking' | 'leagues' | 'operations'

export interface LeaderboardPageProps {
  role: 'ADMIN' | 'TEACHER'
}

const ADMIN_TABS: Array<{ key: Tab; label: string; icon: JSX.Element }> = [
  { key: 'ranking', label: 'Xếp hạng', icon: <Trophy size={15} /> },
  { key: 'leagues', label: 'Giải đấu', icon: <Award size={15} /> },
  { key: 'operations', label: 'Vận hành', icon: <SlidersHorizontal size={15} /> },
]

/** System-wide leaderboard. Admins also get the leagues and operations tabs; teachers only read. */
export default function LeaderboardPage({ role }: LeaderboardPageProps) {
  const [params, setParams] = useSearchParams()
  const tabParam = params.get('tab')
  const tab: Tab = ADMIN_TABS.find(item => item.key === tabParam)?.key ?? 'ranking'
  const setTab = (next: Tab) => setParams(next === 'ranking' ? {} : { tab: next })
  const isAdmin = role === 'ADMIN'

  return (
    <div className="sm-page lb-page">
      {isAdmin && (
        <div className="lb-nav-row">
          <div className="sm-subnav-tabs" role="tablist" aria-label="Bảng xếp hạng">
            {ADMIN_TABS.map(item => (
              <button
                key={item.key}
                type="button"
                role="tab"
                id={`lb-tab-${item.key}`}
                aria-selected={tab === item.key}
                aria-controls="lb-tabpanel"
                className={`sm-subnav-tab${tab === item.key ? ' active' : ''}`}
                onClick={() => setTab(item.key)}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div
        id="lb-tabpanel"
        role={isAdmin ? 'tabpanel' : undefined}
        aria-labelledby={isAdmin ? `lb-tab-${tab}` : undefined}
      >
        {!isAdmin
          ? <AdminRankingPanel canExclude={false} />
          : tab === 'ranking'
            ? <AdminRankingPanel />
            : tab === 'leagues'
              ? <LeagueAdminPanel />
              : <LeaderboardOperationsPanel />}
      </div>
    </div>
  )
}
