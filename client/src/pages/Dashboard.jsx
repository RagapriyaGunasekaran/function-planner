import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CalendarDays, MapPin, Plus, Search, Users } from 'lucide-react'
import Journey from '../components/Journey'
import VendorOverview from '../components/VendorOverview'
import { Alert, Badge, Button, EmptyState, PageHeader, Photo, Spinner } from '../components/ui'
import { useAuth } from '../auth/AuthContext'
import { api } from '../api'
import { daysUntil, formatDate, typeOf } from '../data/occasionTypes'

function FunctionCard({ o }) {
  const t = typeOf(o.type)
  const d = daysUntil(o.date)
  return (
    <Link
      to={`/functions/${o.id}`}
      className="group overflow-hidden rounded-2xl border border-gold/30 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
    >
      <Photo src={t.image} className="relative h-36">
        <span className="absolute left-3 top-3">
          <Badge>{t.label}</Badge>
        </span>
      </Photo>
      <div className="p-5">
        <h3 className="font-display text-lg text-maroon">{o.title}</h3>
        <p className="mt-1 text-sm text-stone-600">
          {formatDate(o.date)} · {o.city}
        </p>
        <div className="mt-3 flex items-center justify-between text-xs text-stone-600">
          <span>{o.expectedGuests} guests</span>
          <span className="font-medium text-maroon">
            {d < 0 ? 'Past' : d === 0 ? 'Today' : `${d} days to go`}
          </span>
        </div>
      </div>
    </Link>
  )
}

function HostDashboard() {
  const { user, token } = useAuth()
  const [occasions, setOccasions] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    api('/occasions', { token })
      .then((d) => !cancelled && setOccasions(d.occasions))
      .catch((e) => !cancelled && setError(e.message))
    return () => {
      cancelled = true
    }
  }, [token])

  const next = occasions?.find((o) => daysUntil(o.date) >= 0)
  const today = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })

  return (
    <>
      <PageHeader
        eyebrow={today}
        title={`Welcome back, ${user.name.split(' ')[0]}`}
        actions={
          <>
            <Button as={Link} to="/browse" variant="secondary">
              <Search size={16} aria-hidden="true" /> Browse vendors
            </Button>
            <Button as={Link} to="/functions/new">
              <Plus size={16} aria-hidden="true" /> New function
            </Button>
          </>
        }
      />

      {error && <Alert>{error}</Alert>}
      {!occasions && !error && (
        <div className="flex justify-center py-20">
          <Spinner />
        </div>
      )}

      {occasions && occasions.length === 0 && (
        <EmptyState
          title="Plan your first function"
          text="Create a function to get a suggested timeline, then browse vendors and start requesting quotations."
          action={
            <Button as={Link} to="/functions/new">
              <Plus size={16} aria-hidden="true" /> New function
            </Button>
          }
        />
      )}

      {next && (
        <div className="space-y-6">
          <section className="relative overflow-hidden rounded-3xl text-cream">
            <Photo src={typeOf(next.type).image} className="absolute inset-0" />
            <div className="absolute inset-0 bg-gradient-to-r from-maroon-dark via-maroon-dark/85 to-maroon-dark/40" />
            <div className="relative flex flex-wrap items-end justify-between gap-6 p-6 sm:p-8">
              <div>
                <p className="text-sm text-gold">Next function</p>
                <h2 className="font-display text-3xl sm:text-4xl">{next.title}</h2>
                <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-cream/90">
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays size={15} aria-hidden="true" /> {formatDate(next.date)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin size={15} aria-hidden="true" /> {next.city}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Users size={15} aria-hidden="true" /> {next.expectedGuests} guests
                  </span>
                </p>
                <Button as={Link} to={`/functions/${next.id}`} variant="secondary" className="mt-5">
                  Open function <ArrowRight size={16} aria-hidden="true" />
                </Button>
              </div>
              <div className="text-right">
                <div className="font-display text-6xl leading-none text-gold">{daysUntil(next.date)}</div>
                <div className="text-sm text-cream/90">days to go</div>
              </div>
            </div>
          </section>

          <Journey date={next.date} />
        </div>
      )}

      {occasions && occasions.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-4 font-display text-2xl text-maroon">Your functions</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {occasions.map((o) => (
              <FunctionCard key={o.id} o={o} />
            ))}
          </div>
        </section>
      )}
    </>
  )
}

export default function Dashboard() {
  const { user } = useAuth()
  return user.role === 'VENDOR' ? <VendorOverview /> : <HostDashboard />
}