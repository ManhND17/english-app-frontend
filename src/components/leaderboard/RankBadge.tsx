export interface RankBadgeProps {
  rank: number
}

export default function RankBadge({ rank }: RankBadgeProps) {
  if (rank >= 1 && rank <= 3) {
    return (
      <span className={`lb-rank-medal lb-rank-medal--${rank}`} aria-label={`Hạng ${rank}`}>
        {rank}
      </span>
    )
  }
  return <span className="lb-rank">#{rank}</span>
}
