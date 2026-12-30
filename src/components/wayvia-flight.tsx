import { useEffect, useLayoutEffect, useRef, useState } from 'react'

// "From first idea to takeoff": How it works as a flight. A route is drawn
// through the three steps; as the page scrolls, a plane flies it, always level
// with a line a little below the middle of the screen, so it simply keeps pace
// with the reader. Nothing is pinned. Each step lights up as the plane nears
// it, and everything reverses on the way back up.
//
// Without script the steps are a plain, readable list. With reduced motion the
// whole route is drawn, every step is lit and the plane waits at the end.

const steps = [
  { title: 'Pick your place.', text: 'Start a trip with the somewhere that keeps coming up in the group chat.' },
  { title: 'Bring your people.', text: 'Invite your crew into one shared trip, with a voice in every plan.' },
  { title: 'Let the days happen.', text: 'Vote on ideas, shape each day, and keep an eye on the budget together.' },
]

// The plane flies like a plane: it gathers speed gently, cruises no faster than
// TOP_SPEED, and starts braking just early enough to settle on its mark, so it
// never rushes at a target, overshoots, or stops dead.
const TOP_SPEED = 1.15 // px of route per ms
const THRUST = .0035 // px per ms², for speeding up and for braking
const BANK_MS = 170 // the heading eases after the route, so turns are banked, never snapped
const ANCHOR = .56 // the plane rides about level with this fraction of the viewport height
// Riding exactly level would send the plane dashing along the flatter stretches
// of the route. Blending in an even pace along it keeps the speed steady while
// the plane stays near the reading line.
const EVEN_PACE = .6
const NEAR = 72 // px of route before a checkpoint at which its step lights up
type Point = { x: number, y: number }
type Sample = { length: number, x: number, y: number, pace: number }

// Curves that leave and meet every point heading straight down, so the route is
// always descending and a height on screen maps to exactly one place on it.
function routeThrough(points: Point[]) {
  let d = `M ${points[0].x} ${points[0].y}`
  for (let index = 1; index < points.length; index++) {
    const from = points[index - 1], to = points[index], pull = (to.y - from.y) * .7
    d += ` C ${from.x} ${from.y + pull}, ${to.x} ${to.y - pull}, ${to.x} ${to.y}`
  }
  return d
}

function useMotionWanted() {
  const [live, setLive] = useState(false)
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: no-preference)')
    const update = () => setLive(query.matches)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])
  return live
}

const Plane = () => <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
  <path d="M21.6 12c0-.9-.8-1.5-1.7-1.5h-5.1L10.2 3.2H8.1l2.3 7.3H5.7L4.1 8.3H2.6l.9 3.7-.9 3.7h1.5l1.6-2.2h4.7l-2.3 7.3h2.1l4.6-7.3h5.1c.9 0 1.7-.6 1.7-1.5Z" />
</svg>

