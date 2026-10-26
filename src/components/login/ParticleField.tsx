import { useEffect, useRef } from 'react'
import { prefersReducedMotion } from './reducedMotion'

const LINK_DIST = 128
const MOUSE_DIST = 170
const AREA_PER_PARTICLE = 13000
const MAX_PARTICLES = 78
const SPEED = 0.24

interface Particle { x: number; y: number; vx: number; vy: number; r: number }

/**
 * Particle network behind the brand panel (plain canvas 2D). The pointer is tracked on the parent panel, since the
 * text sits above the canvas; the loop stops while the tab is hidden.
 */
export default function ParticleField() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (prefersReducedMotion()) return
    const canvas = canvasRef.current
    const host = canvas?.parentElement
    const ctx = canvas?.getContext('2d')
    if (!canvas || !host || !ctx) return

    let particles: Particle[] = []
    let raf: number | null = null
    let width = 0
    let height = 0
    const mouse = { x: -999, y: -999 }

    const size = () => {
      const rect = canvas.getBoundingClientRect()
      width = rect.width
      height = rect.height
      const dpr = window.devicePixelRatio || 1
      canvas.width = rect.width * dpr
      canvas.height = rect.height * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const count = Math.round(Math.min(MAX_PARTICLES, (rect.width * rect.height) / AREA_PER_PARTICLE))
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * rect.width,
        y: Math.random() * rect.height,
        vx: (Math.random() - 0.5) * SPEED,
        vy: (Math.random() - 0.5) * SPEED,
        r: Math.random() * 1.5 + 0.7,
      }))
    }

    const draw = () => {
      ctx.clearRect(0, 0, width, height)
      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i]
        p.x += p.vx
        p.y += p.vy
        if (p.x < 0 || p.x > width) p.vx *= -1
        if (p.y < 0 || p.y > height) p.vy *= -1
        for (let j = i + 1; j < particles.length; j += 1) {
          const q = particles[j]
          const d = Math.hypot(p.x - q.x, p.y - q.y)
          if (d < LINK_DIST) {
            ctx.strokeStyle = `rgba(255,190,160,${(1 - d / LINK_DIST) * 0.13})`
            ctx.lineWidth = 1
            ctx.beginPath()
            ctx.moveTo(p.x, p.y)
            ctx.lineTo(q.x, q.y)
            ctx.stroke()
          }
        }
        const dm = Math.hypot(p.x - mouse.x, p.y - mouse.y)
        if (dm < MOUSE_DIST) {
          ctx.strokeStyle = `rgba(140,200,255,${(1 - dm / MOUSE_DIST) * 0.3})`
          ctx.lineWidth = 1
          ctx.beginPath()
          ctx.moveTo(p.x, p.y)
          ctx.lineTo(mouse.x, mouse.y)
          ctx.stroke()
        }
        ctx.fillStyle = dm < MOUSE_DIST ? 'rgba(190,220,255,.85)' : 'rgba(255,210,190,.55)'
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
        ctx.fill()
      }
      raf = requestAnimationFrame(draw)
    }

    const onPointerMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      mouse.x = event.clientX - rect.left
      mouse.y = event.clientY - rect.top
    }
    const onPointerLeave = () => { mouse.x = -999; mouse.y = -999 }
    const onVisibility = () => {
      if (document.hidden) {
        if (raf !== null) cancelAnimationFrame(raf)
        raf = null
      } else if (raf === null) {
        draw()
      }
    }

    size()
    draw()
    window.addEventListener('resize', size)
    host.addEventListener('pointermove', onPointerMove)
    host.addEventListener('pointerleave', onPointerLeave)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      if (raf !== null) cancelAnimationFrame(raf)
      window.removeEventListener('resize', size)
      host.removeEventListener('pointermove', onPointerMove)
      host.removeEventListener('pointerleave', onPointerLeave)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  return <canvas ref={canvasRef} className="nl-fx" aria-hidden="true" />
}
