import { useState } from 'react'
import { BarChart3, BookOpen, ClipboardCheck, Headphones, MessagesSquare, Mic } from 'lucide-react'

const FEATURES = [
  { name: 'Từ vựng', desc: 'Học theo chủ đề, ôn theo lịch nhắc', icon: BookOpen },
  { name: 'Phát âm IPA', desc: 'Chấm từng âm, chỉ ra âm cần sửa', icon: Mic },
  { name: 'Luyện nói với AI', desc: 'Hội thoại theo tình huống, có nhận xét', icon: MessagesSquare },
  { name: 'Đọc · Nghe · Ngữ pháp', desc: 'Bài luyện tự chấm, có giải thích', icon: Headphones },
  { name: 'Khóa học & bài tập', desc: 'Giao bài, chấm điểm, nhắc nộp bài', icon: ClipboardCheck },
  { name: 'Theo dõi tiến độ', desc: 'Kỹ năng, chuỗi học và mốc đạt được', icon: BarChart3 },
]

/** Six feature cards; nothing selected at first (this is a sign-in screen, not a filter). */
export default function FeatureGrid() {
  const [active, setActive] = useState<number | null>(null)
  return (
    <div className="nl-agents">
      {FEATURES.map(({ name, desc, icon: Icon }, i) => (
        <button key={name} type="button" className={`nl-ag ${i === active ? 'nl-on' : ''}`} aria-pressed={i === active}
          onClick={() => setActive(i)}>
          <span className="nl-ic"><Icon size={16} strokeWidth={1.7} aria-hidden="true" /></span>
          <span><b>{name}</b><span>{desc}</span></span>
        </button>
      ))}
    </div>
  )
}
