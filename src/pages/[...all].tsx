import { Link } from 'react-router-dom'
import { APP_NAME } from '../constants'

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center text-center px-4">
      <title>{`Not found · ${APP_NAME}`}</title>
      <meta name="robots" content="noindex" />
      <h1 className="text-5xl font-normal text-foreground [font-family:var(--font-display)] mb-2">404</h1>
      <p className="text-muted-foreground mb-6">Page not found</p>
      <Link
        to="/home"
        className="inline-flex min-h-11 items-center rounded-lg bg-primary px-4 py-2 text-base font-semibold text-primary-foreground"
      >
        Go home
      </Link>
    </main>
  )
}
