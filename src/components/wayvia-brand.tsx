import { Compass } from 'lucide-react'
import { Link } from 'react-router-dom'

export function WayviaMark() {
  return <span className="brand-mark"><Compass size={19} strokeWidth={1.8} aria-hidden="true" /></span>
}

/**
 * The compass and wordmark, the same on every page. It links home; pass an
 * in-page `href` such as "#top" where the visitor is already there.
 */
export function WayviaBrand({ href, label = 'Wayvia home' }: { href?: `#${string}`; label?: string }) {
  const content = <><WayviaMark /><span>Wayvia</span></>
  return href
    ? <a className="brand workspace-brand" href={href} aria-label={label}>{content}</a>
    : <Link className="brand workspace-brand" to="/" aria-label={label}>{content}</Link>
}
