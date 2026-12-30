import { Fragment, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent, type RefObject } from 'react'
import { ArrowRight } from 'lucide-react'

// "The world awaits": a hand of photographs. On wide screens the cards fan out
// from one pivot as the section scrolls in, and the one you point at, focus or
// tap rises out of the hand. On phones the hand becomes a deck you swipe.
// Everything rests in its final, fanned state; motion is layered on only when
// it is wanted.

type Credit = { subject?: string, author: string, license: string, licenseUrl: string, source: string }
type Place = { name: string, region: string, note: string, photo: string, credit: Credit }

const BY_SA_4 = 'https://creativecommons.org/licenses/by-sa/4.0/'

// Photographs from Wikimedia Commons, cropped to 4:5 and served from /gallery.
// None repeats a photograph or a view from the introduction.
export const galleryPlaces: Place[] = [
  { name: 'San Diego', region: 'California', note: 'Salt air and slow mornings', photo: 'san-diego', credit: { author: 'Christian David', license: 'CC BY-SA 4.0', licenseUrl: BY_SA_4, source: 'https://commons.wikimedia.org/wiki/File:Brandt%27s_cormorants_and_California_sea_lions_on_a_rock,_La_Jolla_Cove,_San_Diego,_California.jpg' } },
  { name: 'Kyoto', region: 'Japan', note: 'A softer kind of wonder', photo: 'kyoto', credit: { author: 'Basile Morin', license: 'CC BY-SA 4.0', licenseUrl: BY_SA_4, source: 'https://commons.wikimedia.org/wiki/File:Togetsu-ky%C5%8D_bridge_at_golden_hour,_Kyoto,_Japan.jpg' } },
  { name: 'Swiss Alps', region: 'Switzerland', note: 'Take the scenic route', photo: 'swiss-alps', credit: { author: 'Sam Ferrara', license: 'CC0', licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/', source: 'https://commons.wikimedia.org/wiki/File:Matterhorn_sunset_2016_(Unsplash).jpg' } },
  { name: 'Barcelona', region: 'Spain', note: 'A city made for wandering', photo: 'barcelona', credit: { author: 'Bernard Gagnon', license: 'CC BY-SA 3.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/', source: 'https://commons.wikimedia.org/wiki/File:Park_G%C3%BCell_01.jpg' } },
  { name: 'Lisbon', region: 'Portugal', note: 'Hills, trams and long lunches', photo: 'lisbon', credit: { author: 'Tetiana Stepanets', license: 'CC BY-SA 4.0', licenseUrl: BY_SA_4, source: 'https://commons.wikimedia.org/wiki/File:Lisbon_old_town_streets,_tram_and_viewpoints,_Lisbon,_Portugal_(DSC09524).jpg' } },
  { name: 'Amalfi Coast', region: 'Italy', note: 'Lemon groves above the sea', photo: 'amalfi', credit: { subject: 'Amalfi Coast, at Atrani', author: 'Paolo Costa Baldi', license: 'CC BY 3.0', licenseUrl: 'https://creativecommons.org/licenses/by/3.0/', source: 'https://commons.wikimedia.org/wiki/File:Atrani_(Costiera_Amalfitana,_23-8-2011).jpg' } },
]

const STEP = 8 // degrees between neighbouring cards in the fan
const angleOf = (index: number) => (index - (galleryPlaces.length - 1) / 2) * STEP
const PIVOT = 1.9 // the fan turns about a point this many card heights below each card's top
const CATCH_UP_MS = 160
const clamp = (value: number) => Math.min(1, Math.max(0, value))
const easeOut = (t: number) => 1 - (1 - t) ** 3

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

// The hand unfolds with the scroll: a target from the section's position, and a
// value that eases after it, so wheel notches never show as steps. Only six
// elements are written, and only while the value is still moving.
function useUnfold(handRef: RefObject<HTMLUListElement | null>, live: boolean) {
  useLayoutEffect(() => {
    const hand = handRef.current
    if (!hand || !live) return
    const slots = [...hand.querySelectorAll<HTMLElement>('[data-slot]')]
    const phone = window.matchMedia('(max-width: 700px)')
    let target = 0, current = -1, last = 0, frame = 0

    const read = () => {
      const box = hand.getBoundingClientRect()
      target = clamp((window.innerHeight - box.top) / (window.innerHeight * .72))
    }
    const paint = (progress: number) => {
      const shown = easeOut(progress), rest = 1 - shown
      slots.forEach((slot, index) => {
        // On phones the deck is dealt out from the first card. The shift layer
        // moves, not the slot, so the scroll-snap positions never change.
        const shift = slot.firstElementChild as HTMLElement
        if (phone.matches) {
          slot.style.rotate = 'none'
          slot.style.translate = ''
          shift.style.rotate = `${rest * (index % 2 ? 3 : -3)}deg`
          shift.style.translate = `calc(${-rest * index * 100}% - ${rest * index * 12}px) 0`
        } else {
          shift.style.rotate = ''
          shift.style.translate = ''
          slot.style.rotate = `${angleOf(index) * (.08 + .92 * shown)}deg`
          slot.style.translate = `0 ${rest * 16}%`
        }
      })
    }
    const tick = (now: number) => {
      const elapsed = Math.min(now - last, 64)
      last = now
      current += (target - current) * (1 - Math.exp(-elapsed / CATCH_UP_MS))
      if (Math.abs(target - current) < .001) current = target
      paint(current)
      frame = current === target ? 0 : requestAnimationFrame(tick)
    }
    const onScroll = () => {
      read()
      if (!frame && target !== current) { last = performance.now(); frame = requestAnimationFrame(tick) }
    }
    const onLayout = () => { read(); current = target; paint(current) }

    onLayout()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onLayout)
    phone.addEventListener('change', onLayout)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onLayout)
      phone.removeEventListener('change', onLayout)
      slots.forEach(slot => {
        const shift = slot.firstElementChild as HTMLElement
        slot.style.rotate = ''; slot.style.translate = ''; shift.style.rotate = ''; shift.style.translate = ''
      })
    }
  }, [handRef, live])
}

