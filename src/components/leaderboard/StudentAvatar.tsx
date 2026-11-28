import { useState } from 'react'
import { optimizedImageUrl } from '../../utils/image'
import { studentInitials } from './leaderboardLabels'

/** The student's profile picture; initials only when they have none or it fails to load. */
export default function StudentAvatar({ name, src }: Readonly<{ name: string; src?: string | null }>) {
  const [failed, setFailed] = useState(false)
  if (src && !failed) {
    return (
      <img className="sm-avatar lb-avatar-img" src={optimizedImageUrl(src, 'thumb')} alt="" loading="lazy"
        decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(true)} />
    )
  }
  return <span className="sm-avatar" aria-hidden="true">{studentInitials(name)}</span>
}
