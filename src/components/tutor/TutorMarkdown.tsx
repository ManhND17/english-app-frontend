import type { ReactNode } from 'react'
import type { TutorCitation } from '../../types'

interface Props {
  text: string
  citations: TutorCitation[] | null
  onCite: (citation: TutorCitation) => void
}

// **bold**, `code` and citation marks [1] / [2, 3].
const INLINE = /(\*\*[^*]+\*\*|`[^`]+`|\[\d{1,2}(?:\s*,\s*\d{1,2})*\])/g

/** The small Markdown subset the tutor writes, built as React elements so model output is never parsed as HTML. */
export default function TutorMarkdown({ text, citations, onCite }: Props) {
  const blocks: ReactNode[] = []
  let list: { ordered: boolean; items: string[] } | null = null
  let paragraph: string[] = []

  const inline = (value: string, keyPrefix: string): ReactNode[] =>
    value.split(INLINE).filter(Boolean).map((part, index) => {
      const key = `${keyPrefix}-${index}`
      if (part.startsWith('**') && part.endsWith('**')) return <strong key={key}>{part.slice(2, -2)}</strong>
      if (part.startsWith('`') && part.endsWith('`')) return <code key={key}>{part.slice(1, -1)}</code>
      if (/^\[\d/.test(part)) {
        const numbers = part.slice(1, -1).split(',').map(n => Number(n.trim()))
        return (
          <span key={key} className="tutor-cite-group">
            {numbers.map(n => {
              const citation = citations?.find(item => item.n === n)
              return citation
                ? <button key={n} type="button" className="tutor-cite" title={citation.title} onClick={() => onCite(citation)}>{n}</button>
                : <span key={n} className="tutor-cite tutor-cite--plain">{n}</span>
            })}
          </span>
        )
      }
      return <span key={key}>{part}</span>
    })

  const flushParagraph = () => {
    if (paragraph.length) {
      const key = `p-${blocks.length}`
      blocks.push(<p key={key}>{inline(paragraph.join(' '), key)}</p>)
      paragraph = []
    }
  }
  const flushList = () => {
    if (list) {
      const key = `l-${blocks.length}`
      const items = list.items.map((item, index) => <li key={index}>{inline(item, `${key}-${index}`)}</li>)
      blocks.push(list.ordered ? <ol key={key}>{items}</ol> : <ul key={key}>{items}</ul>)
      list = null
    }
  }

  for (const rawLine of text.split('\n')) {
    const line = rawLine.trim()
    const heading = line.match(/^#{1,4}\s+(.*)$/)
    const bullet = line.match(/^[-*•]\s+(.*)$/)
    const numbered = line.match(/^\d+[.)]\s+(.*)$/)
    if (!line) {
      flushParagraph()
      flushList()
    } else if (heading) {
      flushParagraph()
      flushList()
      const key = `h-${blocks.length}`
      blocks.push(<h4 key={key}>{inline(heading[1], key)}</h4>)
    } else if (bullet || numbered) {
      flushParagraph()
      const ordered = Boolean(numbered)
      if (list && list.ordered !== ordered) flushList()
      if (!list) list = { ordered, items: [] }
      list.items.push((bullet ?? numbered)?.[1] ?? '')
    } else {
      flushList()
      paragraph.push(line)
    }
  }
  flushParagraph()
  flushList()

  return <div className="tutor-markdown">{blocks}</div>
}
