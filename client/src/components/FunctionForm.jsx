import { useState } from 'react'
import { Alert, Button, Input, Select } from './ui'
import { occasionTypes } from '../data/occasionTypes'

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
    <form onSubmit={submit} className="space-y-5">
      <Input
        label="Title"
        placeholder="For example: Anu's valaikaappu"
        value={form.title}
        onChange={set('title')}
        required
      />

      <Select label="Type of function" value={form.type} onChange={set('type')}>
        {occasionTypes.map((t) => (
          <option key={t.value} value={t.value}>
            {t.label}
          </option>
        ))}
      </Select>

      <div className="grid gap-5 sm:grid-cols-2">
        <Input label="Date" type="date" min={today} value={form.date} onChange={set('date')} required />
        <Input label="City" value={form.city} onChange={set('city')} required />
      </div>

      <div>
        <label htmlFor="guests" className="text-sm font-medium text-maroon-dark">
          Expected guests: <span className="font-semibold">{form.expectedGuests}</span>
        </label>
        <input
          id="guests"
          type="range"
          min={10}
          max={1000}
          step={10}
          value={form.expectedGuests}
          onChange={set('expectedGuests')}
          className="mt-2 w-full accent-maroon"
        />
      </div>

      {error && <Alert>{error}</Alert>}

      <div className="flex gap-3">
        <Button type="submit" busy={busy}>
          {submitLabel}
        </Button>
        {onCancel && (
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  )
}