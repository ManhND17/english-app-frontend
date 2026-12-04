import type { LeagueTier } from '../../types'
import { TIER_LABELS } from './leaderboardLabels'

export interface LeagueTierBadgeProps {
  tier: LeagueTier
}

export default function LeagueTierBadge({ tier }: LeagueTierBadgeProps) {
  return <span className={`lb-tier lb-tier--${tier.toLowerCase()}`}>{TIER_LABELS[tier]}</span>
}
