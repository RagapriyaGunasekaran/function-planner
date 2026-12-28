import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { MapPin } from 'lucide-react'
import { Alert, Badge, Button, Card, EmptyState, Input, PageHeader, Photo, Select, Spinner } from '../components/ui'
import { useAuth } from '../auth/AuthContext'
import { api } from '../api'
import { categories, catOf, unitLabel } from '../data/categories'
import { daysUntil, formatDate } from '../data/occasionTypes'
import { fmt } from '../data/pricing'

const sorters = {
  'price-asc': (a, b) => a.priceFrom - b.priceFrom,
  'price-desc': (a, b) => b.priceFrom - a.priceFrom,
  name: (a, b) => a.name.localeCompare(b.name),
}

export default function Browse() {
  const { token } = useAuth()
  const [all, setAll] = useState(null)
  const [occasions, setOccasions] = useState([])
  const [functionId, setFunctionId] = useState('')
  const [error, setError] = useState('')
  const [category, setCategory] = useState('')
  const [city, setCity] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [sort, setSort] = useState('price-asc')

  useEffect(() => {
    let cancelled = false
    Promise.all([api('/listings', { token }), api('/occasions', { token })])
      .then(([l, o]) => {
        if (cancelled) return
        setAll(l.listings)
        setOccasions(o.occasions)
        const pick = o.occasions.find((x) => daysUntil(x.date) >= 0) ?? o.occasions[0]
        setFunctionId(pick ? String(pick.id) : '')
      })
      .catch((e) => !cancelled && setError(e.message))
    return () => {
      cancelled = true
    }
  }, [token])

  const counts = useMemo(() => {
    const m = {}
    ;(all ?? []).forEach((l) => {
      m[l.category] = (m[l.category] || 0) + 1
    })
    return m
  }, [all])

  const shown = useMemo(() => {
    const q = city.trim().toLowerCase()
    return (all ?? [])
      .filter(
        (l) =>
          (!category || l.category === category) &&
          (!q || l.city.toLowerCase().includes(q)) &&
          (!maxPrice || l.priceFrom <= Number(maxPrice))
      )
      .sort(sorters[sort])
  }, [all, category, city, maxPrice, sort])

  const current = occasions.find((o) => String(o.id) === functionId)

  const catButton = (value, label, count) => (
    <button
      key={value || 'all'}
      type="button"
      aria-pressed={category === value}
      onClick={() => setCategory(value)}
      className={`flex min-h-[40px] w-full items-center justify-between rounded-lg px-3 text-sm transition ${
        category === value ? 'bg-gold/25 font-semibold text-maroon-dark' : 'text-stone-700 hover:bg-gold/10'
      }`}
    >
      <span>{label}</span>
      <span className="text-xs text-stone-600">{count}</span>
    </button>
  )

  return (
    <>
      <PageHeader
        back={{ to: '/dashboard', label: 'Overview' }}
        title="Browse vendors"
        subtitle="Demo vendors for the prototype. Requesting quotations comes next."
      />

      {error && <Alert>{error}</Alert>}
      {!all && !error && (
        <div className="flex justify-center py-24">
          <Spinner />
        </div>
      )}

      {all && (
        <div className="space-y-6">
          <Card className="flex flex-wrap items-center justify-between gap-4 p-4">
            {current ? (
              <>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                  <span className="text-stone-600">Planning for</span>
                  <span className="font-semibold text-maroon-dark">{current.title}</span>
                  <span className="text-stone-600">
                    {formatDate(current.date)} · {current.city}
                  </span>
                </div>
                {occasions.length > 1 && (
                  <Select
                    aria-label="Choose function"
                    value={functionId}
                    onChange={(e) => setFunctionId(e.target.value)}
                    className="w-56"
                  >
                    {occasions.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.title}
                      </option>
                    ))}
                  </Select>
                )}
              </>
            ) : (
              <>
                <p className="text-sm text-stone-700">Create a function first, so quotations can be attached to it.</p>
                <Button as={Link} to="/functions/new">
                  New function
                </Button>
              </>
            )}
          </Card>

          <div className="grid items-start gap-6 lg:grid-cols-[240px_1fr]">
            <Card className="space-y-4 p-4">
              <div className="lg:hidden">
                <Select label="Category" value={category} onChange={(e) => setCategory(e.target.value)}>
                  <option value="">All ({all.length})</option>
                  {categories.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label} ({counts[c.value] || 0})
                    </option>
                  ))}
                </Select>
              </div>
              <div className="hidden lg:block">
                <p className="mb-2 text-sm font-medium text-maroon-dark">Category</p>
                <div className="flex flex-col gap-0.5">
                  {catButton('', 'All', all.length)}
                  {categories.map((c) => catButton(c.value, c.label, counts[c.value] || 0))}
                </div>
              </div>
              <Input label="City" value={city} onChange={(e) => setCity(e.target.value)} />
              <Input
                label="Max starting price (₹)"
                type="number"
                min={1}
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
              />
            </Card>

            <section>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-stone-600">
                  {shown.length} vendor{shown.length === 1 ? '' : 's'}
                </p>
                <Select aria-label="Sort by" value={sort} onChange={(e) => setSort(e.target.value)} className="w-52">
                  <option value="price-asc">Price: low to high</option>
                  <option value="price-desc">Price: high to low</option>
                  <option value="name">Name</option>
                </Select>
              </div>

              {shown.length === 0 ? (
                <EmptyState
                  title="No vendors match"
                  text="Try another category, clear the city, or raise the price limit."
                  action={
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setCategory('')
                        setCity('')
                        setMaxPrice('')
                      }}
                    >
                      Clear filters
                    </Button>
                  }
                />
              ) : (
                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {shown.map((l) => (
                    <article
                      key={l.id}
                      className="flex flex-col overflow-hidden rounded-2xl border border-gold/30 bg-white shadow-sm"
                    >
                      <Photo src={l.imageUrl} className="relative h-40">
                        <span className="absolute left-3 top-3">
                          <Badge>{catOf(l.category).label}</Badge>
                        </span>
                      </Photo>
                      <div className="flex flex-1 flex-col p-5">
                        <h3 className="font-display text-lg text-maroon">{l.name}</h3>
                        <p className="mt-0.5 flex items-center gap-1 text-xs text-stone-600">
                          <MapPin size={13} aria-hidden="true" />
                          {l.area ? `${l.area}, ` : ''}
                          {l.city}
                        </p>
                        <p className="mt-3 line-clamp-3 text-sm text-stone-700">{l.description}</p>
                        <div className="mt-auto flex items-baseline justify-between pt-4">
                          <span className="font-display text-lg text-maroon">
                            from {fmt(l.priceFrom)} <span className="text-xs text-stone-600">{unitLabel[l.priceUnit]}</span>
                          </span>
                          {l.capacity && <span className="text-xs text-stone-600">Seats {l.capacity}</span>}
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}
    </>
  )
}