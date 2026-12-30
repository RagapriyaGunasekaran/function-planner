import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { Alert, Badge, Button, Card, EmptyState, PageHeader, Spinner } from './ui'
import { useAuth } from '../auth/AuthContext'
import { api } from '../api'
import { formatDate, typeOf } from '../data/occasionTypes'
import { timeLeft } from '../data/requests'
import useFocusTick from '../hooks/useFocusTick'

function Stat({ value, label, children }) {
  return (
    <Card className="p-5">
      <div className="font-display text-4xl text-maroon">{value}</div>
      <div className="mt-1 text-sm text-stone-700">{label}</div>
      {children}
    </Card>
  )
}

export default function VendorOverview() {
  const tick = useFocusTick()
  const { user, token } = useAuth()
  const [state, setState] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    Promise.all([api('/vendor/listing', { token }), api('/vendor/requests', { token })])
      .then(([l, r]) => !cancelled && setState({ listing: l.listing, requests: r.requests }))
      .catch((e) => !cancelled && setError(e.message))
    return () => {
      cancelled = true
    }
  }, [token, tick])

  const title = `Welcome, ${user.name.split(' ')[0]}`

  if (error) {
    return (
      <>
        <PageHeader title={title} />
        <Alert>{error}</Alert>
      </>
    )
  }
  if (!state) {
    return (
      <div className="flex justify-center py-24">
        <Spinner />
      </div>
    )
  }

  if (!state.listing) {
    return (
      <>
        <PageHeader title={title} />
        <EmptyState
          title="Create your listing"
          text="Families find you through your listing. Add your service, price and location to start receiving requests."
          action={
            <Button as={Link} to="/listing">
              Create listing
            </Button>
          }
        />
      </>
    )
  }

  const pending = state.requests.filter((r) => r.status === 'PENDING')
  const accepted = state.requests.filter((r) => r.status === 'ACCEPTED')

  return (
    <>
      <PageHeader
        title={title}
        eyebrow={state.listing.name}
        actions={
          <Button as={Link} to="/vendor/calendar" variant="secondary">
            Open calendar
          </Button>
        }
      />

      <div className="grid gap-5 sm:grid-cols-3">
        <Stat value={pending.length} label="Waiting for your reply">
          {pending.length > 0 && (
            <div className="mt-3">
              <Badge tone="warning">Reply soon</Badge>
            </div>
          )}
        </Stat>
        <Stat value={accepted.length} label="Accepted requests" />
        <Stat value={state.listing.isActive ? 'Visible' : 'Hidden'} label="Your listing">
          <Link to="/listing" className="mt-3 inline-block text-sm text-maroon underline">
            Edit listing
          </Link>
        </Stat>
      </div>

      <section className="mt-10">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-2xl text-maroon">Newest requests</h2>
          <Link to="/vendor/requests" className="inline-flex items-center gap-1 text-sm text-maroon underline">
            See all <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
        {pending.length === 0 ? (
          <p className="rounded-xl border border-dashed border-gold/60 bg-white/60 p-6 text-sm text-stone-600">
            No requests are waiting. New ones will appear here.
          </p>
        ) : (
          <ul className="space-y-3">
            {pending.slice(0, 3).map((r) => (
              <li key={r.id}>
                <Link
                  to="/vendor/requests"
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold/30 bg-white p-4 shadow-sm hover:shadow-md"
                >
                  <div>
                    <div className="font-medium text-maroon-dark">{typeOf(r.occasion.type).label}</div>
                    <div className="text-sm text-stone-600">
                      {formatDate(r.date)} · {r.occasion.city} · {r.guests} guests
                    </div>
                  </div>
                  <span className="text-xs text-stone-600">Reply within: {timeLeft(r.expiresAt)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}