import { type ReactNode, useCallback, useEffect, useMemo, useState } from 'react'
import { Cpu, FlaskConical, History, RefreshCw, SlidersHorizontal } from 'lucide-react'
import Button from '../components/common/Button'
import AlgorithmsPanel from '../components/settings/AlgorithmsPanel'
import ModelEvaluationPanel from '../components/settings/ModelEvaluationPanel'
import SectionLayout from '../components/settings/SectionLayout'
import SettingGroupCard from '../components/settings/SettingGroupCard'
import SettingHistoryPanel from '../components/settings/SettingHistoryPanel'
import { GROUP_META, GROUP_ORDER } from '../components/settings/settingsMeta'
import { toast } from '../lib/toast'
import { leagueService } from '../services/leaderboardService'
import { systemSettingService } from '../services/systemSettingService'
import type { AnySystemSetting, LeagueRules, SettingGroup } from '../types'

type Tab = 'formulas' | 'algorithms' | 'evaluation' | 'history'

const TABS: Array<{ key: Tab; label: string; icon: ReactNode }> = [
  { key: 'formulas', label: 'Công thức có thể chỉnh', icon: <SlidersHorizontal size={15} aria-hidden="true" /> },
  { key: 'algorithms', label: 'Thuật toán (chỉ xem)', icon: <Cpu size={15} aria-hidden="true" /> },
  { key: 'evaluation', label: 'Kiểm chứng mô hình', icon: <FlaskConical size={15} aria-hidden="true" /> },
  { key: 'history', label: 'Lịch sử thay đổi', icon: <History size={15} aria-hidden="true" /> },
]

/**
 * Admin only: XP, daily-goal and league formulas an admin may tune, the calibrated algorithms (read only), how well
 * they predict real learners, and the change log.
 */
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

  const ordered = useMemo(() => (
    GROUP_ORDER
      .map(key => settings.find(item => item.group === key))
      .filter((item): item is AnySystemSetting => item !== undefined)
  ), [settings])

  const customizedCount = useMemo(
    () => ordered.filter(item => item.customized).length,
    [ordered],
  )

  return (
    <div className="sm-page ss-page">
      <div className="ss-nav-row">
        <div className="sm-subnav-tabs" role="tablist" aria-label="Cấu hình hệ thống">
          {TABS.map(item => (
            <button
              key={item.key}
              type="button"
              role="tab"
              id={`ss-tab-${item.key}`}
              aria-selected={tab === item.key}
              aria-controls="ss-tabpanel"
              className={`sm-subnav-tab${tab === item.key ? ' active' : ''}`}
              onClick={() => setTab(item.key)}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.key === 'formulas' && customizedCount > 0 && (
                <span className="ss-tab-pill">{customizedCount}</span>
              )}
            </button>
          ))}
        </div>
      </div>

      <section
        id="ss-tabpanel"
        role="tabpanel"
        aria-labelledby={`ss-tab-${tab}`}
        className="sm-card sm-list-card ss-surface"
      >
        {tab === 'formulas' && (
          loading && ordered.length === 0 ? (
            <div className="ss-skeleton-wrap" aria-busy="true" aria-label="Đang tải cấu hình hệ thống">
              <div className="ss-skeleton-nav">
                <span className="ss-skeleton" />
                <span className="ss-skeleton" />
                <span className="ss-skeleton" />
                <span className="ss-skeleton" />
              </div>
              <div className="ss-skeleton-body">
                <span className="ss-skeleton ss-skeleton--title" />
                <span className="ss-skeleton ss-skeleton--block" />
                <span className="ss-skeleton ss-skeleton--fields" />
              </div>
            </div>
          ) : failed && ordered.length === 0 ? (
            <div className="ss-state">
              <p className="ss-muted">Không tải được cấu hình hệ thống.</p>
              <Button variant="outline" icon={<RefreshCw size={15} />} onClick={reload}>Thử lại</Button>
            </div>
          ) : (
            <SectionLayout
              active={group}
              onSelect={key => setGroup(key as SettingGroup)}
              items={ordered.map(setting => ({
                key: setting.group,
                label: GROUP_META[setting.group].title,
                marked: setting.customized,
              }))}
            >
              {ordered.filter(setting => setting.group === group).map(setting => (
                <SettingGroupCard
                  key={setting.group}
                  setting={setting}
                  activeLeagueRules={setting.group === 'LEAGUE' ? leagueRules : undefined}
                  onSaved={replace}
                  onStale={reload}
                />
              ))}
            </SectionLayout>
          )
        )}
        {tab === 'algorithms' && <AlgorithmsPanel />}
        {tab === 'evaluation' && <ModelEvaluationPanel />}
        {tab === 'history' && <SettingHistoryPanel />}
      </section>
    </div>
  )
}
