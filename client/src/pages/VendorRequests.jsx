import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Clock, MapPin, Users } from 'lucide-react'
import Dialog from '../components/Dialog'
import { Alert, Badge, Button, Card, EmptyState, PageHeader, Spinner, Textarea } from '../components/ui'
import { useAuth } from '../auth/AuthContext'
import { api } from '../api'
import { daysUntil, formatDate, typeOf } from '../data/occasionTypes'
import { statusMeta, timeLeft } from '../data/requests'
import useFocusTick from '../hooks/useFocusTick'
import VendorQuoteActions from '../components/VendorQuoteActions'

const TABS = [
  { id: 'new', label: 'New', match: ['PENDING'] },
  { id: 'accepted', label: 'Accepted', match: ['ACCEPTED'] },
  { id: 'closed', label: 'Closed', match: ['DECLINED', 'EXPIRED', 'CANCELLED'] },
]

const QUICK = {
  ACCEPT: ['Available on your date. A quotation will follow.', 'Happy to help. Please share any special requirements.'],
  DECLINE: ['Sorry, we are booked on this date.', 'This is outside our service area.'],
}

function ReplyDialog({ target, onClose, onDone }) {
  const { token } = useAuth()
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const accept = target?.action === 'ACCEPT'

  const submit = async () => {
    setError('')
    setBusy(true)
    try {
      await api(`/vendor/requests/${target.request.id}/respond`, {
        method: 'PATCH',
        token,
        body: { action: target.action, ...(note.trim() && { note }) },
      })
      onDone()
    } catch (e) {
      setError(e.message)
      setBusy(false)
    }
  }

  return (
    <Dialog open={Boolean(target)} onClose={onClose} title={accept ? 'Accept this request' : 'Decline this request'}>
      {target && (
        <div className="space-y-4">
          <p className="text-sm text-stone-700">
            {accept
              ? 'The family will see that you accepted and can expect a quotation from you.'
              : 'The family will be told that you cannot take this request.'}
          </p>
          <div className="flex flex-wrap gap-2">
            {QUICK[target.action].map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => setNote(q)}
                className="min-h-[36px] rounded-full border border-gold/60 px-3 text-xs text-maroon hover:bg-gold/10"
              >
                {q}
              </button>
            ))}
          </div>
          <Textarea
            label="Message to the family (optional)"
            rows={3}
            maxLength={500}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          {error && <Alert>{error}</Alert>}
          <div className="flex gap-3">
            <Button variant={accept ? 'primary' : 'danger'} busy={busy} onClick={submit}>
              {accept ? 'Accept request' : 'Decline request'}
            </Button>
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
          </div>
        </div>
      )}
    </Dialog>
  )
}

function VendorRequestCard({ r, onReply }) {
  const t = typeOf(r.occasion.type)
  const d = daysUntil(r.date)
  const meta = statusMeta[r.status]

  return (
    <Card className="space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs text-stone-600">
            {t.label}
            {r.title ? ` · ${r.title}` : ''}
          </p>
          <h3 className="font-display text-xl text-maroon">
            {formatDate(r.date)}{' '}
            <span className="font-body text-sm text-stone-600">
              · {d < 0 ? 'past' : d === 0 ? 'today' : `in ${d} days`}
            </span>
          </h3>
          <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-stone-700">
            <span className="inline-flex items-center gap-1">
              <MapPin size={14} aria-hidden="true" /> {r.occasion.city}
            </span>
            <span className="inline-flex items-center gap-1">
              <Users size={14} aria-hidden="true" /> {r.guests} guests
            </span>
          </p>
        </div>
        <div className="text-right">
          <Badge tone={meta.tone}>{meta.label}</Badge>
          {r.status === 'PENDING' && (
            <p className="mt-2 flex items-center justify-end gap-1 text-xs text-stone-600">
              <Clock size={13} aria-hidden="true" /> Reply within: {timeLeft(r.expiresAt)}
            </p>
          )}
        </div>
      </div>

      {r.note && (
        <p className="rounded-xl bg-gold/10 p-3 text-sm text-stone-800">
          <span className="font-medium">Family's note:</span> {r.note}
        </p>
      )}
      {r.vendorNote && (
        <p className="rounded-xl bg-gold/10 p-3 text-sm text-stone-800">
          <span className="font-medium">Your reply:</span> {r.vendorNote}
        </p>
      )}
      {r.systemNote && <p className="text-sm italic text-stone-600">{r.systemNote}</p>}
      {r.host && (
        <p className="text-sm text-stone-800">
          <span className="font-medium">Contact:</span> {r.host.name}
          {r.host.phone ? ` · ${r.host.phone}` : ''}
        </p>
      )}

      {r.status === 'PENDING' && (
        <div className="flex gap-2">
          <Button onClick={() => onReply({ request: r, action: 'ACCEPT' })}>Accept</Button>
          <Button variant="secondary" onClick={() => onReply({ request: r, action: 'DECLINE' })}>
            Decline
          </Button>
        </div>
      )}
      {r.status === 'ACCEPTED' && <VendorQuoteActions r={r} />}
    </Card>
  )
}

export default function VendorRequests() {
  const { token } = useAuth()
  const tick = useFocusTick()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [tab, setTab] = useState('new')
  const [target, setTarget] = useState(null)

  const load = useCallback(
    () =>
      api('/vendor/requests', { token })
        .then(setData)
        .catch((e) => setError(e.message)),
    [token]
  )

  useEffect(() => {
    load()
  }, [load, tick])

  if (error && !data) {
    return (
      <>
        <PageHeader title="Requests" />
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

  if (data.needsListing) {
    return (
      <>
        <PageHeader title="Requests" />
        <EmptyState
          title="Create your listing first"
          text="Families can only send requests to vendors who have a listing."
          action={
            <Button as={Link} to="/listing">
              Create listing
            </Button>
          }
        />
      </>
    )
  }

  const current = TABS.find((t) => t.id === tab)
  const rows = data.requests.filter((r) => current.match.includes(r.status))
  const count = (t) => data.requests.filter((r) => t.match.includes(r.status)).length

  return (
    <>
      <PageHeader title="Requests" subtitle="Families who want a quotation from you. Reply within 3 days or the request closes." />

      <div role="tablist" aria-label="Request status" className="mb-6 flex flex-wrap gap-2">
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

      {rows.length === 0 ? (
        <EmptyState
          title={tab === 'new' ? 'No new requests' : 'Nothing here yet'}
          text={tab === 'new' ? 'New requests from families will appear here.' : undefined}
        />
      ) : (
        <div className="space-y-4">
          {rows.map((r) => (
            <VendorRequestCard key={r.id} r={r} onReply={setTarget} />
          ))}
        </div>
      )}

      <ReplyDialog
        key={target ? `${target.request.id}-${target.action}` : 'none'}
        target={target}
        onClose={() => setTarget(null)}
        onDone={() => {
          setTarget(null)
          load()
        }}
      />
    </>
  )
}