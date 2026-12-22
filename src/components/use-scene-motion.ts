import { useEffect, useLayoutEffect, useState, type RefObject } from 'react'

// The introduction's four places, choreographed on one timeline. Scroll position sets a
// target; the timeline eases toward it (like a GSAP "scrub"), so wheel notches and quick
// flicks read as one continuous movement in both directions. Every effect is a paused Web
// Animation whose currentTime follows the eased progress, so only transform, opacity and
// the window's clip change, and nothing runs while the page is still.
//
// Progress 0–1 is the pinned run (what CSS calls the "contain" range):
//   0–.26  the window opens on San Diego
//   .40, .60, .80  Kyoto, the Swiss Alps and Barcelona dissolve in, each over .15
// With reduced motion, or without Web Animations, nothing here runs and the places stay
// in their static, unpinned layout.

const OPEN = .26
const TURNS = [.40, .60, .80]
const HALF = .075
const CATCH_UP_MS = 140
const IN_OUT = 'cubic-bezier(.45, 0, .2, 1)'
const SOFT = 'cubic-bezier(.37, 0, .63, 1)'
const OUT = 'cubic-bezier(.23, 1, .32, 1)'
const AWAY = 'cubic-bezier(.55, 0, .85, .35)'

type Stop = [at: number, value: string | number, easing?: string]

type Track = { animation: Animation; start: number; end: number }

// One paused animation per property, its stops placed on the shared 0–1 timeline. The
// span it changes over is kept so a frame only touches the animations that move.
function track(element: Element, property: string, stops: Stop[]): Track {
  const frames: Keyframe[] = []
  const first = stops[0], last = stops[stops.length - 1]
  if (first[0] > 0) frames.push({ offset: 0, [property]: first[1] })
  for (const [at, value, easing] of stops) frames.push({ offset: Math.min(1, Math.max(0, at)), [property]: value, easing: easing ?? 'linear' })
  if (last[0] < 1) frames.push({ offset: 1, [property]: last[1] })
  const animation = element.animate(frames, { duration: 1000, fill: 'both' })
  animation.pause()
  return { animation, start: first[0], end: last[0] }
}

