import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Clock, MapPin } from 'lucide-react'
import { Badge, Button, Card } from './ui'
import RequestTracker from './RequestTracker'
import { catOf, unitLabel } from '../data/categories'
import { formatDate } from '../data/occasionTypes'
import { quoteStatus, validityClass, validityLabel } from '../data/quotations'
import { statusMeta, timeLeft } from '../data/requests'
import { fmt } from '../data/pricing'

// how far a request has really got: 0 requested, 1 replied, 2 quotation, 3 confirmed, 4 paid
function stageOf(r) {
  if (r.booking?.status === 'CONFIRMED') return r.booking.settled ? 4 : 3
  if (r.status === 'ACCEPTED') return r.quotations?.length ? 2 : 1
  return 0
}

export default function RequestCard({ request: r, onCancel, showFunction = false }) {
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const meta = statusMeta[r.status]
  const q = r.quotations?.[0]
  const booked = r.booking?.status === 'CONFIRMED'
  const cancellable = r.status === 'PENDING' || r.status === 'ACCEPTED'

  const cancel = async () => {
    setBusy(true)
    try {
      await onCancel(r.id)
    } finally {
      setBusy(false)
      setConfirming(false)
    }
  }

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <Badge>{catOf(r.listing.category).label}</Badge>
          <h3 className="mt-2 font-display text-xl text-maroon">{r.listing.name}</h3>
          <p className="mt-0.5 flex items-center gap-1 text-xs text-stone-600">
            <MapPin size={13} aria-hidden="true" />
            {r.listing.area ? `${r.listing.area}, ` : ''}
            {r.listing.city} · from {fmt(r.listing.priceFrom)} {unitLabel[r.listing.priceUnit]}
          </p>
          {showFunction && r.occasion && (
            <p className="mt-1 text-sm text-stone-700">
              For <span className="font-medium">{r.occasion.title}</span> · {formatDate(r.date)}
            </p>
          )}
        </div>
        <div className="text-right">
          <Badge tone={booked ? 'success' : meta.tone}>{booked ? 'Booking confirmed' : meta.label}</Badge>
          {r.status === 'PENDING' && (
            <p className="mt-2 flex items-center justify-end gap-1 text-xs text-stone-600">
              <Clock size={13} aria-hidden="true" /> {timeLeft(r.expiresAt)}
            </p>
          )}
        </div>
      </div>

      <RequestTracker status={r.status} stage={stageOf(r)} />

      {r.note && (
        <p className="rounded-xl bg-gold/10 p-3 text-sm text-stone-800">
          <span className="font-medium">Your note:</span> {r.note}
        </p>
      )}
      {r.vendorNote && (
        <p className="rounded-xl bg-gold/10 p-3 text-sm text-stone-800">
          <span className="font-medium">Vendor's reply:</span> {r.vendorNote}
        </p>
      )}
      {r.systemNote && <p className="text-sm italic text-stone-600">{r.systemNote}</p>}
      {booked && r.booking.totalAmount > 0 && (
        <p className="text-sm text-stone-700">
          Paid <span className="font-medium">{fmt(r.booking.paid)}</span> of {fmt(r.booking.totalAmount)}
        </p>
      )}

      {r.status === 'ACCEPTED' && !q && (
        <p className="text-sm text-stone-700">The vendor accepted. Waiting for their quotation.</p>
      )}
      {q && r.status === 'ACCEPTED' && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gold/30 p-4">
          <div className="text-sm">
            <p>
              {q.number}
              {q.version > 1 ? ` v${q.version}` : ''} · <span className="font-medium">{fmt(q.totalAmount)}</span>{' '}
              <Badge tone={quoteStatus[q.status].tone}>{quoteStatus[q.status].label}</Badge>
            </p>
            {q.status === 'SENT' && (
              <p className={`mt-1 text-xs ${validityClass(q.validUntil)}`}>{validityLabel(q.validUntil)}</p>
            )}
          </div>
          <Button as={Link} to={`/quotations/${q.id}`} variant={q.status === 'SENT' ? 'primary' : 'secondary'}>
            {q.status === 'SENT' ? 'Review and decide' : 'View'} <ArrowRight size={16} aria-hidden="true" />
          </Button>
        </div>
      )}

      {cancellable && (
        <div className="flex flex-wrap items-center gap-2">
          {confirming ? (
            <>
              <span className="text-sm text-stone-700">
                {booked ? 'Cancel this booking and free the date?' : 'Cancel this request?'}
              </span>
              <Button variant="danger" busy={busy} onClick={cancel}>
                Yes, cancel
              </Button>
              <Button variant="secondary" onClick={() => setConfirming(false)}>
                Keep it
              </Button>
            </>
          ) : (
            <Button variant="secondary" onClick={() => setConfirming(true)}>
              {booked ? 'Cancel booking' : 'Cancel request'}
            </Button>
          )}
        </div>
      )}
    </Card>
  )
}