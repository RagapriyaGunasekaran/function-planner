import { useEffect, useMemo, useState } from 'react'
import Dialog from './Dialog'
import { Alert, Button, Input } from './ui'
import { useAuth } from '../auth/AuthContext'
import { api } from '../api'
import { RELATION_SUGGESTIONS } from '../data/guests'

const empty = { name: '', phone: '', relation: '', members: '4' }

// use key={...} on this component so it starts fresh every time it opens
export default function AddGuestsDialog({ open, onClose, occasionId, invitedIds, onDone }) {
  const { token } = useAuth()
  const [mode, setMode] = useState('book')
  const [families, setFamilies] = useState(null)
  const [q, setQ] = useState('')
  const [picked, setPicked] = useState(() => new Set())
  const [form, setForm] = useState(empty)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!open) return
    let cancelled = false
    api('/families', { token })
      .then((d) => !cancelled && setFamilies(d.families))
      .catch((e) => !cancelled && setError(e.message))
    return () => {
      cancelled = true
    }
  }, [open, token])

  const available = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return (families ?? []).filter(
      (f) => !invitedIds.has(f.id) && (!needle || f.name.toLowerCase().includes(needle) || (f.phone ?? '').includes(needle))
    )
  }, [families, invitedIds, q])

  const toggle = (id) =>
    setPicked((p) => {
      const next = new Set(p)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const submit = async () => {
    setError('')
    setBusy(true)
    try {
      const body =
        mode === 'book'
          ? { occasionId, familyIds: [...picked] }
          : {
              occasionId,
              family: {
                name: form.name,
                members: Number(form.members),
                ...(form.phone.trim() && { phone: form.phone }),
                ...(form.relation.trim() && { relation: form.relation }),
              },
            }
      await api('/invites', { method: 'POST', token, body })
      onDone()
    } catch (e) {
      setError(e.message)
      setBusy(false)
    }
  }

  const tab = (id, label) => (
    <button
      type="button"
      role="tab"
      aria-selected={mode === id}
      onClick={() => {
        setMode(id)
        setError('')
      }}
      className={`min-h-[44px] flex-1 rounded-full border px-4 text-sm transition ${
        mode === id ? 'border-maroon bg-maroon text-cream' : 'border-gold/60 bg-white text-maroon hover:bg-gold/10'
      }`}
    >
      {label}
    </button>
  )

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  return (
    <Dialog open={open} onClose={onClose} title="Add guests">
      <div className="space-y-4">
        <div role="tablist" aria-label="How to add" className="flex gap-2">
          {tab('book', 'From my families')}
          {tab('new', 'New family')}
        </div>

        {mode === 'book' ? (
          <div className="space-y-3">
            <Input label="Search" placeholder="Name or phone" value={q} onChange={(e) => setQ(e.target.value)} />
            {!families ? (
              <p className="text-sm text-stone-600">Loading...</p>
            ) : available.length === 0 ? (
              <p className="rounded-xl bg-gold/10 p-4 text-sm text-stone-700">
                {families.length === 0
                  ? 'Your address book is empty. Add a new family instead.'
                  : 'Everyone matching is already invited, or nothing matches your search.'}
              </p>
            ) : (
              <>
                <div className="flex items-center justify-between text-xs text-stone-600">
                  <span>
                    {picked.size} selected · {available.length} shown
                  </span>
                  <button
                    type="button"
                    className="text-maroon underline"
                    onClick={() => setPicked(new Set(available.slice(0, 100).map((f) => f.id)))}
                  >
                    Select all shown
                  </button>
                </div>
                <ul className="max-h-64 divide-y divide-gold/20 overflow-y-auto rounded-xl border border-gold/30">
                  {available.map((f) => (
                    <li key={f.id}>
                      <label className="flex min-h-[48px] cursor-pointer items-center gap-3 px-3 py-2 hover:bg-gold/10">
                        <input
                          type="checkbox"
                          checked={picked.has(f.id)}
                          onChange={() => toggle(f.id)}
                          className="h-5 w-5 accent-maroon"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-medium text-maroon-dark">{f.name}</span>
                          <span className="block text-xs text-stone-600">
                            {[f.relation, `${f.members} members`].filter(Boolean).join(' · ')}
                          </span>
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <Input label="Family name" value={form.name} onChange={set('name')} required />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Mobile number (optional)"
                inputMode="numeric"
                maxLength={10}
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value.replace(/\D/g, '') }))}
              />
              <Input label="Members" type="number" min={1} max={30} value={form.members} onChange={set('members')} />
            </div>
            <Input label="Relation (optional)" list="relations" value={form.relation} onChange={set('relation')} />
            <datalist id="relations">
              {RELATION_SUGGESTIONS.map((r) => (
                <option key={r} value={r} />
              ))}
            </datalist>
          </div>
        )}

        {error && <Alert>{error}</Alert>}
        <div className="flex gap-3">
          <Button
            busy={busy}
            disabled={mode === 'book' ? picked.size === 0 : form.name.trim().length < 2}
            onClick={submit}
          >
            {mode === 'book' ? `Add ${picked.size || ''} ${picked.size === 1 ? 'family' : 'families'}`.replace('  ', ' ') : 'Add family'}
          </Button>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </div>
    </Dialog>
  )
}