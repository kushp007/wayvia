
import { useNavigate } from 'react-router-dom'
import { Seo } from '../components/Seo'
import { seo } from '../seo'
import WayviaLanding from '../components/wayvia-landing'
import { rememberDestination } from '../lib/trip-start'

export default function Landing() {
  const navigate = useNavigate()

  return (
    <>
      <Seo {...seo} path="/" />
      <div data-testid="static-landing">
        <WayviaLanding onStart={destination => { rememberDestination(destination); navigate('/home') }} />
      </div>
    </>
  )
}
