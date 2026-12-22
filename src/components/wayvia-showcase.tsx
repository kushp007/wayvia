import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { ArrowUp, X } from 'lucide-react'

// An example weekend that visitors can try. Everything lives in this component's state:
// nothing is saved, sent or shared, and the other travelers are labelled as examples.

type Day = 'fri' | 'sat' | 'sun'
type Idea = { id: string; name: string; cost: number; by: string; voters: string[]; day: Day | null }

const days: { id: Day; label: string; date: string }[] = [
  { id: 'fri', label: 'Friday', date: 'June 12' },
  { id: 'sat', label: 'Saturday', date: 'June 13' },
  { id: 'sun', label: 'Sunday', date: 'June 14' },
]
const travelers: Record<string, string> = { MC: 'MC', LM: 'LM', SK: 'SK', you: 'You' }
const seed: Idea[] = [
  { id: 'cove', name: 'La Jolla Cove kayaking', cost: 180, by: 'MC', voters: ['LM', 'SK'], day: 'sat' },
  { id: 'dinner', name: 'Little Italy dinner', cost: 220, by: 'SK', voters: ['MC', 'LM'], day: 'fri' },
  { id: 'cliffs', name: 'Sunset Cliffs picnic', cost: 45, by: 'LM', voters: ['MC'], day: null },
  { id: 'bikes', name: 'Coronado bike ride', cost: 80, by: 'LM', voters: ['SK'], day: null },
  { id: 'park', name: 'Balboa Park museums', cost: 96, by: 'MC', voters: [], day: null },
]
const TARGET = 600
const money = (value: number) => `$${value.toLocaleString('en-US')}`
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

function Avatar({ who }: { who: string }) {
  return <span className={who === 'you' ? 'profile-avatar is-you' : 'profile-avatar'}>{travelers[who]}</span>
}

