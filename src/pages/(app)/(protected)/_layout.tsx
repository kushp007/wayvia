import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react'
import { Link, Outlet } from 'react-router-dom'
import { AuthGate, AuthOverlay } from 'deepspace'
import { ArrowLeft } from 'lucide-react'
import { WayviaBrand, WayviaMark } from '@/components/wayvia-brand'
import { rememberInvite } from '@/lib/trip-invites'

export default function ProtectedLayout() {
  return (
    <AuthGate fallback={<SignedOutPanel />}>
      <Outlet />
    </AuthGate>
  )
}

function SignedOutPanel() {
  const [showAuthModal, setShowAuthModal] = useState(false)
  const closeAuthModal = useCallback(() => setShowAuthModal(false), [])

  return <>
    <div data-testid="app-navigation" className="signin" inert={showAuthModal}>
      <header className="signin-bar">
        <WayviaBrand />
        <Link className="signin-back" to="/"><ArrowLeft size={16} aria-hidden="true" /> Back to home</Link>
      </header>

      <main className="signin-split">
        <section className="signin-scene">
          <img src="/san-diego-coast.webp" alt="" fetchPriority="high" />
          <div>
            <h1>Great journeys begin together.</h1>
            <p>Discover new places, bring your favorite people, and turn shared ideas into unforgettable adventures.</p>
          </div>
        </section>

        <section className="signin-panel">
          <h2>Welcome to Wayvia.</h2>
          <p>Sign in to create trips, collaborate with friends, and plan your next adventure in one shared space.</p>
          <button data-testid="nav-sign-in-button" className="button-primary" aria-haspopup="dialog"
            onClick={() => { rememberInvite(); setShowAuthModal(true) }}>Continue to Wayvia</button>
          <p className="signin-note">Use Google or your email. Secure sign-in is powered by DeepSpace.</p>
        </section>
      </main>
    </div>
    {showAuthModal && <AuthDialog close={closeAuthModal} />}
  </>
}

/**
 * DeepSpace owns the form and every sign-in request. The SDK renders a plain
 * overlay, so this adds what a dialog needs around it: a role and name, focus
 * that moves in and comes back, Escape to close, and announced errors.
 */
function AuthDialog({ close }: { close: () => void }) {
  const dialog = useRef<HTMLDivElement>(null)

  useEffect(() => {
    dialog.current?.focus()
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') close() }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.querySelector<HTMLElement>('[data-testid="nav-sign-in-button"]')?.focus()
    }
  }, [close])

  // The email button is replaced by its form, which would drop keyboard focus.
  function followEmailForm(event: MouseEvent<HTMLDivElement>) {
    if (!(event.target as Element).closest('[data-testid="auth-email-toggle"]')) return
    requestAnimationFrame(() => dialog.current?.querySelector<HTMLInputElement>('input[type="email"]')?.focus())
  }

  return <div ref={dialog} className="auth-dialog" role="dialog" aria-modal="true" aria-label="Sign in to Wayvia"
    aria-live="polite" tabIndex={-1} onClick={followEmailForm}>
    <AuthOverlay providers={['google']} title="Sign in to Wayvia" description="Your trips and your group, in one place."
      logo={<WayviaMark />} onClose={close} />
  </div>
}
