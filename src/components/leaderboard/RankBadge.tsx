interface Props {
  rank: number
}

const MEDALS: Record<number, string> = { 1: '🥇', 2: '🥈', 3: '🥉' }

export default function RankBadge({ rank }: Props) {
  const medal = MEDALS[rank]
  return medal
    ? <span className="lb-rank lb-rank--medal" aria-label={`Hạng ${rank}`}>{medal}</span>
    : <span className="lb-rank">#{rank}</span>
}
