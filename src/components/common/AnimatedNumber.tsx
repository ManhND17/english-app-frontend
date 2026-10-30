import { useEffect, useRef, useState } from 'react'
import { formatNumber } from '../../utils/format'

export interface AnimatedNumberProps {
  value: number
  durationMs?: number
  suffix?: string
}

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

const easeOutCubic = (progress: number) => 1 - Math.pow(1 - progress, 3)

export default function AnimatedNumber({ value, durationMs = 900, suffix = '' }: AnimatedNumberProps) {
  const [displayed, setDisplayed] = useState(value)
  const previousValue = useRef(0)

  useEffect(() => {
    if (prefersReducedMotion()) {
      setDisplayed(value)
      previousValue.current = value
      return undefined
    }

    const from = previousValue.current
    const startedAt = performance.now()
    let frame = 0

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startedAt) / durationMs)
      setDisplayed(Math.round(from + (value - from) * easeOutCubic(progress)))
      if (progress < 1) frame = requestAnimationFrame(tick)
      else previousValue.current = value
    }

    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [value, durationMs])

  return <>{formatNumber(displayed)}{suffix}</>
}

