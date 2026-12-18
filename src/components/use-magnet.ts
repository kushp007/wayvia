import { useEffect, useRef } from 'react'

// A light pull toward a nearby mouse pointer. The button only ever leans a few
// pixels toward the cursor, so the cursor stays on it and the hit area holds.
// Off for touch, pens and anyone who prefers reduced motion.
const REACH = 40
const PULL = 0.2
const MAX_X = 6
const MAX_Y = 4
const FOLLOW = 0.16

const limit = (value: number, max: number) => Math.max(-max, Math.min(max, value))

export function useMagnet<T extends HTMLElement>() {
  const ref = useRef<T>(null)

  useEffect(() => {
    const element = ref.current
    if (!element) return
    const allowed = window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)')
    let x = 0, y = 0, targetX = 0, targetY = 0, frame = 0, listening = false

    const paint = () => {
      x += (targetX - x) * FOLLOW
      y += (targetY - y) * FOLLOW
      const settled = Math.abs(targetX - x) < 0.05 && Math.abs(targetY - y) < 0.05
      if (settled) { x = targetX; y = targetY }
      element.style.setProperty('--magnet-x', `${x.toFixed(2)}px`)
      element.style.setProperty('--magnet-y', `${y.toFixed(2)}px`)
      frame = settled ? 0 : requestAnimationFrame(paint)
    }
    const aim = (nextX: number, nextY: number) => {
      targetX = nextX
      targetY = nextY
      if (!frame) frame = requestAnimationFrame(paint)
    }
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return
      const box = element.getBoundingClientRect()
      if (!box.width) return
      const dx = event.clientX - (box.left + box.width / 2 - x)
      const dy = event.clientY - (box.top + box.height / 2 - y)
      const near = Math.abs(dx) < box.width / 2 + REACH && Math.abs(dy) < box.height / 2 + REACH
      if (near) aim(limit(dx * PULL, MAX_X), limit(dy * PULL, MAX_Y))
      else if (targetX || targetY) aim(0, 0)
    }
    const release = () => aim(0, 0)

    const start = () => {
      window.addEventListener('pointermove', onMove, { passive: true })
      document.documentElement.addEventListener('pointerleave', release)
      window.addEventListener('blur', release)
    }
    const stop = () => {
      window.removeEventListener('pointermove', onMove)
      document.documentElement.removeEventListener('pointerleave', release)
      window.removeEventListener('blur', release)
      cancelAnimationFrame(frame)
      frame = 0; x = y = targetX = targetY = 0
      element.style.removeProperty('--magnet-x')
      element.style.removeProperty('--magnet-y')
    }
    const sync = () => {
      if (allowed.matches === listening) return
      listening = allowed.matches
      if (listening) start()
      else stop()
    }

    sync()
    allowed.addEventListener('change', sync)
    return () => {
      allowed.removeEventListener('change', sync)
      if (listening) stop()
    }
  }, [])

  return ref
}
