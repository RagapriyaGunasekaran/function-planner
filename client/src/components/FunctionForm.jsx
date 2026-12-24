import { useState } from 'react'
import { occasionTypes } from '../data/occasionTypes'

const input =
  'w-full rounded-xl border border-gold/50 bg-white px-4 py-3 outline-none focus:ring-2 focus:ring-gold'

export default function FunctionForm({ initial, submitLabel, onSubmit, onCancel }) {
  const [form, setForm] = useState({
    title: initial?.title ?? '',
    type: initial?.type ?? 'MARRIAGE',
    date: initial?.date ? initial.date.slice(0, 10) : '',
    city: initial?.city ?? '',
    expectedGuests: initial?.expectedGuests ?? 100,
  })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const today = new Date().toLocaleDateString('en-CA') // YYYY-MM-DD in local time
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await onSubmit({ ...form, expectedGuests: Number(form.expectedGuests) })
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <label className="block text-sm text-maroon">
        Title
        <input
          className={`${input} mt-1`}
          placeholder="For example: Anu's valaikaappu"
          value={form.title}
          onChange={set('title')}
          required
        />
      </label>

      <label className="block text-sm text-maroon">
        Type of function
        <select className={`${input} mt-1`} value={form.type} onChange={set('type')}>
          {occasionTypes.map((t) => (
            <option key={t.value} value={t.value}>
              {t.emoji} {t.label}
            </option>
          ))}
        </select>
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm text-maroon">
          Date
          <input
            type="date"
            className={`${input} mt-1`}
            min={today}
            value={form.date}
            onChange={set('date')}
            required
          />
        </label>
        <label className="block text-sm text-maroon">
          City
          <input className={`${input} mt-1`} value={form.city} onChange={set('city')} required />
        </label>
      </div>

      <label className="block text-sm text-maroon">
        Expected guests: {form.expectedGuests}
        <input
          type="range"
          min={10}
          max={1000}
          step={10}
          value={form.expectedGuests}
          onChange={set('expectedGuests')}
          className="mt-2 w-full accent-gold"
        />
      </label>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={busy}
          className="rounded-full bg-maroon px-6 py-3 font-semibold text-gold disabled:opacity-50"
        >
          {busy ? 'Saving...' : submitLabel}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="rounded-full border border-gold px-6 py-3 text-maroon">
            Cancel
          </button>
        )}
      </div>
    </form>
  )
}