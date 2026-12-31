import { useCallback, useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import FamilyDialog from '../components/FamilyDialog'
import { Alert, Badge, Button, Card, EmptyState, Input, PageHeader, Spinner } from '../components/ui'
import { useAuth } from '../auth/AuthContext'
import { api } from '../api'

export default function Families() {
  const { token } = useAuth()
  const [families, setFamilies] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState(undefined) // undefined: closed, null: new, object: edit
  const [confirmId, setConfirmId] = useState(null)

  const load = useCallback(
    () =>
      api('/families', { token })
        .then((d) => setFamilies(d.families))
        .catch((e) => setError(e.message)),
    [token]
  )

  useEffect(() => {
    load()
  }, [load])

  const remove = async (id) => {
    setError('')
    setNotice('')
    try {
      await api(`/families/${id}`, { method: 'DELETE', token })
      setConfirmId(null)
      setNotice('Family deleted.')
      await load()
    } catch (e) {
      setError(e.message)
      setConfirmId(null)
    }
  }

  if (!families && !error) {
    return (
      <div className="flex justify-center py-24">
        <Spinner />
      </div>
    )
  }

  const needle = q.trim().toLowerCase()
  const shown = (families ?? []).filter(
    (f) => !needle || f.name.toLowerCase().includes(needle) || (f.phone ?? '').includes(needle)
  )

  return (
    <>
      <PageHeader
        title="Families"
        subtitle="Your address book. Add a family once and invite them to any function."
        actions={
          <Button onClick={() => setEditing(null)}>
            <Plus size={16} aria-hidden="true" /> Add family
          </Button>
        }
      />

      <div className="mb-6 space-y-3">
        {error && <Alert>{error}</Alert>}
        {notice && <Alert tone="success">{notice}</Alert>}
      </div>

      {families?.length === 0 ? (
        <EmptyState
          title="Your address book is empty"
          text="Add the families you usually invite. You can also add them while building a guest list."
          action={<Button onClick={() => setEditing(null)}>Add family</Button>}
        />
      ) : (
        <>
          <Input
            aria-label="Search families"
            placeholder="Search by name or phone"
            className="mb-4 max-w-sm"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          {shown.length === 0 ? (
            <p className="rounded-xl border border-dashed border-gold/60 bg-white/60 p-6 text-sm text-stone-600">
              No families match.
            </p>
          ) : (
            <ul className="space-y-3">
              {shown.map((f) => (
                <li key={f.id}>
                  <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
                    <div className="min-w-0">
                      <p className="font-medium text-maroon-dark">{f.name}</p>
                      <p className="text-xs text-stone-600">
                        {[f.relation, f.phone, `${f.members} members`].filter(Boolean).join(' · ')}
                      </p>
                      {f.invites > 0 && (
                        <div className="mt-1">
                          <Badge>
                            Invited to {f.invites} {f.invites === 1 ? 'function' : 'functions'}
                          </Badge>
                        </div>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {confirmId === f.id ? (
                        <>
                          <span className="text-sm text-stone-700">Delete this family?</span>
                          <Button variant="danger" onClick={() => remove(f.id)}>
                            Yes, delete
                          </Button>
                          <Button variant="secondary" onClick={() => setConfirmId(null)}>
                            Keep
                          </Button>
                        </>
                      ) : (
                        <>
                          <Button variant="secondary" onClick={() => setEditing(f)}>
                            Edit
                          </Button>
                          <Button variant="secondary" onClick={() => setConfirmId(f.id)}>
                            Delete
                          </Button>
                        </>
                      )}
                    </div>
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      <FamilyDialog
        key={editing === undefined ? 'closed' : (editing?.id ?? 'new')}
        open={editing !== undefined}
        family={editing ?? null}
        onClose={() => setEditing(undefined)}
        onDone={() => {
          setEditing(undefined)
          load()
        }}
      />
    </>
  )
}