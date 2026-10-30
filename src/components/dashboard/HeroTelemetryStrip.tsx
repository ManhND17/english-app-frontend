import { type CSSProperties, useEffect, useMemo, useRef, useState } from 'react'
import { prefersReducedMotion } from '../login/reducedMotion'

export interface HeroTelemetryStripProps {
  lines: string[]
}

const COLS = 20
const ROWS = 2
const POOL = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#%&@/<>*+='
const STEP = 1.45
const CHAR_GAP = 1.05
const SETTLE_FRAMES = 8
const HOLD_MS = 2800
const START_MS = 600

export default function HeroTelemetryStrip({ lines }: HeroTelemetryStripProps) {
  const safeLines = useMemo(() => (lines.length > 0 ? lines : ['Hệ thống AI trực tuyến']), [lines])

  const cells = useMemo(
    () =>
      Array.from({ length: ROWS * COLS }, (_, index) => {
        const rand = () => Math.random() * 2 - 1
        return {
          x1: (rand() * 11).toFixed(1),
          y1: (rand() * 9).toFixed(1),
          x2: (rand() * 11).toFixed(1),
          y2: (rand() * 9).toFixed(1),
          delay: (index % COLS) * 50 + Math.floor(index / COLS) * 95,
        }
      }),
    []
  )

  const [decoded, setDecoded] = useState(safeLines[0])
  const lineIndexRef = useRef(0)

  useEffect(() => {
    setDecoded(safeLines[0])
    lineIndexRef.current = 0
    if (prefersReducedMotion()) return undefined

    let raf: number | null = null
    let timer: number | null = null
    let cancelled = false

    const play = (text: string, done: () => void) => {
      let frame = 0
      const tick = () => {
        if (cancelled) return
        let output = ''
        for (let i = 0; i < text.length; i += 1) {
          const start = i * CHAR_GAP
          if (frame > start + SETTLE_FRAMES) output += text[i]
          else if (frame > start) output += text[i] === ' ' ? ' ' : POOL[(Math.random() * POOL.length) | 0]
          else output += ' '
        }
        setDecoded(output)
        frame += STEP
        if (frame < text.length * CHAR_GAP + SETTLE_FRAMES + 2) raf = requestAnimationFrame(tick)
        else timer = window.setTimeout(done, HOLD_MS)
      }
      tick()
    }

    const loop = () =>
      play(safeLines[lineIndexRef.current % safeLines.length], () => {
        lineIndexRef.current = (lineIndexRef.current + 1) % safeLines.length
        loop()
      })

    timer = window.setTimeout(loop, START_MS)
    return () => {
      cancelled = true
      if (raf !== null) cancelAnimationFrame(raf)
      if (timer !== null) clearTimeout(timer)
    }
  }, [safeLines])

  return (
    <div className="ao-telemetry">
      <div className="ao-telemetry-matrix" aria-hidden="true" style={{ '--ao-cols': COLS } as CSSProperties}>
        {cells.map((cell, index) => (
          <i
            key={index}
            style={{
              '--x1': `${cell.x1}px`,
              '--y1': `${cell.y1}px`,
              '--x2': `${cell.x2}px`,
              '--y2': `${cell.y2}px`,
              '--d': `${cell.delay}ms`,
            } as CSSProperties}
          />
        ))}
      </div>
      <div className="ao-telemetry-decode" aria-hidden="true">
        <em>›</em>
        <span>{decoded}</span>
        <b className="ao-telemetry-cursor" />
      </div>
      <span className="visually-hidden">{safeLines.join('. ')}</span>
    </div>
  )
}