function build(scene: HTMLElement) {
  const phone = window.matchMedia('(max-width: 700px)').matches
  const round = phone ? '0px' : '12px'
  const windowEl = scene.querySelector('.scene-window')!
  const layers = [...scene.querySelectorAll<HTMLElement>('.dest-layer')]
  const names = [...scene.querySelectorAll<HTMLElement>('.dest-names .dest-name')]
  const sand = scene.querySelector<HTMLElement>('.dest-name-sand')
  const all: Track[] = []
  const add = (element: Element | null | undefined, property: string, stops: Stop[]) => { if (element) all.push(track(element, property, stops)) }
  const enter = (index: number) => index === 0 ? 0 : TURNS[index - 1]
  const leave = (index: number) => index < TURNS.length ? TURNS[index] : null

  add(windowEl, 'clipPath', [
    [0, phone ? `inset(10% 16% 10% 16% round 12px)` : `inset(16% 35% 16% 35% round 12px)`, IN_OUT],
    [OPEN, `inset(0% 0% 0% 0% round ${round})`],
  ])

  layers.forEach((layer, index) => {
    const image = layer.querySelector('img')
    const caption = layer.querySelector('.dest-caption')
    const from = enter(index), to = leave(index)
    const gone = to === null ? 1 : to + HALF
    if (index === 0) {
      add(image, 'scale', [[0, 1.3, IN_OUT], [OPEN, 1.06], [gone, 1]])
    } else {
      // Dissolve over the place beneath, settling from a slight push-in.
      add(layer, 'opacity', [[from - HALF, 0, SOFT], [from + HALF, 1]])
      add(image, 'scale', [[from - HALF, 1.14, OUT], [from + HALF, 1.05], [gone, 1]])
    }
    // Every photograph keeps drifting while it is on screen, so nothing stops dead.
    add(image, 'translate', [[index === 0 ? OPEN : from - HALF, index === 0 ? '0% 0%' : '2.5% 0%'], [gone, '-1.5% 0%']])
    // The caption arrives as its photograph settles and leaves before the next one comes.
    const captionIn: Stop[] = index === 0 ? [[OPEN - .05, 0, OUT], [OPEN, 1]] : [[from + .02, 0, OUT], [from + HALF, 1]]
    const captionOut: Stop[] = to === null ? [] : [[to - .085, 1, AWAY], [to - .035, 0]]
    add(caption, 'opacity', [...captionIn, ...captionOut])
    add(caption, 'translate', [[captionIn[0][0], '0 8px', OUT], [captionIn[1][0], '0 0'], ...(to === null ? [] : [[to - .085, '0 0', AWAY], [to - .035, '0 -6px']] as Stop[])])
  })

  // Names: each word drifts the whole time it is on screen; its letters rise in one after
  // another as the photograph dissolves in, and lift away just before the next arrives.
  const letters = (name: HTMLElement, index: number) => {
    const chars = [...name.children]
    const from = enter(index), to = leave(index)
    chars.forEach((char, position) => {
      const spread = chars.length > 1 ? position / (chars.length - 1) : 0
      const opacity: Stop[] = [], lift: Stop[] = []
      if (index > 0) {
        const start = from - .035 + spread * .055
        opacity.push([start, 0, OUT], [start + .05, 1])
        lift.push([start, '0 .5em', OUT], [start + .05, '0 0'])
      }
      if (to !== null) {
        const start = to - .085 + spread * .045
        opacity.push([start, 1, AWAY], [start + .04, 0])
        lift.push([start, '0 0', AWAY], [start + .04, '0 -.35em'])
      }
      if (opacity.length) { add(char, 'opacity', opacity); add(char, 'translate', lift) }
    })
  }
  names.forEach((name, index) => {
    const from = enter(index), to = leave(index)
    add(name, 'translate', index === 0
      ? [[0, '8vw 0', IN_OUT], [OPEN, '0vw 0'], [(to ?? 1) + .02, '-3vw 0']]
      : [[from - .07, '3vw 0'], [to === null ? 1 : to + .02, to === null ? '-1.5vw 0' : '-3vw 0']])
    letters(name, index)
  })
  add(sand, 'translate', [[0, '8vw 0', IN_OUT], [OPEN, '0vw 0'], [TURNS[0] + .02, '-3vw 0']])
  return all
}

export function useSceneMotion(sceneRef: RefObject<HTMLElement | null>) {
  const [live, setLive] = useState(false)

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: no-preference)')
    const sync = () => setLive(motion.matches && typeof Element.prototype.animate === 'function')
    sync()
    motion.addEventListener('change', sync)
    return () => motion.removeEventListener('change', sync)
  }, [])

  // Layout effect: the animations exist before the pinned layout is first painted, so the
  // stacked places never flash at once.
  useLayoutEffect(() => {
    const scene = sceneRef.current
    if (!live || !scene) return
    let animations = build(scene)
    let current = 0, shown = -1, target = 0, frame = 0, last = 0
    const read = () => {
      const box = scene.getBoundingClientRect()
      target = Math.min(1, Math.max(0, -box.top / Math.max(1, box.height - window.innerHeight)))
    }
    const apply = () => {
      const low = Math.min(shown, current), high = Math.max(shown, current), time = current * 1000
      for (const { animation, start, end } of animations) if (shown < 0 || (end >= low && start <= high)) animation.currentTime = time
      shown = current
    }
    const tick = (now: number) => {
      const step = Math.min(64, now - last || 16)
      last = now
      read()
      current += (target - current) * (1 - Math.exp(-step / CATCH_UP_MS))
      if (Math.abs(target - current) < .0005) current = target
      apply()
      frame = current === target ? 0 : requestAnimationFrame(tick)
    }
    const wake = () => { if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick) } }
    const rebuild = () => { for (const { animation } of animations) animation.cancel(); animations = build(scene); shown = -1; apply() }
    read()
    current = target
    apply()
    const phone = window.matchMedia('(max-width: 700px)')
    window.addEventListener('scroll', wake, { passive: true })
    window.addEventListener('resize', wake)
    phone.addEventListener('change', rebuild)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', wake)
      window.removeEventListener('resize', wake)
      phone.removeEventListener('change', rebuild)
      for (const { animation } of animations) animation.cancel()
    }
  }, [live, sceneRef])

  return live
}
