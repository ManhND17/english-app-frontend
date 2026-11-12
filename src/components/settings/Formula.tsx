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

// "XP" is one word, not the product X·P; \text{XP} and symbols with subscripts are left alone by the lookarounds.
const XP_WORD = /(?<![\\A-Za-z{])XP(?![A-Za-z}])/g

function render(tex: string, displayMode: boolean) {
  return katex.renderToString(tex.replace(XP_WORD, '\\mathrm{XP}'), { displayMode, throwOnError: false, trust: false, strict: 'ignore' })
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
          <div className={`ss-formula-pair ${line.substituted ? '' : 'ss-formula-pair--single'}`}>
            <div className="ss-formula-main" role="math"><Tex tex={line.tex} display /></div>
            {line.substituted && (
              <div className="ss-formula-sub">
                <span className="ss-formula-sub-label">Với giá trị hiện tại</span>
                <Tex tex={line.substituted} display />
              </div>
            )}
          </div>
        </div>
      ))}
      {formula.legend && formula.legend.length > 0 && (
        <section aria-label="Ý nghĩa các ký hiệu">
          <p className="ss-formula-label">Ý nghĩa các ký hiệu</p>
          <ul className="ss-legend">
            {formula.legend.map(item => (
              <li key={item.tex} className="ss-legend-item">
                <span className="ss-legend-symbol"><Tex tex={item.tex} /></span>
                <span className="ss-legend-text">{item.text}</span>
                {item.value && <span className="ss-legend-value"><Tex tex={item.value} /></span>}
              </li>
            ))}
          </ul>
        </section>
      )}
      {formula.notes?.map(note => <p key={note} className="ss-formula-note">{note}</p>)}
    </div>
  )
}
