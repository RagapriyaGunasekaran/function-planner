import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Footer from '../components/Footer'
import { useAuth } from '../auth/AuthContext'
import { api } from '../api'
import { formatDate, typeOf } from '../data/occasionTypes'
import VendorListing from '../components/VendorListing'

function HostDashboard() {
  const { token } = useAuth()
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

  return (
    <>
      <div className="mt-6 flex items-center justify-between">
        <h2 className="font-display text-2xl text-maroon">Your functions</h2>
                <div className="flex gap-2">
          <Link to="/browse" className="rounded-full border border-gold px-5 py-2 text-sm text-maroon">
            Browse vendors
          </Link>
          <Link to="/functions/new" className="rounded-full bg-maroon px-5 py-2 text-sm font-semibold text-gold">
            + New function
          </Link>
        </div>
      </div>

      {error && <p className="mt-4 text-red-600">{error}</p>}
      {!occasions && !error && <p className="mt-4 text-maroon">Loading...</p>}
      {occasions && occasions.length === 0 && (
        <p className="mt-4 rounded-xl bg-gold/10 p-4 text-sm text-gray-700">
          You have no functions yet. Create one to start planning.
        </p>
      )}

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {occasions?.map((o) => {
          const t = typeOf(o.type)
          return (
            <Link
              key={o.id}
              to={`/functions/${o.id}`}
              className="rounded-2xl border border-gold/50 bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-lg"
            >
              <div className="font-tamil text-xs text-gold">{t.ta}</div>
              <div className="font-display text-xl text-maroon">
                {t.emoji} {o.title}
              </div>
              <div className="mt-2 text-sm text-gray-600">
                {formatDate(o.date)} · {o.city} · {o.expectedGuests} guests
              </div>
            </Link>
          )
        })}
      </div>
    </>
  )
}

export default function Dashboard() {
  const { user, logout } = useAuth()

  return (
    <>
      <section className="min-h-[70vh] bg-cream px-4 pb-16 pt-16">
        <div className="mx-auto max-w-4xl rounded-3xl bg-white p-8 gold-border">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-3xl text-maroon">Welcome, {user.name}</h1>
              <p className="text-sm text-gray-600">
                Logged in as a {user.role === 'HOST' ? 'host (family)' : 'vendor'}.
              </p>
            </div>
            <button
              type="button"
              onClick={logout}
              className="rounded-full border border-gold px-5 py-2 text-sm text-maroon"
            >
              Log out
            </button>
          </div>

          {user.role === 'HOST' ? (
            <HostDashboard />
          ) : (
            <VendorListing />
          )}
        </div>
      </section>
      <Footer />
    </>
  )
}