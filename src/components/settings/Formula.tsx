import { useMemo } from 'react'
import katex from 'katex'
import 'katex/dist/katex.min.css'

export interface FormulaDef {
  /** LaTeX of the formula, with the values being typed already substituted in. */
  tex: string
  /** "Trong đó": each symbol of the formula and what it means. */
  legend?: Array<{ tex: string; text: string }>
  notes?: string[]
}

function render(tex: string, displayMode: boolean) {
  return katex.renderToString(tex, { displayMode, throwOnError: false, trust: false, strict: 'ignore' })
}

export function Math({ tex }: { tex: string }) {
  const html = useMemo(() => render(tex, false), [tex])
  return <span className="ss-math" dangerouslySetInnerHTML={{ __html: html }} />
}

/** A formula in mathematical notation with a legend for its symbols and plain-text notes underneath. */
export default function Formula({ formula }: { formula: FormulaDef }) {
  const html = useMemo(() => render(formula.tex, true), [formula.tex])
  return (
    <div className="ss-formula">
      <div className="ss-formula-tex" role="math" dangerouslySetInnerHTML={{ __html: html }} />
      {formula.legend && formula.legend.length > 0 && (
        <dl className="ss-legend">
          <dt>Trong đó:</dt>
          {formula.legend.map(item => (
            <div key={item.tex}><dd><Math tex={item.tex} /></dd><dd>{item.text}</dd></div>
          ))}
        </dl>
      )}
      {formula.notes?.map(note => <p key={note} className="ss-formula-note">{note}</p>)}
    </div>
  )
}
