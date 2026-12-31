import { useState } from 'react'
import Dialog from './Dialog'
import { Alert, Button, Input } from './ui'
import { useAuth } from '../auth/AuthContext'
import { api } from '../api'
import { RELATION_SUGGESTIONS } from '../data/guests'

// family === null means a new family; use key={...} so it starts fresh each time
export default function FamilyDialog({ open, family, onClose, onDone }) {
  const { token } = useAuth()
  const [form, setForm] = useState({
    name: family?.name ?? '',
    phone: family?.phone ?? '',
    relation: family?.relation ?? '',
    members: String(family?.members ?? 4),
  })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const submit = async () => {
    setError('')
    setBusy(true)
    try {
      const body = {
        name: form.name,
        phone: form.phone,
        relation: form.relation,
        members: Number(form.members),
      }
      if (family) await api(`/families/${family.id}`, { method: 'PATCH', token, body })
      else await api('/families', { method: 'POST', token, body })
      onDone()
    } catch (e) {
      setError(e.message)
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onClose={onClose} title={family ? 'Edit family' : 'Add a family'}>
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
          <Input label="Usual members" type="number" min={1} max={30} value={form.members} onChange={set('members')} />
        </div>
        <Input label="Relation (optional)" list="relations2" value={form.relation} onChange={set('relation')} />
        <datalist id="relations2">
          {RELATION_SUGGESTIONS.map((r) => (
            <option key={r} value={r} />
          ))}
        </datalist>
        {family && (
          <p className="text-xs text-stone-600">
            Changing the usual members affects future invitations only. Existing invitations keep their own count.
          </p>
        )}
        {error && <Alert>{error}</Alert>}
        <div className="flex gap-3">
          <Button busy={busy} disabled={form.name.trim().length < 2} onClick={submit}>
            {family ? 'Save changes' : 'Add family'}
          </Button>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </div>
    </Dialog>
  )
}