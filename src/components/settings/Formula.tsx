import { useMemo } from 'react'
import katex from 'katex'
import 'katex/dist/katex.min.css'

export interface FormulaLine {
  /** Short caption in plain text: the maths font has no Vietnamese letters, so words stay out of the LaTeX. */
  label?: string
  tex: string
  /** The same formula with the current numbers in place of the symbols. */
  substituted?: string
}

export interface LegendItem {
  tex: string
  text: string
  /** Current value of the symbol, as LaTeX. */
  value?: string
}

export interface FormulaDef {
  lines: FormulaLine[]
  legend?: LegendItem[]
  notes?: string[]
}

function render(tex: string, displayMode: boolean) {
  return katex.renderToString(tex, { displayMode, throwOnError: false, trust: false, strict: 'ignore' })
}

function Tex({ tex, display = false }: { tex: string; display?: boolean }) {
  const html = useMemo(() => render(tex, display), [tex, display])
  return <span className={display ? 'ss-tex ss-tex--display' : 'ss-tex'} dangerouslySetInnerHTML={{ __html: html }} />
}

export default function Formula({ formula }: { formula: FormulaDef }) {
  return (
    <div className="ss-formula">
      {formula.lines.map(line => (
        <div key={line.tex} className="ss-formula-line">
          {line.label && <p className="ss-formula-label">{line.label}</p>}
          <div className="ss-formula-main" role="math"><Tex tex={line.tex} display /></div>
          {line.substituted && (
            <div className="ss-formula-sub">
              <span className="ss-formula-sub-label">Với giá trị hiện tại</span>
              <Tex tex={line.substituted} display />
            </div>
          )}
        </div>
      ))}
      {formula.legend && formula.legend.length > 0 && (
        <table className="ss-legend">
          <caption>Ý nghĩa các ký hiệu</caption>
          <tbody>
            {formula.legend.map(item => (
              <tr key={item.tex}>
                <th scope="row"><Tex tex={item.tex} /></th>
                <td>{item.text}</td>
                <td className="ss-legend-value">{item.value ? <Tex tex={item.value} /> : null}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {formula.notes?.map(note => <p key={note} className="ss-formula-note">{note}</p>)}
    </div>
  )
}
