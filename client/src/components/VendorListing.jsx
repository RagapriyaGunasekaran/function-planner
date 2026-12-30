import { useEffect, useState } from 'react'
import { MapPin } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { api } from '../api'
import { categories, catOf, unitLabel } from '../data/categories'
import { fmt } from '../data/pricing'
import { Alert, Badge, Button, Card, Input, PageHeader, Photo, Select, Spinner, Textarea } from './ui'

const empty = {
  category: 'HALL',
  name: '',
  city: '',
  area: '',
  description: '',
  priceFrom: '',
  capacity: '',
  imageUrl: '',
  isActive: true,
}

export default function VendorListing() {
  const { token } = useAuth()
  const [form, setForm] = useState(empty)
  const [loaded, setLoaded] = useState(false)
  const [exists, setExists] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let cancelled = false
    api('/vendor/listing', { token })
      .then(({ listing }) => {
        if (cancelled) return
        if (listing) {
          setExists(true)
          setForm({
            category: listing.category,
            name: listing.name,
            city: listing.city,
            area: listing.area ?? '',
            description: listing.description,
            priceFrom: listing.priceFrom,
            capacity: listing.capacity ?? '',
            imageUrl: listing.imageUrl ?? '',
            isActive: listing.isActive,
          })
        }
        setLoaded(true)
      })
      .catch((e) => {
        if (cancelled) return
        setError(e.message)
        setLoaded(true)
      })
    return () => {
      cancelled = true
    }
  }, [token])

  const set = (key) => (e) => {
    setSaved(false)
    setForm((f) => ({ ...f, [key]: e.target.value }))
  }

  const cat = catOf(form.category)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setSaved(false)
    setBusy(true)
    try {
      const body = {
        category: form.category,
        name: form.name,
        city: form.city,
        description: form.description,
        priceFrom: Number(form.priceFrom),
        isActive: form.isActive,
      }
      if (form.area.trim()) body.area = form.area
      if (form.category === 'HALL' && form.capacity !== '') body.capacity = Number(form.capacity)
      if (form.imageUrl.trim()) body.imageUrl = form.imageUrl

      await api('/vendor/listing', { method: 'PUT', body, token })
      setExists(true)
      setSaved(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (!loaded) {
    return (
      <div className="flex justify-center py-24">
        <Spinner />
      </div>
    )
  }

  return (
    <>
      <PageHeader
        title={exists ? 'My listing' : 'Create your listing'}
        subtitle="This is what families see when they browse vendors. In this prototype, all listings are demo data."
        actions={
          <>
            <Badge tone={form.isActive ? 'success' : 'neutral'}>{form.isActive ? 'Visible to families' : 'Hidden'}</Badge>
            <Button type="submit" form="listing-form" busy={busy}>
              {exists ? 'Save changes' : 'Create listing'}
            </Button>
          </>
        }
      />

      <div className="grid items-start gap-6 lg:grid-cols-[1.4fr_1fr]">
        <form id="listing-form" onSubmit={submit} className="space-y-6">
          <Card className="space-y-4">
            <h2 className="font-display text-xl text-maroon">Business</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Select label="Service category" value={form.category} onChange={set('category')}>
                {categories.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </Select>
              <Input label="Business name" value={form.name} onChange={set('name')} required />
            </div>
            <Textarea
              label="Description"
              rows={4}
              hint="At least 10 characters"
              value={form.description}
              onChange={set('description')}
              required
            />
          </Card>

          <Card className="space-y-4">
            <h2 className="font-display text-xl text-maroon">Location and pricing</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="City" value={form.city} onChange={set('city')} required />
              <Input label="Area (optional)" value={form.area} onChange={set('area')} />
              <Input
                label={`Starting price (₹ ${unitLabel[cat.unit]})`}
                type="number"
                min={1}
                value={form.priceFrom}
                onChange={set('priceFrom')}
                required
              />
              {form.category === 'HALL' && (
                <Input
                  label="Seating capacity"
                  type="number"
                  min={10}
                  value={form.capacity}
                  onChange={set('capacity')}
                  required
                />
              )}
            </div>
          </Card>

          <Card className="space-y-4">
            <h2 className="font-display text-xl text-maroon">Photo and visibility</h2>
            <Input
              label="Image link (optional)"
              hint="Must start with https://"
              value={form.imageUrl}
              onChange={set('imageUrl')}
            />
            <label className="flex min-h-[44px] items-center gap-3 text-sm text-maroon-dark">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => {
                  setSaved(false)
                  setForm((f) => ({ ...f, isActive: e.target.checked }))
                }}
                className="h-5 w-5 accent-maroon"
              />
              Visible to families
            </label>
          </Card>

                <div className="mb-6 space-y-3">
        {error && <Alert>{error}</Alert>}
        {saved && <Alert tone="success">Saved.</Alert>}
      </div>
        </form>

        <aside className="lg:sticky lg:top-6">
          <p className="mb-2 text-sm text-stone-600">How families see your listing</p>
          <article className="overflow-hidden rounded-2xl border border-gold/30 bg-white shadow-sm">
                        <Photo src={/^(https:\/\/|\/images\/)/.test(form.imageUrl) ? form.imageUrl : null} className="relative h-40">
              <span className="absolute left-3 top-3">
                <Badge>{cat.label}</Badge>
              </span>
            </Photo>
            <div className="p-5">
              <h3 className="font-display text-lg text-maroon">{form.name || 'Your business name'}</h3>
              <p className="mt-0.5 flex items-center gap-1 text-xs text-stone-600">
                <MapPin size={13} aria-hidden="true" />
                {form.area ? `${form.area}, ` : ''}
                {form.city || 'City'}
              </p>
              <p className="mt-3 line-clamp-3 text-sm text-stone-700">{form.description || 'Your description'}</p>
              <div className="mt-4 flex items-baseline justify-between">
                <span className="font-display text-lg text-maroon">
                  from {form.priceFrom ? fmt(Number(form.priceFrom)) : '₹0'}{' '}
                  <span className="text-xs text-stone-600">{unitLabel[cat.unit]}</span>
                </span>
                {form.category === 'HALL' && form.capacity && (
                  <span className="text-xs text-stone-600">Seats {form.capacity}</span>
                )}
              </div>
            </div>
          </article>
        </aside>
      </div>
    </>
  )
}