import { useState } from 'react'
import { Clock, MapPin } from 'lucide-react'
import { Badge, Button, Card } from './ui'
import RequestTracker from './RequestTracker'
import { catOf, unitLabel } from '../data/categories'
import { formatDate } from '../data/occasionTypes'
import { statusMeta, timeLeft } from '../data/requests'
import { fmt } from '../data/pricing'

export default function RequestCard({ request: r, onCancel, showFunction = false }) {
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const meta = statusMeta[r.status]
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
          <Badge tone={meta.tone}>{meta.label}</Badge>
          {r.status === 'PENDING' && (
            <p className="mt-2 flex items-center justify-end gap-1 text-xs text-stone-600">
              <Clock size={13} aria-hidden="true" /> {timeLeft(r.expiresAt)}
            </p>
          )}
        </div>
      </div>

      <RequestTracker status={r.status} />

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
      {r.status === 'ACCEPTED' && (
        <p className="text-sm text-stone-700">The vendor accepted. A quotation from them comes next.</p>
      )}

      {cancellable && (
        <div className="flex flex-wrap items-center gap-2">
          {confirming ? (
            <>
              <span className="text-sm text-stone-700">Cancel this request?</span>
              <Button variant="danger" busy={busy} onClick={cancel}>
                Yes, cancel
              </Button>
              <Button variant="secondary" onClick={() => setConfirming(false)}>
                Keep it
              </Button>
            </>
          ) : (
            <Button variant="secondary" onClick={() => setConfirming(true)}>
              Cancel request
            </Button>
          )}
        </div>
      )}
    </Card>
  )
}