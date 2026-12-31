import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { Clock } from 'lucide-react'
import Dialog from '../components/Dialog'
import QuotationDocument from '../components/QuotationDocument'
import { Alert, Badge, Button, Card, PageHeader, Spinner, Textarea } from '../components/ui'
import { useAuth } from '../auth/AuthContext'
import useFocusTick from '../hooks/useFocusTick'
import { api } from '../api'
import { catOf } from '../data/categories'
import { formatDate, typeOf } from '../data/occasionTypes'
import { fmt } from '../data/pricing'
import { quoteStatus, totals, validityClass, validityLabel } from '../data/quotations'

const QUICK = {
  revise: ['Please reduce the price.', 'Please include decoration in the price.', 'Please change the advance amount.'],
  decline: ['We chose another vendor.', 'The price is above our budget.'],
}
const PATHS = { accept: 'accept', revise: 'revision', decline: 'decline' }
const TITLES = { accept: 'Confirm this booking', revise: 'Ask for a revision', decline: 'Decline this quotation' }

function Seal() {
  const reduce = useReducedMotion()
  return (
    <svg width="64" height="64" viewBox="0 0 64 64" fill="none" aria-hidden="true" className="text-maroon">
      <motion.circle
        cx="32"
        cy="32"
        r="28"
        stroke="currentColor"
        strokeWidth="2"
        initial={reduce ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.7 }}
      />
      <motion.path
        d="M20 33l8 8 16-18"
        stroke="#B8860B"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={reduce ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.5, delay: 0.6 }}
      />
    </svg>
  )
}

