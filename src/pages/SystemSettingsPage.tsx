import { useCallback, useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import Button from '../components/common/Button'
import AlgorithmsPanel from '../components/settings/AlgorithmsPanel'
import SectionLayout from '../components/settings/SectionLayout'
import SettingGroupCard from '../components/settings/SettingGroupCard'
import SettingHistoryPanel from '../components/settings/SettingHistoryPanel'
import { GROUP_META, GROUP_ORDER } from '../components/settings/settingsMeta'
import { toast } from '../lib/toast'
import { leagueService } from '../services/leaderboardService'
import { systemSettingService } from '../services/systemSettingService'
import type { AnySystemSetting, LeagueRules, SettingGroup } from '../types'

type Tab = 'formulas' | 'algorithms' | 'history'

const TABS: Array<{ key: Tab; label: string }> = [
  { key: 'formulas', label: 'Công thức có thể chỉnh' },
  { key: 'algorithms', label: 'Thuật toán (chỉ xem)' },
  { key: 'history', label: 'Lịch sử thay đổi' },
]

/** Admin only: XP, daily-goal and league formulas an admin may tune, the calibrated algorithms (read only) and the change log. */
export default function SystemSettingsPage() {
  const [tab, setTab] = useState<Tab>('formulas')
  const [group, setGroup] = useState<SettingGroup>(GROUP_ORDER[0])
  const [settings, setSettings] = useState<AnySystemSetting[]>([])
  const [leagueRules, setLeagueRules] = useState<LeagueRules | null>(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [reloads, setReloads] = useState(0)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setFailed(false)
    systemSettingService.list()
      .then(list => { if (!cancelled) setSettings(list) })
      .catch(err => {
        if (cancelled) return
        setFailed(true)
        toast.error(err instanceof Error ? err.message : 'Không tải được cấu hình hệ thống.')
      })
      .finally(() => { if (!cancelled) setLoading(false) })
    // Secondary: the page works without it, the league card just says the week has no rules fixed yet.
    leagueService.overview()
      .then(overview => { if (!cancelled) setLeagueRules(overview.activeRules) })
      .catch(() => { if (!cancelled) setLeagueRules(null) })
    return () => { cancelled = true }
  }, [reloads])

  const reload = useCallback(() => setReloads(value => value + 1), [])
  const replace = useCallback((updated: AnySystemSetting) => {
    setSettings(current => current.map(item => (item.group === updated.group ? updated : item)))
  }, [])

  const ordered = GROUP_ORDER
    .map(group => settings.find(item => item.group === group))
    .filter((item): item is AnySystemSetting => item !== undefined)

  return (
    <div className="sm-page ss-page">
      <section className="sm-card sm-list-card">
        <div className="sm-subnav-bar">
          <div className="sm-subnav-tabs" role="tablist">
            {TABS.map(item => (
              <button key={item.key} type="button" role="tab" aria-selected={tab === item.key}
                className={`sm-subnav-tab ${tab === item.key ? 'active' : ''}`} onClick={() => setTab(item.key)}>
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </div>

        {tab === 'formulas' && (
          loading && ordered.length === 0 ? (
            <p className="ss-muted ss-state">Đang tải…</p>
          ) : failed && ordered.length === 0 ? (
            <div className="ss-state">
              <p className="ss-muted">Không tải được cấu hình hệ thống.</p>
              <Button variant="outline" icon={<RefreshCw size={15} />} onClick={reload}>Thử lại</Button>
            </div>
          ) : (
            <SectionLayout active={group} onSelect={key => setGroup(key as SettingGroup)}
              items={ordered.map(setting => ({ key: setting.group, label: GROUP_META[setting.group].title, marked: setting.customized }))}>
              {ordered.filter(setting => setting.group === group).map(setting => (
                <SettingGroupCard key={setting.group} setting={setting} activeLeagueRules={setting.group === 'LEAGUE' ? leagueRules : undefined}
                  onSaved={replace} onStale={reload} />
              ))}
            </SectionLayout>
          )
        )}
        {tab === 'algorithms' && <AlgorithmsPanel />}
        {tab === 'history' && <SettingHistoryPanel />}
      </section>
    </div>
  )
}
