import { type CSSProperties, useEffect, useMemo, useRef, useState } from 'react'
import { prefersReducedMotion } from './reducedMotion'

/** "AI learning" strip: scattered dots line up, and a line decodes letter by letter. */
const COLS = 26
const ROWS = 3
const LINES = [
  'bài kiểm tra đầu vào  →  lộ trình cá nhân hóa',
  'luyện tập mỗi ngày  →  tiến bộ đo được',
  'bài nộp của học viên  →  chấm điểm và nhận xét',
]
const POOL = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#%&@/<>*+='
const STEP = 1.35
const CHAR_GAP = 1.1
const SETTLE_FRAMES = 9
const HOLD_MS = 2600
const START_MS = 900

export default function TransformStrip() {
  // Scatter positions are random once: re-rolled on each render, every keystroke in the form would reshuffle them.
  const cells = useMemo(() => Array.from({ length: ROWS * COLS }, (_, i) => {
    const rand = () => Math.random() * 2 - 1
    return {
      x1: (rand() * 13).toFixed(1), y1: (rand() * 11).toFixed(1),
      x2: (rand() * 13).toFixed(1), y2: (rand() * 11).toFixed(1),
      delay: (i % COLS) * 55 + Math.floor(i / COLS) * 90,
    }
  }), [])
  const [decoded, setDecoded] = useState(LINES[0])
  const lineRef = useRef(0)

  useEffect(() => {
    if (prefersReducedMotion()) return
    let raf: number | null = null
    let timer: number | null = null
    let cancelled = false

    const play = (text: string, done: () => void) => {
      let frame = 0
      const tick = () => {
        if (cancelled) return
        let out = ''
        for (let i = 0; i < text.length; i += 1) {
          const start = i * CHAR_GAP
          if (frame > start + SETTLE_FRAMES) out += text[i]
          else if (frame > start) out += text[i] === ' ' ? ' ' : POOL[(Math.random() * POOL.length) | 0]
          else out += ' '
        }
        setDecoded(out)
        frame += STEP
        if (frame < text.length * CHAR_GAP + SETTLE_FRAMES + 2) raf = requestAnimationFrame(tick)
        else timer = window.setTimeout(done, HOLD_MS)
      }
      tick()
    }
    const loop = () => play(LINES[lineRef.current], () => {
      lineRef.current = (lineRef.current + 1) % LINES.length
      loop()
    })
    timer = window.setTimeout(loop, START_MS)
    return () => {
      cancelled = true
      if (raf !== null) cancelAnimationFrame(raf)
      if (timer !== null) clearTimeout(timer)
    }
  }, [])

  return (
    <div className="nl-pipe">
      <div className="nl-cap"><i aria-hidden="true" /> Học thích ứng với AI</div>
      <div className="nl-matrix" aria-hidden="true" style={{ '--c': COLS } as CSSProperties}>
        {cells.map((cell, i) => (
          <i key={i} style={{
            '--x1': `${cell.x1}px`, '--y1': `${cell.y1}px`, '--x2': `${cell.x2}px`, '--y2': `${cell.y2}px`,
            '--d': `${cell.delay}ms`,
          } as CSSProperties} />
        ))}
      </div>
      <div className="nl-decode" aria-hidden="true"><em>›</em><span>{decoded}</span><span className="nl-cur" /></div>
      <span className="nl-sr">{LINES.join('. ')}</span>
    </div>
  )
}