export function HowItWorks() {
  const live = useMotionWanted()
  const [route, setRoute] = useState('')
  const mapRef = useRef<HTMLDivElement>(null)
  const flownRef = useRef<SVGPathElement>(null)
  const planeRef = useRef<HTMLDivElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)

  // Lay the route through wherever the checkpoints actually sit, and again
  // whenever the layout changes (fonts arriving, a rotated phone).
  useLayoutEffect(() => {
    const map = mapRef.current
    if (!map) return
    const phone = window.matchMedia('(max-width: 700px)')
    const lay = () => {
      const box = map.getBoundingClientRect()
      const landing = map.querySelector('.flight-landing')!.getBoundingClientRect()
      const bottom = landing.top - box.top - 20
      const marks = [...map.querySelectorAll<HTMLElement>('[data-checkpoint]')].map(mark => {
        const spot = mark.getBoundingClientRect(), step = mark.parentElement!.getBoundingClientRect()
        return { x: spot.left + spot.width / 2 - box.left, y: spot.top + spot.height / 2 - box.top, above: step.top - box.top - 32, below: step.bottom - box.top + 32 }
      })
      if (!marks.length) return
      const first = marks[0], last = marks[marks.length - 1]
      let points: Point[]
      if (phone.matches) {
        // Down the left edge, swaying out a little between stops.
        const sway = Math.min(44, box.width * .12)
        points = [{ x: first.x, y: 0 }]
        marks.forEach((mark, index) => {
          const before = points[points.length - 1]
          points.push({ x: first.x + (index % 2 ? -sway * .35 : sway), y: (before.y + mark.y) / 2 }, { x: mark.x, y: mark.y })
        })
        points.push({ x: first.x + sway * .6, y: (last.y + bottom) / 2 }, { x: first.x, y: bottom })
      } else {
        // Down the side of each step, across in the gaps between them.
        points = [{ x: box.width / 2, y: 0 }]
        marks.forEach(mark => points.push({ x: mark.x, y: mark.above }, { x: mark.x, y: mark.y }, { x: mark.x, y: mark.below }))
        points.push({ x: box.width / 2, y: bottom })
      }
      setRoute(routeThrough(points))
    }
    lay()
    const watch = new ResizeObserver(lay)
    watch.observe(map)
    phone.addEventListener('change', lay)
    return () => { watch.disconnect(); phone.removeEventListener('change', lay) }
  }, [])

  // Fly it.
  useLayoutEffect(() => {
    const map = mapRef.current, flown = flownRef.current, plane = planeRef.current, svg = svgRef.current
    if (!route || !map || !flown || !plane || !svg) return
    const path = svg.querySelector<SVGPathElement>('.flight-route')
    if (!path) return
    const total = path.getTotalLength()
    // A table of the route every few pixels: height to distance, distance to point.
    const samples: Sample[] = []
    for (let length = 0; length <= total; length += 3) {
      const point = path.getPointAtLength(length)
      samples.push({ length, x: point.x, y: point.y, pace: 0 })
    }
    const end = path.getPointAtLength(total)
    samples.push({ length: total, x: end.x, y: end.y, pace: 0 })
    const fall = end.y
    samples.forEach(sample => { sample.pace = sample.y * (1 - EVEN_PACE) + sample.length / total * fall * EVEN_PACE })
    const stepsLit = [...map.querySelectorAll<HTMLElement>('.flight-step')]
    const checkpoints = [...map.querySelectorAll<HTMLElement>('[data-checkpoint]')].map(mark => {
      const box = map.getBoundingClientRect(), spot = mark.getBoundingClientRect()
      const x = spot.left + spot.width / 2 - box.left, y = spot.top + spot.height / 2 - box.top
      let best = samples[0]
      for (const sample of samples) if (Math.hypot(sample.x - x, sample.y - y) < Math.hypot(best.x - x, best.y - y)) best = sample
      return best.length
    })
    flown.style.strokeDasharray = `${total} ${total}`

    const at = (length: number) => {
      const clamped = Math.min(total, Math.max(0, length))
      const index = Math.min(samples.length - 2, Math.floor(clamped / 3))
      const a = samples[index], b = samples[index + 1], t = b.length === a.length ? 0 : (clamped - a.length) / (b.length - a.length)
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }
    }
    const lengthAtHeight = (height: number) => {
      if (height <= 0) return 0
      if (height >= fall) return total
      let low = 0, high = samples.length - 1
      while (high - low > 1) { const middle = (low + high) >> 1; if (samples[middle].pace < height) low = middle; else high = middle }
      const a = samples[low], b = samples[high], t = (height - a.pace) / Math.max(.0001, b.pace - a.pace)
      return a.length + (b.length - a.length) * t
    }
    let heading = NaN
    const paint = (length: number, elapsed = Infinity) => {
      const here = at(length)
      // Heading from a wider stretch of route, so the plane banks into a turn.
      const ahead = at(length + 30), behind = at(length - 30)
      const wanted = Math.atan2(ahead.y - behind.y, ahead.x - behind.x) * 180 / Math.PI
      const turn = ((wanted - heading + 540) % 360) - 180
      heading = Number.isNaN(heading) ? wanted : heading + turn * (1 - Math.exp(-elapsed / BANK_MS))
      plane.style.transform = `translate3d(${here.x}px, ${here.y}px, 0)`
      plane.style.setProperty('--heading', `${heading}deg`)
      flown.style.strokeDashoffset = `${total - length}`
      stepsLit.forEach((step, index) => step.classList.toggle('is-reached', length >= checkpoints[index] - NEAR))
      return Math.abs(turn) < .2
    }

    if (!live) { paint(total); return }

    let target = 0, current = 0, speed = 0, last = 0, frame = 0
    const read = () => { target = lengthAtHeight(window.innerHeight * ANCHOR - map.getBoundingClientRect().top) }
    const tick = (now: number) => {
      const elapsed = Math.min(now - last, 64)
      last = now
      // Small fixed steps keep the flight steady through a long frame.
      for (let left = elapsed; left > 0 && current !== target; left -= 4) {
        const step = Math.min(4, left), away = target - current
        // The fastest speed from which the plane can still brake to a stop in
        // time, planned on part of its thrust so it can follow the curve to rest.
        const wanted = Math.sign(away) * Math.min(TOP_SPEED, Math.sqrt(1.6 * THRUST * Math.abs(away)))
        speed += Math.max(-THRUST * step, Math.min(THRUST * step, wanted - speed))
        if (Math.abs(speed * step) >= Math.abs(away) || (Math.abs(away) < .3 && Math.abs(speed) < .05)) { current = target; speed = 0 }
        else current += speed * step
      }
      const level = paint(current, elapsed)
      frame = current === target && level ? 0 : requestAnimationFrame(tick)
    }
    const onScroll = () => {
      read()
      if (!frame && target !== current) { last = performance.now(); frame = requestAnimationFrame(tick) }
    }
    read()
    current = target
    paint(current)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [route, live])

  return <section className={route ? 'landing-how flight-ready' : 'landing-how'} id="how-it-works" aria-labelledby="how-title">
    <div className="flight-head">
      <h2 id="how-title" className="line-mask">
        <span><span>From first idea</span></span>{' '}
        <span><span>to takeoff.</span></span>
      </h2>
      <p>No itinerary spreadsheet diplomacy required.</p>
    </div>

    <div className="flight-map" ref={mapRef}>
      {route && <svg className="flight-lines" ref={svgRef} aria-hidden="true" focusable="false">
        <path className="flight-route" d={route} />
        <path className="flight-flown" d={route} ref={flownRef} />
      </svg>}
      {route && <div className="flight-plane" ref={planeRef} aria-hidden="true">
        <span className="plane-shadow"><Plane /></span>
        <span className="plane-body"><Plane /></span>
      </div>}
      <ol className="flight-track">
        {steps.map((step, index) => <li className={index % 2 ? 'flight-step is-right' : 'flight-step'} key={step.title}>
          <span className="flight-stop" data-checkpoint aria-hidden="true" />
          <h3>{step.title}</h3>
          <p>{step.text}</p>
        </li>)}
      </ol>
      <p className="flight-landing">Then all that's left is the trip.</p>
    </div>
  </section>
}