function DecisionDialog({ kind, data, onClose, onDone }) {
  const { token } = useAuth()
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const q = data.quotation
  const t = totals(q.items, q.discount, q.advancePercent)

  const submit = async () => {
    setError('')
    if (kind === 'revise' && note.trim().length < 3) return setError('Tell the vendor what to change')
    setBusy(true)
    try {
      await api(`/quotations/${q.id}/${PATHS[kind]}`, {
        method: 'PATCH',
        token,
        body: kind === 'accept' ? undefined : { note },
      })
      onDone()
    } catch (e) {
      setError(e.message)
      setBusy(false)
    }
  }

  return (
    <Dialog open={Boolean(kind)} onClose={onClose} title={TITLES[kind] ?? ''}>
      {kind && (
        <div className="space-y-4">
          {kind === 'accept' ? (
            <>
              <p className="text-sm text-stone-700">
                You are confirming <span className="font-medium">{data.vendor.name}</span> for{' '}
                {formatDate(data.occasion.date)}. Total {fmt(t.total)}, advance {q.advancePercent}% ({fmt(t.advance)}).
              </p>
              <div className="rounded-xl bg-gold/10 p-4">
                <p className="text-sm font-medium text-maroon-dark">What happens next</p>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-stone-700">
                  <li>The date is booked for you, and no other family can take it.</li>
                  <li>
                    Your other open requests for {catOf(data.vendor.category).label.toLowerCase()} in this function are
                    closed.
                  </li>
                  <li>The vendor's contact number is shared with you.</li>
                  <li>The vendor can then issue invoices for the advance and the balance.</li>
                </ul>
              </div>
            </>
          ) : (
            <>
              <div className="flex flex-wrap gap-2">
                {QUICK[kind].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setNote(s)}
                    className="min-h-[36px] rounded-full border border-gold/60 px-3 text-xs text-maroon hover:bg-gold/10"
                  >
                    {s}
                  </button>
                ))}
              </div>
              <Textarea
                label={kind === 'revise' ? 'What should change?' : 'Reason (optional)'}
                rows={3}
                maxLength={500}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </>
          )}
          {error && <Alert>{error}</Alert>}
          <div className="flex gap-3">
            <Button variant={kind === 'decline' ? 'danger' : 'primary'} busy={busy} onClick={submit}>
              {kind === 'accept' ? 'Confirm booking' : kind === 'revise' ? 'Send to vendor' : 'Decline'}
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

export default function QuotationView() {
  const { id } = useParams()
  const { user, token } = useAuth()
  const tick = useFocusTick()
  const isHost = user.role === 'HOST'
  const base = isHost ? '/quotations' : '/vendor/quotations'

  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [dialog, setDialog] = useState(null)
  const [withdrawing, setWithdrawing] = useState(false)

  const load = useCallback(
    () =>
      api(`${base}/${id}`, { token })
        .then(setData)
        .catch((e) => setError(e.message)),
    [base, id, token]
  )

  useEffect(() => {
    load()
  }, [load, tick])

  const backTo = isHost ? (data ? `/functions/${data.occasion.id}` : '/requests') : '/vendor/quotations'
  const backLabel = isHost ? 'Function' : 'Quotations'

  if (error && !data) {
    return (
      <>
        <PageHeader back={{ to: backTo, label: backLabel }} title="Quotation" />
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

  const q = data.quotation
  const meta = quoteStatus[q.status]
  const confirmed = data.booking?.status === 'CONFIRMED'
  const cancelledBooking = data.booking?.status === 'CANCELLED'
  const type = typeOf(data.occasion.type)
  const guestsDiffer = isHost && q.status === 'SENT' && data.occasion.expectedGuests !== q.guests

  const withdraw = async () => {
    setWithdrawing(true)
    try {
      await api(`/vendor/quotations/${q.id}/withdraw`, { method: 'PATCH', token })
      await load()
    } catch (e) {
      setError(e.message)
    } finally {
      setWithdrawing(false)
    }
  }

  return (
    <>
      <PageHeader
        back={{ to: backTo, label: backLabel }}
        eyebrow={`${catOf(data.vendor.category).label} · ${data.vendor.name}`}
        title={`${q.number}${q.version > 1 ? ` · version ${q.version}` : ''}`}
        actions={<Badge tone={meta.tone}>{meta.label}</Badge>}
      />

      {error && (
        <div className="mb-6">
          <Alert>{error}</Alert>
        </div>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[1.4fr_1fr]">
        <QuotationDocument
          quote={q}
          vendor={{ ...data.vendor, phone: isHost ? data.contact?.phone : null }}
          client={{
            name: data.occasion.title,
            typeLabel: type.label,
            city: data.occasion.city,
            date: data.occasion.date,
            guests: q.guests,
          }}
        />

        <div className="space-y-5 lg:sticky lg:top-6">
          {confirmed && (
            <Card className="text-center">
              <div className="flex justify-center">
                <Seal />
              </div>
              <h2 className="mt-3 font-display text-2xl text-maroon">Booking confirmed</h2>
              <p className="mt-1 text-sm text-stone-700">
                {formatDate(data.occasion.date)} is booked. Invoices and payments are tracked from here.
              </p>
              {data.contact && (
                <p className="mt-4 rounded-xl bg-gold/10 p-3 text-sm">
                  <span className="font-medium">Contact:</span> {data.contact.name}
                  {data.contact.phone ? ` · ${data.contact.phone}` : ' (no phone number shared)'}
                </p>
              )}
              <Button
                as={Link}
                to={isHost ? `/functions/${data.occasion.id}` : `/vendor/bookings/${data.booking.id}`}
                className="mt-4 w-full"
              >
                {isHost ? 'See payments' : 'Manage invoices'}
              </Button>
            </Card>
          )}

          {cancelledBooking && (
            <Alert>This booking was cancelled, and the date is free again.</Alert>
          )}

          {!confirmed && (
            <Card className="space-y-3">
              <h2 className="font-display text-xl text-maroon">Status</h2>
              {q.status === 'SENT' && (
                <p className={`flex items-center gap-1 text-sm ${validityClass(q.validUntil)}`}>
                  <Clock size={14} aria-hidden="true" /> {validityLabel(q.validUntil)}
                </p>
              )}
              {isHost && q.status === 'SENT' && (
                <p className="text-sm text-stone-700">Review the lines, then accept, ask for a revision, or decline.</p>
              )}
              {!isHost && q.status === 'SENT' && (
                <p className="text-sm text-stone-700">Waiting for the family. The date is held for them until the quotation expires.</p>
              )}
              {q.status === 'REVISION_REQUESTED' && (
                <p className="text-sm text-stone-700">
                  {isHost ? 'You asked for a revision. The vendor will send a new version.' : 'The family asked for a revision.'}
                </p>
              )}
              {q.status === 'DECLINED' && <p className="text-sm text-stone-700">The family declined this quotation.</p>}
              {q.status === 'EXPIRED' && <p className="text-sm text-stone-700">This quotation expired and the date hold was released.</p>}
              {q.status === 'WITHDRAWN' && <p className="text-sm text-stone-700">{q.systemNote || 'This quotation was withdrawn.'}</p>}
              {q.hostNote && (
                <p className="rounded-xl bg-gold/10 p-3 text-sm">
                  <span className="font-medium">{isHost ? 'Your note' : "Family's note"}:</span> {q.hostNote}
                </p>
              )}
              {guestsDiffer && (
                <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
                  This quotation is based on {q.guests} guests, but your function now expects{' '}
                  {data.occasion.expectedGuests}. Ask for a revision if the price depends on the guest count.
                </p>
              )}
            </Card>
          )}

          {isHost && q.status === 'SENT' && (
            <Card className="space-y-3">
              <Button className="w-full" onClick={() => setDialog('accept')}>
                Accept and confirm booking
              </Button>
              <Button className="w-full" variant="secondary" onClick={() => setDialog('revise')}>
                Ask for a revision
              </Button>
              <Button className="w-full" variant="secondary" onClick={() => setDialog('decline')}>
                Decline
              </Button>
            </Card>
          )}

          {!isHost && (q.status === 'SENT' || data.canRevise) && (
            <Card className="space-y-3">
              {q.status === 'SENT' && (
                <Button className="w-full" variant="secondary" busy={withdrawing} onClick={withdraw}>
                  Withdraw quotation
                </Button>
              )}
              {data.canRevise && (
                <Button as={Link} to={`/vendor/requests/${data.request.id}/quote`} className="w-full">
                  Send a new version
                </Button>
              )}
            </Card>
          )}

          {data.versions.length > 1 && (
            <Card>
              <h2 className="font-display text-xl text-maroon">Versions</h2>
              <ul className="mt-3 divide-y divide-gold/20">
                {data.versions.map((v, i) => {
                  const prev = data.versions[i - 1]
                  const delta = prev ? v.totalAmount - prev.totalAmount : 0
                  return (
                    <li key={v.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                      <Link
                        to={`/quotations/${v.id}`}
                        aria-current={v.id === q.id ? 'page' : undefined}
                        className={`underline ${v.id === q.id ? 'font-semibold text-maroon' : 'text-stone-700'}`}
                      >
                        Version {v.version}
                      </Link>
                      <span className="text-right">
                        {fmt(v.totalAmount)}
                        {delta !== 0 && (
                          <span className={`ml-2 text-xs ${delta < 0 ? 'text-green-700' : 'text-red-700'}`}>
                            {delta < 0 ? '−' : '+'}
                            {fmt(Math.abs(delta))}
                          </span>
                        )}
                        <span className="block text-xs text-stone-500">{quoteStatus[v.status].label}</span>
                      </span>
                    </li>
                  )
                })}
              </ul>
            </Card>
          )}
        </div>
      </div>

      {isHost && (
        <DecisionDialog
          key={dialog ?? 'none'}
          kind={dialog}
          data={data}
          onClose={() => setDialog(null)}
          onDone={() => {
            setDialog(null)
            load()
          }}
        />
      )}
    </>
  )
}