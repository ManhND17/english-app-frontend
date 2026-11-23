import { Fragment } from 'react'

/** Words rise one by one (70 ms apart across both lines); the last word rolls through the skills. */
const PRE = ['Nâng', 'tầm', 'tiếng', 'Anh']
const POST = ['qua']
const MORPH = ['từ vựng', 'phát âm', 'luyện nói', 'ngữ pháp']

const WORDS = [...PRE, ...POST].map((text, i) => ({ text, delay: i * 70 }))

export default function HeroHeadline() {
  return (
    <div className="nl-hero">
      <h1>
        {WORDS.slice(0, PRE.length).map(({ text, delay }) => (
          <Fragment key={`pre-${delay}`}><span className="nl-w" style={{ animationDelay: `${delay}ms` }}>{text}</span>{' '}</Fragment>
        ))}
        <br />
        {WORDS.slice(PRE.length).map(({ text, delay }) => (
          <Fragment key={`post-${delay}`}><span className="nl-w" style={{ animationDelay: `${delay}ms` }}>{text}</span>{' '}</Fragment>
        ))}
        <span className="nl-morph" aria-hidden="true">{MORPH.map(word => <b key={word}>{word}</b>)}</span>
        <span className="nl-sr">{MORPH.join(', ')}</span>
      </h1>
      <p>Lộ trình cá nhân hóa theo chuẩn CEFR, khóa học cùng giáo viên và theo dõi tiến độ trên một nền tảng.</p>
    </div>
  )
}
