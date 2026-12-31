import { useCallback, useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Plus } from 'lucide-react'
import AddGuestsDialog from '../components/AddGuestsDialog'
import HeadcountCard from '../components/HeadcountCard'
import InviteRow from '../components/InviteRow'
import { Alert, Button, EmptyState, Input, PageHeader, Spinner } from '../components/ui'
import { useAuth } from '../auth/AuthContext'
import useFocusTick from '../hooks/useFocusTick'
import { api } from '../api'
import { formatDate } from '../data/occasionTypes'

const TABS = [
  { id: 'all', label: 'All', test: () => true },
  { id: 'unsent', label: 'Not sent', test: (i) => !i.sentAt },
  { id: 'awaiting', label: 'Awaiting reply', test: (i) => i.reply === 'PENDING' || i.reply === 'MAYBE' },
  { id: 'coming', label: 'Coming', test: (i) => i.reply === 'COMING' },
  { id: 'no', label: "Can't make it", test: (i) => i.reply === 'NOT_COMING' },
]

export default function Guests() {
  const { id } = useParams()
  const { token } = useAuth()
  const tick = useFocusTick()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [tab, setTab] = useState('all')
  const [q, setQ] = useState('')
  const [adding, setAdding] = useState(false)
  const [busy, setBusy] = useState(false)

  const load = useCallback(
    () =>
      api(`/invites?occasionId=${id}`, { token })
        .then(setData)
        .catch((e) => setError(e.message)),
    [id, token]
  )

  useEffect(() => {
    load()
  }, [load, tick])

  // one wrapper for every action: show errors, refresh afterwards
  const run = async (fn, success) => {
    setError('')
    setNotice('')
    setBusy(true)
    try {
      await fn()
      if (success) setNotice(success)
      await load()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  const patch = (iid, body) => run(() => api(`/invites/${iid}`, { method: 'PATCH', token, body }))
  const remove = (iid) => run(() => api(`/invites/${iid}`, { method: 'DELETE', token }), 'Removed from the guest list.')
  const regenerate = (iid) =>
    run(() => api(`/invites/${iid}/regenerate`, { method: 'POST', token }), 'A new link was created. Send it again.')
  const settings = (body) => run(() => api('/invites/settings', { method: 'PATCH', token, body: { occasionId: Number(id), ...body } }))
  const applyGuests = (n) =>
    run(
      () => api(`/occasions/${id}`, { method: 'PATCH', token, body: { expectedGuests: n } }),
      `Expected guests is now ${n}. Quotations already sent used the earlier number.`
    )

  const invitedIds = useMemo(() => new Set((data?.invites ?? []).map((i) => i.family.id)), [data])

  if (error && !data) {
    return (
      <>
        <PageHeader back={{ to: `/functions/${id}`, label: 'Function' }} title="Guests" />
        <Alert>{error}</Alert>
      </>
    )
  }
  if (!data) {
    return (
      <div className="flex justify-center py-24">
        <Spinner />
      </div>
    )
  }

  const o = data.occasion
  const current = TABS.find((t) => t.id === tab)
  const needle = q.trim().toLowerCase()
  const rows = data.invites.filter(
    (i) => current.test(i) && (!needle || i.family.name.toLowerCase().includes(needle) || (i.family.phone ?? '').includes(needle))
  )
  const count = (t) => data.invites.filter(t.test).length

  return (
    <>
      <PageHeader
        back={{ to: `/functions/${id}`, label: 'Function' }}
        eyebrow={`${o.title} · ${formatDate(o.date)}`}
        title="Guests"
        subtitle="Invite families, send each a personal link, and keep track of who is coming."
        actions={
          <Button onClick={() => setAdding(true)}>
            <Plus size={16} aria-hidden="true" /> Add guests
          </Button>
        }
      />

      <div className="mb-6 space-y-3">
        {error && <Alert>{error}</Alert>}
        {notice && <Alert tone="success">{notice}</Alert>}
      </div>

      <div className="space-y-8">
        <HeadcountCard data={data} onSettings={settings} onApply={applyGuests} />

        {data.invites.length === 0 ? (
          <EmptyState
            title="No families invited yet"
            text="Add families from your address book, or create a new one. Each gets a private invitation link."
            action={<Button onClick={() => setAdding(true)}>Add guests</Button>}
          />
        ) : (
          <section>
            <div role="tablist" aria-label="Filter guests" className="mb-4 flex flex-wrap gap-2">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.id}
                  onClick={() => setTab(t.id)}
                  className={`min-h-[44px] rounded-full border px-4 text-sm transition ${
                    tab === t.id ? 'border-maroon bg-maroon text-cream' : 'border-gold/60 bg-white text-maroon hover:bg-gold/10'
                  }`}
                >
                  {t.label} ({count(t)})
                </button>
              ))}
            </div>
            <Input
              aria-label="Search guests"
              placeholder="Search by name or phone"
              className="mb-4 max-w-sm"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            {tab === 'unsent' && rows.length > 0 && (
              <p className="mb-3 text-sm text-stone-700">
                Tap <span className="font-medium">Send on WhatsApp</span> for each family. They move out of this list as
                they are sent.
              </p>
            )}

            {rows.length === 0 ? (
              <p className="rounded-xl border border-dashed border-gold/60 bg-white/60 p-6 text-sm text-stone-600">
                No families match.
              </p>
            ) : (
              <ul className="space-y-3">
                {rows.map((i) => (
                  <InviteRow
                    key={i.id}
                    invite={i}
                    occasion={o}
                    busy={busy}
                    onPatch={patch}
                    onRemove={remove}
                    onRegenerate={regenerate}
                  />
                ))}
              </ul>
            )}
          </section>
        )}
      </div>

      <AddGuestsDialog
        key={adding ? 'open' : 'closed'}
        open={adding}
        occasionId={Number(id)}
        invitedIds={invitedIds}
        onClose={() => setAdding(false)}
        onDone={() => {
          setAdding(false)
          setNotice('Guests added. Send each family their link.')
          load()
        }}
      />
    </>
  )
}