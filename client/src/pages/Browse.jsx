import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Footer from '../components/Footer'
import { useAuth } from '../auth/AuthContext'
import { api } from '../api'
import { categories, catOf, unitLabel } from '../data/categories'
import { fmt } from '../data/pricing'

const input =
  'rounded-xl border border-gold/50 bg-white px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-gold'

function Photo({ src }) {
  return (
    <div className="h-40 overflow-hidden rounded-t-2xl bg-gradient-to-br from-maroon via-maroon-dark to-gold">
      {src && (
        <img
          src={src}
          alt=""
          className="h-full w-full object-cover"
          onError={(e) => (e.currentTarget.style.display = 'none')}
        />
      )}
    </div>
  )
}

export default function Browse() {
  const { token } = useAuth()
  const [category, setCategory] = useState('')
  const [city, setCity] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [listings, setListings] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const params = new URLSearchParams()
    if (category) params.set('category', category)
    if (city.trim()) params.set('city', city.trim())
    if (maxPrice) params.set('maxPrice', maxPrice)

    let cancelled = false
    const timer = setTimeout(() => {
      api(`/listings?${params}`, { token })
        .then((d) => {
          if (cancelled) return
          setListings(d.listings)
          setError('')
        })
        .catch((e) => !cancelled && setError(e.message))
    }, 300)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [category, city, maxPrice, token])

  return (
    <>
      <section className="min-h-[70vh] bg-cream px-4 pb-16 pt-16">
        <div className="mx-auto max-w-6xl">
          <Link to="/dashboard" className="text-sm text-maroon underline">
            ← Dashboard
          </Link>
          <h1 className="mt-2 font-display text-3xl text-maroon">Browse service providers</h1>
          <p className="mt-1 text-sm text-gray-600">
            These are demo vendors for the prototype. Requests and quotations come next.
          </p>

          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setCategory('')}
              className={`rounded-full border px-3.5 py-1.5 text-sm ${
                category === '' ? 'border-gold bg-gold font-semibold text-maroon-dark' : 'border-gold/50 text-maroon'
              }`}
            >
              All
            </button>
            {categories.map((c) => (
              <button
                key={c.value}
                type="button"
                onClick={() => setCategory(c.value)}
                className={`rounded-full border px-3.5 py-1.5 text-sm ${
                  category === c.value
                    ? 'border-gold bg-gold font-semibold text-maroon-dark'
                    : 'border-gold/50 text-maroon'
                }`}
              >
                {c.emoji} {c.label}
              </button>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap gap-3">
            <input
              className={input}
              placeholder="City"
              value={city}
              onChange={(e) => setCity(e.target.value)}
            />
            <input
              className={input}
              type="number"
              min={1}
              placeholder="Max starting price (₹)"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
            />
          </div>

          {error && <p className="mt-4 text-red-600">{error}</p>}
          {!listings && !error && <p className="mt-6 text-maroon">Loading...</p>}
          {listings && listings.length === 0 && (
            <p className="mt-6 rounded-xl bg-gold/10 p-4 text-sm text-gray-700">
              No vendors match these filters yet.
            </p>
          )}

          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {listings?.map((l) => {
              const c = catOf(l.category)
              return (
                <article key={l.id} className="overflow-hidden rounded-2xl border border-gold/50 bg-white">
                  <Photo src={l.imageUrl} />
                  <div className="p-4">
                    <div className="font-tamil text-xs text-gold">{c.ta}</div>
                    <h2 className="font-display text-lg text-maroon">{l.name}</h2>
                    <p className="text-xs text-gray-500">
                      {l.area ? `${l.area}, ` : ''}
                      {l.city}
                    </p>
                    <p className="mt-2 line-clamp-3 text-sm text-gray-700">{l.description}</p>
                    <div className="mt-3 flex items-baseline justify-between">
                      <span className="font-display text-lg text-maroon">
                        from {fmt(l.priceFrom)}{' '}
                        <span className="text-xs text-gray-500">{unitLabel[l.priceUnit]}</span>
                      </span>
                      {l.capacity && <span className="text-xs text-gray-500">Seats {l.capacity}</span>}
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        </div>
      </section>
      <Footer />
    </>
  )
}