// Counts toward a new value instead of jumping to it.
function useCounted(value: number) {
  const [shown, setShown] = useState(value)
  const from = useRef(value)
  useEffect(() => {
    if (still()) { from.current = value; setShown(value); return }
    const start = performance.now(), origin = from.current
    let frame = requestAnimationFrame(function step(now) {
      const t = Math.min(1, (now - start) / 420), eased = 1 - (1 - t) ** 3
      const next = Math.round(origin + (value - origin) * eased)
      from.current = next
      setShown(next)
      if (t < 1) frame = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(frame)
  }, [value])
  return shown
}

export function ProductShowcase() {
  const [ideas, setIdeas] = useState(seed)
  const [log, setLog] = useState<string[]>([])
  const [message, setMessage] = useState('')
  const boardRef = useRef<HTMLDivElement>(null)
  const before = useRef<Map<string, DOMRect> | null>(null)

  // Moves animate from where things were (FLIP): ideas re-rank, plans fly to their day.
  const capture = () => {
    const rects = new Map<string, DOMRect>()
    boardRef.current?.querySelectorAll<HTMLElement>('[data-flip]').forEach(element => rects.set(element.dataset.flip!, element.getBoundingClientRect()))
    before.current = rects
  }
  useLayoutEffect(() => {
    const previous = before.current
    before.current = null
    if (!previous || still()) return
    boardRef.current?.querySelectorAll<HTMLElement>('[data-flip]').forEach(element => {
      const known = previous.get(element.dataset.flip!)
      const from = known ?? (element.dataset.flipFrom ? previous.get(element.dataset.flipFrom) : undefined)
      if (!from) return
      const now = element.getBoundingClientRect()
      const dx = from.left - now.left, dy = from.top - now.top
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return
      element.animate(known
        ? [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }]
        : [{ transform: `translate(${dx}px, ${dy}px) scale(.96)`, opacity: .4 }, { transform: 'none', opacity: 1 }],
      { duration: known ? 380 : 560, easing: 'cubic-bezier(.23, 1, .32, 1)' })
    })
  }, [ideas])

  const note = (text: string) => { setMessage(text); setLog(current => [text, ...current].slice(0, 3)) }
  const vote = (id: string) => {
    capture()
    const idea = ideas.find(item => item.id === id)!
    const voted = idea.voters.includes('you')
    setIdeas(current => current.map(item => item.id === id ? { ...item, voters: voted ? item.voters.filter(who => who !== 'you') : [...item.voters, 'you'] } : item))
    note(voted ? `You took back your vote for ${idea.name}.` : `You voted for ${idea.name}.`)
  }
  const plan = (id: string, day: Day) => {
    capture()
    const idea = ideas.find(item => item.id === id)!
    const removing = idea.day === day
    const label = days.find(item => item.id === day)!.label
    setIdeas(current => current.map(item => item.id === id ? { ...item, day: removing ? null : day } : item))
    note(removing ? `You took ${idea.name} off ${label}.` : `You planned ${idea.name} for ${label}.`)
  }

  const ranked = [...ideas].sort((a, b) => b.voters.length - a.voters.length || seed.findIndex(item => item.id === a.id) - seed.findIndex(item => item.id === b.id))
  const planned = ideas.reduce((sum, idea) => sum + (idea.day ? idea.cost : 0), 0)
  const shownPlanned = useCounted(planned)
  // Signed, so going over counts down through zero before the label turns.
  const shownRemaining = useCounted(TARGET - planned)
  const over = shownRemaining < 0
  const perTraveler = useCounted(Math.round(planned / 4))

  return <div className="showcase-board" ref={boardRef}>
    <header className="board-head">
      <div>
        <h3>San Diego weekend</h3>
        <p>June 12 – 14, for four</p>
      </div>
      <p className="board-note">An example trip to try. Nothing here is saved.</p>
    </header>

    <section className="demo demo-vote" aria-labelledby="demo-vote-title">
      <div className="demo-label"><h4 id="demo-vote-title">Vote on ideas</h4><p>The favorites rise to the top.</p></div>
      <ol className="idea-list">
        {ranked.map(idea => {
          const mine = idea.voters.includes('you')
          return <li key={idea.id} data-flip={`idea-${idea.id}`} className={mine ? 'idea is-voted' : 'idea'}>
            <div className="idea-text">
              <strong>{idea.name}</strong>
              <span>{money(idea.cost)} for the group, suggested by {idea.by}</span>
            </div>
            <div className="idea-voters" aria-hidden="true">{idea.voters.map(who => <Avatar key={who} who={who} />)}</div>
            <button className="idea-vote" aria-pressed={mine} aria-label={`Vote for ${idea.name}, ${idea.voters.length} ${idea.voters.length === 1 ? 'vote' : 'votes'}`} onClick={() => vote(idea.id)}>
              <ArrowUp size={16} /><b key={idea.voters.length}>{idea.voters.length}</b>
            </button>
            <div className="idea-days" role="group" aria-label={`Plan ${idea.name}`}>
              {days.map(day => <button key={day.id} aria-pressed={idea.day === day.id} aria-label={`${idea.day === day.id ? 'Remove' : 'Plan'} ${idea.name} ${idea.day === day.id ? 'from' : 'for'} ${day.label}`}
                onClick={() => plan(idea.id, day.id)}>{day.label.slice(0, 3)}</button>)}
            </div>
          </li>
        })}
      </ol>
    </section>

    <section className="demo demo-days" aria-labelledby="demo-days-title">
      <div className="demo-label"><h4 id="demo-days-title">Plan the days</h4><p>Pick a day and the idea moves into the plan.</p></div>
      <div className="day-columns">
        {days.map(day => {
          const items = ideas.filter(idea => idea.day === day.id)
          return <div className="day-column" key={day.id}>
            <h5>{day.label}<span>{day.date}</span></h5>
            {items.length ? <ul>{items.map(idea => <li key={idea.id} data-flip={`plan-${idea.id}`} data-flip-from={`idea-${idea.id}`}>
              <span><strong>{idea.name}</strong>{money(idea.cost)}</span>
              <button aria-label={`Remove ${idea.name} from ${day.label}`} onClick={() => plan(idea.id, day.id)}><X size={15} /></button>
            </li>)}</ul> : <p className="day-empty">Free day. Room to wander.</p>}
          </div>
        })}
      </div>
    </section>

    <section className="demo demo-budget" aria-labelledby="demo-budget-title">
      <div className="demo-label"><h4 id="demo-budget-title">Watch the budget</h4><p>Every planned idea adds its estimate.</p></div>
      <div className="budget-figures">
        <div><span>Planned</span><strong>{money(shownPlanned)}</strong></div>
        <div><span>{over ? 'Over budget' : 'Left of ' + money(TARGET)}</span><strong className={over ? 'is-over' : undefined}>{money(Math.abs(shownRemaining))}</strong></div>
        <div><span>Each, split four ways</span><strong>{money(perTraveler)}</strong></div>
      </div>
      <div className={planned > TARGET ? 'budget-track is-over' : 'budget-track'} aria-hidden="true">
        <span style={{ '--fill': Math.min(1, planned / TARGET) } as CSSProperties} />
      </div>
    </section>

    <section className="demo demo-together" aria-labelledby="demo-together-title">
      <div className="demo-label"><h4 id="demo-together-title">Plan together</h4><p>You, with three example travelers.</p></div>
      <div className="together-people" aria-hidden="true">{['you', 'MC', 'LM', 'SK'].map(who => <Avatar key={who} who={who} />)}</div>
      <ul className="together-log">
        {log.map((entry, index) => <li key={`${log.length - index}`}><Avatar who="you" />{entry}</li>)}
        {log.length < 3 && <li><Avatar who="SK" />SK planned Little Italy dinner for Friday.</li>}
        {log.length < 2 && <li><Avatar who="MC" />MC suggested La Jolla Cove kayaking.</li>}
      </ul>
    </section>

    <p className="showcase-live" aria-live="polite">{message}</p>
  </div>
}
