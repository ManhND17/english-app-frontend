import { useState } from 'react'
import { User, Users } from 'lucide-react'

interface ChatAvatarProps {
  src?: string | null
  group?: boolean
  size?: number
  title?: string
  className?: string
}

export default function ChatAvatar({ src, group = false, size = 42, title, className = '' }: ChatAvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const style = { width: size, height: size }
  if (src && src !== failedSrc) {
    // Google profile pictures often refuse requests that carry a referrer; a dead link falls back to the icon.
    return (
      <img src={src} alt="" title={title} className={`chat-avatar-img ${className}`} style={style}
        referrerPolicy="no-referrer" onError={() => setFailedSrc(src)} />
    )
  }
  const iconSize = Math.max(12, Math.round(size * 0.42))
  return (
    <div
      className={`chat-avatar-placeholder ${group ? 'chat-avatar-placeholder--group' : ''} ${className}`}
      style={style}
      title={title}
    >
      {group ? <Users size={iconSize} aria-hidden="true" /> : <User size={iconSize} aria-hidden="true" />}
    </div>
  )
}
