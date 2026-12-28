import { useEffect, useState } from 'react'
import { useAuth } from '../auth/AuthContext'
import { api } from '../api'
import { categories, catOf, unitLabel } from '../data/categories'

const input =
  'w-full rounded-xl border border-gold/50 bg-white px-4 py-3 outline-none focus:ring-2 focus:ring-gold'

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
      .catch((e) => !cancelled && (setError(e.message), setLoaded(true)))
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

  if (!loaded) return <p className="mt-6 text-maroon">Loading...</p>

  return (
    <form onSubmit={submit} className="mt-6 space-y-4">
      <h2 className="font-display text-2xl text-maroon">{exists ? 'Your listing' : 'Create your listing'}</h2>
      <p className="rounded-xl bg-gold/10 p-3 text-xs text-gray-700">
        This is a prototype, so all listings are shown to families as demo data.
      </p>

      <label className="block text-sm text-maroon">
        Service category
        <select className={`${input} mt-1`} value={form.category} onChange={set('category')}>
          {categories.map((c) => (
            <option key={c.value} value={c.value}>
              {c.emoji} {c.label}
            </option>
          ))}
        </select>
      </label>

      <label className="block text-sm text-maroon">
        Business name
        <input className={`${input} mt-1`} value={form.name} onChange={set('name')} required />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm text-maroon">
          City
          <input className={`${input} mt-1`} value={form.city} onChange={set('city')} required />
        </label>
        <label className="block text-sm text-maroon">
          Area (optional)
          <input className={`${input} mt-1`} value={form.area} onChange={set('area')} />
        </label>
      </div>

      <label className="block text-sm text-maroon">
        Description
        <textarea
          rows={4}
          className={`${input} mt-1`}
          value={form.description}
          onChange={set('description')}
          required
        />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm text-maroon">
          Starting price (₹ {unitLabel[cat.unit]})
          <input
            type="number"
            min={1}
            className={`${input} mt-1`}
            value={form.priceFrom}
            onChange={set('priceFrom')}
            required
          />
        </label>
        {form.category === 'HALL' && (
          <label className="block text-sm text-maroon">
            Seating capacity
            <input
              type="number"
              min={10}
              className={`${input} mt-1`}
              value={form.capacity}
              onChange={set('capacity')}
              required
            />
          </label>
        )}
      </div>

      <label className="block text-sm text-maroon">
        Image link (optional, must start with https://)
        <input className={`${input} mt-1`} value={form.imageUrl} onChange={set('imageUrl')} />
      </label>

      <label className="flex items-center gap-2 text-sm text-maroon">
        <input
          type="checkbox"
          checked={form.isActive}
          onChange={(e) => {
            setSaved(false)
            setForm((f) => ({ ...f, isActive: e.target.checked }))
          }}
          className="accent-gold"
        />
        Visible to families
      </label>

      {error && <p className="text-sm text-red-600">{error}</p>}
      {saved && <p className="text-sm text-green-700">Saved.</p>}

      <button
        type="submit"
        disabled={busy}
        className="rounded-full bg-maroon px-6 py-3 font-semibold text-gold disabled:opacity-50"
      >
        {busy ? 'Saving...' : exists ? 'Save changes' : 'Create listing'}
      </button>
    </form>
  )
}