export function DestinationGallery({ onStart }: { onStart: (destination?: string) => void }) {
  const live = useMotionWanted()
  const [selected, setSelected] = useState(2)
  const [arrived, setArrived] = useState(false)
  const headRef = useRef<HTMLHeadingElement>(null)
  const handRef = useRef<HTMLUListElement>(null)
  useUnfold(handRef, live)

  const place = galleryPlaces[selected]
  const begin = (index: number) => onStart(`${galleryPlaces[index].name}, ${galleryPlaces[index].region}`)
  const phone = () => window.matchMedia('(max-width: 700px)').matches

  // The heading rises once, the first time it comes into view.
  useEffect(() => {
    const head = headRef.current
    if (!head) return
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      setArrived(true)
      seen.disconnect()
    }, { threshold: .4 })
    seen.observe(head)
    return () => seen.disconnect()
  }, [])

  // Fetch and decode the photographs a screen ahead, so the hand never unfolds
  // over a card that is still arriving.
  useEffect(() => {
    const hand = handRef.current
    if (!hand) return
    const warm = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      warm.disconnect()
      hand.querySelectorAll('img').forEach(image => { image.loading = 'eager'; image.decode().catch(() => undefined) })
    }, { rootMargin: '100% 0px' })
    warm.observe(hand)
    return () => warm.disconnect()
  }, [])

  // On phones the card resting in the middle of the deck is the selected one.
  // Read from layout positions, which the unfolding transforms never touch.
  useEffect(() => {
    const hand = handRef.current
    if (!hand) return
    const query = window.matchMedia('(max-width: 700px)')
    let frame = 0
    const pick = () => {
      frame = 0
      if (!query.matches) return
      const middle = hand.scrollLeft + hand.clientWidth / 2
      let nearest = 0, distance = Infinity
      hand.querySelectorAll<HTMLElement>('[data-slot]').forEach((slot, index) => {
        const away = Math.abs(slot.offsetLeft + slot.offsetWidth / 2 - middle)
        if (away < distance) { distance = away; nearest = index }
      })
      setSelected(nearest)
    }
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(pick) }
    pick()
    hand.addEventListener('scroll', onScroll, { passive: true })
    query.addEventListener('change', pick)
    return () => { cancelAnimationFrame(frame); hand.removeEventListener('scroll', onScroll); query.removeEventListener('change', pick) }
  }, [])

  // With a mouse, the card is chosen by the angle of the pointer around the
  // pivot, not by whichever card happens to be under it: the hand moves when a
  // card rises, and hit-testing the moving cards would make it flicker.
  const onPointerMove = (event: PointerEvent<HTMLUListElement>) => {
    if (event.pointerType !== 'mouse' || phone()) return
    const hand = handRef.current, slot = hand?.querySelector<HTMLElement>('[data-slot]')
    if (!hand || !slot) return
    const box = hand.getBoundingClientRect()
    const pivotX = box.left + slot.offsetLeft + slot.offsetWidth / 2
    const pivotY = box.top + slot.offsetTop + slot.offsetHeight * PIVOT
    const angle = Math.atan2(event.clientX - pivotX, pivotY - event.clientY) * 180 / Math.PI
    const nearest = Math.round(angle / STEP + (galleryPlaces.length - 1) / 2)
    const index = Math.min(galleryPlaces.length - 1, Math.max(0, nearest))
    // A little hysteresis, so resting on a boundary never flips back and forth.
    if (index !== selected && Math.abs(angle - angleOf(index)) < STEP / 2 - .6) setSelected(index)
  }

  const choose = (index: number, card: HTMLElement) => {
    setSelected(index)
    if (phone()) card.closest('[data-slot]')?.scrollIntoView({ behavior: live ? 'smooth' : 'auto', block: 'nearest', inline: 'center' })
  }

  // Keyboard and assistive technology go straight to planning. A tap or a click
  // on a card that is not yet chosen brings it forward first.
  const onCardClick = (index: number) => (event: MouseEvent<HTMLButtonElement>) => {
    if (event.detail === 0 || index === selected) begin(index)
    else choose(index, event.currentTarget)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    const moves: Record<string, number> = { ArrowLeft: selected - 1, ArrowUp: selected - 1, ArrowRight: selected + 1, ArrowDown: selected + 1, Home: 0, End: galleryPlaces.length - 1 }
    if (!(event.key in moves)) return
    event.preventDefault()
    const index = Math.min(galleryPlaces.length - 1, Math.max(0, moves[event.key]))
    handRef.current?.querySelectorAll<HTMLButtonElement>('.hand-card')[index]?.focus()
  }

  const classes = ['landing-gallery', live && 'gallery-live', live && !arrived && 'gallery-waiting'].filter(Boolean).join(' ')

  return <section className={classes} id="destinations" aria-labelledby="gallery-title">
    <div className="gallery-head">
      <h2 id="gallery-title" className="gallery-title" ref={headRef}>
        {['The', 'world', 'awaits.'].map((word, index) => <Fragment key={word}>{index > 0 && ' '}<span className="gallery-word" style={{ '--i': index } as CSSProperties}><span>{word}</span></span></Fragment>)}
      </h2>
      <p>Pick a place to begin. Your group can take it from there.</p>
    </div>

    <div className="gallery-stage">
      <ul className="hand" aria-label="Destinations" ref={handRef} onPointerMove={onPointerMove} onKeyDown={onKeyDown}>
        {galleryPlaces.map((item, index) => {
          const side = index < selected ? 'before' : index > selected ? 'after' : 'self'
          return <li className={index === selected ? 'hand-slot is-selected' : 'hand-slot'} key={item.name} data-slot data-index={index}
            style={{ '--a': `${angleOf(index)}deg`, '--tilt': `${index % 2 ? 2 : -2}deg`, zIndex: index === selected ? 20 : 10 - Math.abs(index - selected) } as CSSProperties}>
            <div className="hand-shift" data-side={side}>
              <button className={index === selected ? 'hand-card is-selected' : 'hand-card'} aria-label={`Plan a trip to ${item.name}, ${item.region}`}
                onClick={onCardClick(index)}
                onFocus={event => { if (event.currentTarget.matches(':focus-visible')) setSelected(index) }}>
                <img src={`/gallery/${item.photo}-480.webp`} srcSet={`/gallery/${item.photo}-480.webp 480w, /gallery/${item.photo}-960.webp 960w`}
                  sizes="(max-width: 700px) 72vw, 260px" width={480} height={600} alt="" loading="lazy" decoding="async" />
                <span className="hand-label" aria-hidden="true">{item.name}</span>
              </button>
            </div>
          </li>
        })}
      </ul>

      <div className="gallery-detail">
        <div className="gallery-places">
          {galleryPlaces.map((item, index) => <div className={index === selected ? 'gallery-place is-shown' : 'gallery-place'} key={item.name} aria-hidden={index !== selected}>
            <h3>{item.name}</h3>
            <p>{item.region}. {item.note}.</p>
          </div>)}
        </div>
        <button className="button-primary gallery-start" onClick={() => begin(selected)}>Plan a trip to {place.name} <ArrowRight size={16} /></button>
      </div>
    </div>

    <div className="gallery-foot">
      <p>A few places to daydream about. Not booking offers, just a good place to begin.</p>
      <details className="gallery-credits">
        <summary>Photo credits</summary>
        <ul>{galleryPlaces.map(item => <li key={item.name}>{item.credit.subject ?? item.name}: <a href={item.credit.source}>{item.credit.author}</a>, <a href={item.credit.licenseUrl}>{item.credit.license}</a>{item.credit.license === 'CC0' ? '' : ', cropped'}</li>)}
          <li>Swiss Alps, in the introduction: <a href="https://commons.wikimedia.org/wiki/File:View_to_Lauterbrunnen_valley_at_M%C3%BCrren,_Bern,_Switzerland,_2012_August.jpg">Simo Räsänen</a>, <a href={BY_SA_4}>CC BY-SA 4.0</a></li></ul>
      </details>
    </div>
  </section>
}
