import { User, Users } from 'lucide-react'

interface ChatAvatarProps {
  src?: string | null
  group?: boolean
  size?: number
  title?: string
  className?: string
}

export default function ChatAvatar({ src, group = false, size = 42, title, className = '' }: ChatAvatarProps) {
  const style = { width: size, height: size }
  if (src) {
    return <img src={src} alt="" title={title} className={`chat-avatar-img ${className}`} style={style} />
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
