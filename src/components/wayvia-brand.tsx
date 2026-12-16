import { Compass } from 'lucide-react'
import { Link } from 'react-router-dom'

export function WayviaMark() {
  return <span className="brand-mark"><Compass size={19} strokeWidth={1.8} aria-hidden="true" /></span>
}

/** The compass and wordmark, the same on sign-in and in the workspace. */
export function WayviaBrand() {
  return <Link className="brand workspace-brand" to="/" aria-label="Wayvia home"><WayviaMark /><span>Wayvia</span></Link>
}
