import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { ArrowDownRight, ArrowRight, ArrowUp, CalendarDays, MapPin, Menu, Plus, Sparkles, Users, Vote, X } from 'lucide-react'
import { WayviaBrand } from './wayvia-brand'
import { useMagnet } from './use-magnet'

const destinations = [
  { name: 'San Diego', region: 'California', image: '/san-diego-coast.webp', note: 'Salt air & slow mornings' },
  { name: 'Kyoto', region: 'Japan', image: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=900&q=85', note: 'A softer kind of wonder' },
  { name: 'Swiss Alps', region: 'Switzerland', image: '/swiss-alps.jpg', note: 'Take the scenic route' },
  { name: 'Barcelona', region: 'Spain', image: 'https://images.unsplash.com/photo-1583422409516-2895a77efded?auto=format&fit=crop&w=900&q=85', note: 'A city made for wandering' },
]

const tripIdeas = ['La Jolla Cove', 'Sunset Cliffs', 'Balboa Park']

const steps = [
  { icon: MapPin, title: 'Pick your place.', text: 'Start with the somewhere that keeps coming up in the group chat.' },
  { icon: Users, title: 'Bring your people.', text: 'Invite your crew into one shared space, with a voice in every plan.' },
  { icon: CalendarDays, title: 'Let the days happen.', text: 'Vote on the good stuff, shape the itinerary, and leave room to wander.' },
]

function People({ initials }: { initials: string[] }) {
  return <div className="avatar-stack" aria-hidden="true">{initials.map(name => <span className="profile-avatar" key={name}>{name}</span>)}</div>
}

export default function WayviaLanding({ onStart }: { onStart: (destination?: string) => void }) {
  const start = () => onStart()
  const [menuOpen, setMenuOpen] = useState(false)
  const [votes, setVotes] = useState([3, 2, 1])
  const vote = (index: number) => setVotes(current => current.map((value, position) => position === index ? value + 1 : value))
  const [navReady, setNavReady] = useState(false)
  const [navSolid, setNavSolid] = useState(false)
  const [navScrolled, setNavScrolled] = useState(false)
  const topEdgeRef = useRef<HTMLSpanElement>(null)
  const navRef = useRef<HTMLElement>(null)
  const sheetEdgeRef = useRef<HTMLSpanElement>(null)
  const navCta = useMagnet<HTMLButtonElement>()
  const heroCta = useMagnet<HTMLButtonElement>()
  const collabCta = useMagnet<HTMLButtonElement>()
  const finalCta = useMagnet<HTMLButtonElement>()
  const jump = (id: string) => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    setMenuOpen(false)
    requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ behavior: still ? 'auto' : 'smooth' }))
  }

  // The bar turns to sand once the daylight sheet reaches it. Without script
  // the nav simply scrolls away with the photograph, as it always has.
  useEffect(() => {
    const nav = navRef.current, edge = sheetEdgeRef.current, top = topEdgeRef.current
    if (!nav || !edge || !top) return
    setNavReady(true)
    const leftTop = new IntersectionObserver(([entry]) => setNavScrolled(!entry.isIntersecting))
    leftTop.observe(top)
    let observer: IntersectionObserver | undefined
    const watch = () => {
      observer?.disconnect()
      const bar = Math.round(nav.getBoundingClientRect().height)
      observer = new IntersectionObserver(([entry]) => setNavSolid(entry.boundingClientRect.top < bar), { rootMargin: `-${bar}px 0px 0px 0px` })
      observer.observe(edge)
    }
    watch()
    window.addEventListener('resize', watch)
    return () => { leftTop.disconnect(); observer?.disconnect(); window.removeEventListener('resize', watch) }
  }, [])

  useEffect(() => {
    if (!menuOpen) return
    const wide = window.matchMedia('(min-width: 961px)')
    const close = () => setMenuOpen(false)
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') close() }
    const onWide = () => { if (wide.matches) close() }
    document.addEventListener('keydown', onKeyDown)
    wide.addEventListener('change', onWide)
    return () => { document.removeEventListener('keydown', onKeyDown); wide.removeEventListener('change', onWide) }
  }, [menuOpen])

  const navClass = ['landing-nav', navReady && 'is-fixed', navScrolled && 'is-scrolled', navSolid && 'is-solid', menuOpen && 'menu-open'].filter(Boolean).join(' ')

  return <div className="landing-page" id="top">
    <header className={navClass} ref={navRef}>
      <WayviaBrand href="#top" />
      <button className="landing-mobile-toggle" aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen} aria-controls="landing-links"
        onClick={() => setMenuOpen(value => !value)}>{menuOpen ? <X size={20} /> : <Menu size={20} />}</button>
      <nav id="landing-links" className={menuOpen ? 'landing-links open' : 'landing-links'} aria-label="Main">
        <button onClick={() => jump('features')}>The good stuff</button>
        <button onClick={() => jump('how-it-works')}>How it works</button>
        <button onClick={() => jump('destinations')}>Find your somewhere</button>
        <button onClick={start}>Sign in</button>
        <button className="button-primary" ref={navCta} onClick={start}>Start planning <ArrowRight size={16} /></button>
      </nav>
    </header>

    <main inert={menuOpen}>
      <div className="hero-stack">
      <span className="top-edge" ref={topEdgeRef} aria-hidden="true" />
      <section className="landing-hero" aria-labelledby="landing-title">
        <div className="landing-hero-media">
          <img className="landing-photo" src="/san-diego-coast.webp" alt="Pacific coast at golden hour near San Diego" fetchPriority="high" />
        </div>
        <div className="landing-hero-content">
          <h1 id="landing-title">
            <span className="hero-line"><span>The world is better</span></span>{' '}
            <span className="hero-line"><span>explored together.</span></span>
          </h1>
          <p className="hero-lede">Find the place. Share the ideas. Make a trip that feels like all of you.</p>
          <div className="landing-hero-actions">
            <button className="button-primary" ref={heroCta} onClick={start}>Make a plan <ArrowRight size={16} /></button>
            <button className="landing-text-button" onClick={() => jump('how-it-works')}>See how it works <ArrowDownRight size={16} /></button>
          </div>
        </div>
        <div className="landing-hero-rail">
          <p className="landing-footnote">Good plans begin with your people.</p>
          <p className="hero-caption" aria-hidden="true">Pacific coast near San Diego, at golden hour</p>
        </div>
      </section>

      <div className="landing-sheet">
      <span className="sheet-edge" ref={sheetEdgeRef} aria-hidden="true" />

      <section className="landing-intro" id="features">
        <h2>Make the planning<br />part of the story.</h2>
        <div>
          <p>Group chats are for the memories. Wayvia is for bringing the trip together — the good finds, the group vote, the little details that make it yours.</p>
          <button className="text-link" onClick={start}>Get to know your trip <ArrowRight size={16} /></button>
        </div>
      </section>

      <section className="feature-showcase">
        <article className="feature-editorial">
          <div className="feature-copy">
            <h3>Every good idea,<br />in one place.</h3>
            <p>A shared space for everyone to save a spot, add a thought, and shape the days ahead.</p>
          </div>
          <div className="mini-plan neutral-cover">
            <span>The weekend plan</span>
            <div>
              <strong>San Diego, together</strong>
              <small>June 12 – 14 · 4 people</small>
              <People initials={['MC', 'LM', 'SK', '+1']} />
              <small>A little room for everyone&apos;s kind of trip.</small>
            </div>
          </div>
        </article>

        <article className="bento-card bento-vote">
          <h3>Good ideas<br />get their moment.</h3>
          <p>Vote up the things you love. The favorites find their way into the plan.</p>
          <div className="mini-vote-list">{tripIdeas.map((idea, index) => <div key={idea}>
            <span>{idea}<small>{votes[index]} {votes[index] === 1 ? 'friend is' : 'friends are'} into it</small></span>
            <b>{votes[index]}</b>
            <button className="vote-button" aria-label={`Vote for ${idea}`} onClick={() => vote(index)}><ArrowUp size={16} /></button>
          </div>)}</div>
        </article>

        <article className="bento-card bento-budget">
          <div className="budget-ring" style={{ '--progress': '64%' } as CSSProperties} aria-hidden="true"><div><strong>$</strong></div></div>
          <h3>A trip that feels<br />good all around.</h3>
          <p>Keep a clear-eyed estimate of the spend, without making it the whole story.</p>
          <button className="text-link" onClick={start}>See the trip budget <ArrowRight size={16} /></button>
        </article>

        <article className="bento-card bento-ai">
          <Sparkles size={26} strokeWidth={1.6} />
          <h3>When you need<br />a nudge.</h3>
          <p>A little inspiration for the day, tuned to the place and people you&apos;re traveling with.</p>
          <button className="text-link" onClick={start}>Meet your trip sidekick <ArrowRight size={16} /></button>
        </article>
      </section>
      </div>
      </div>

      <section className="landing-how" id="how-it-works">
        <div className="landing-heading">
          <h2>From “we should go”<br />to there you are.</h2>
          <p>No itinerary spreadsheet diplomacy required.</p>
        </div>
        <div className="how-steps">{steps.map(({ icon: Icon, title, text }, index) => <article key={title}>
          <div><span>0{index + 1}</span><Icon size={20} /></div>
          <h3>{title}</h3>
          <p>{text}</p>
        </article>)}</div>
      </section>

      <section className="landing-destinations" id="destinations">
        <div className="landing-heading">
          <h2>The world has a<br />few ideas.</h2>
          <p>A little inspiration for wherever the group chat takes you next.</p>
        </div>
        <div className="destination-track">{destinations.map(destination => <button className="destination-card" key={destination.name}
          onClick={() => onStart(`${destination.name}, ${destination.region}`)}>
          <img src={destination.image} alt="" loading="lazy" />
          <span className="destination-arrow"><ArrowRight size={16} /></span>
          <span className="destination-name"><small>{destination.note}</small><strong>{destination.name}</strong><span>{destination.region}</span></span>
        </button>)}</div>
        <p className="destination-note">A few places to daydream about. Not booking offers — just a good place to begin. Swiss Alps photo: <a href="https://commons.wikimedia.org/wiki/File:View_to_Lauterbrunnen_valley_at_M%C3%BCrren,_Bern,_Switzerland,_2012_August.jpg">Simo Räsänen</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.</p>
      </section>

      <section className="landing-collab">
        <div className="collab-visual">
          <div className="collab-card">
            <div className="collab-card-head"><span>Weekend in San Diego</span><span>4 planning</span></div>
            <div className="collab-activity"><span className="profile-avatar" aria-hidden="true">MC</span><div><b>La Jolla Cove</b><small>Maya added an idea · 2 min ago</small></div><span><Vote size={16} aria-label="Votes" /> 3</span></div>
            <div className="collab-activity"><span className="profile-avatar" aria-hidden="true">LM</span><div><b>Sunset Cliffs</b><small>Leo added an idea · 8 min ago</small></div><span><Vote size={16} aria-label="Votes" /> 2</span></div>
            <div className="collab-activity"><span className="profile-avatar collab-plus"><Plus size={16} /></span><div><b>Old Town, maybe?</b><small>A new idea from Sarah</small></div><span>New</span></div>
            <div className="collab-card-head"><span>4 ideas on the board</span><span>$1,240 estimated</span></div>
          </div>
          <p>Ideas find a way<br />to become the plan.</p>
        </div>
        <div className="collab-copy">
          <h2>Not your trip<br />plan. Your trip.</h2>
          <p>See the little moments come together — the new place someone found, the idea everybody loves, the shape of a weekend that feels like your own.</p>
          <button className="button-primary" ref={collabCta} onClick={start}>Start a trip together <ArrowRight size={16} /></button>
          <div className="collab-proof"><People initials={['MC', 'LM', 'SK', 'JD']} /><span>One plan, many points of view.</span></div>
        </div>
      </section>

      <section className="landing-final">
        <img className="landing-photo" src="/san-diego-coast.webp" alt="" loading="lazy" />
        <div className="final-content">
          <h2>Great memories<br />start with a good plan.</h2>
          <p>Choose a place. Gather your people. See where the days take you.</p>
          <button className="button-primary" ref={finalCta} onClick={start}>Create your first trip <ArrowRight size={16} /></button>
          <small>No bookings. No noise. Just the beginning.</small>
        </div>
      </section>
    </main>

    <footer className="landing-footer" inert={menuOpen}>
      <WayviaBrand href="#top" label="Wayvia, back to top" />
      <span>Your journey. Our way.</span>
      <div>
        <button onClick={() => jump('features')}>The good stuff</button>
        <button onClick={() => jump('destinations')}>Explore</button>
        <button onClick={start}>Your workspace</button>
      </div>
      <small>© 2026 Wayvia. Made for going places together.</small>
    </footer>
  </div>
}
