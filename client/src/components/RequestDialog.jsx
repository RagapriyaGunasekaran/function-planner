import { useState } from 'react'
import Dialog from './Dialog'
import { Alert, Button, Textarea } from './ui'
import { useAuth } from '../auth/AuthContext'
import { api } from '../api'
import { catOf, unitLabel } from '../data/categories'
import { formatDate } from '../data/occasionTypes'
import { fmt } from '../data/pricing'

export default function RequestDialog({ listing, occasion, onClose, onSent }) {
  const { token } = useAuth()
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const send = async () => {
    setError('')
    setBusy(true)
    try {
      const { request } = await api('/requests', {
        method: 'POST',
        token,
        body: { occasionId: occasion.id, listingId: listing.id, ...(note.trim() && { note }) },
      })
      onSent(request)
    } catch (e) {
      setError(e.message)
      setBusy(false)
    }
  }

  return (
    <Dialog open={Boolean(listing)} onClose={onClose} title="Request a quotation">
      {listing && (
        <div className="space-y-4">
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 rounded-xl bg-gold/10 p-4 text-sm">
            <dt className="text-stone-600">Vendor</dt>
            <dd className="font-medium">
              {listing.name} ({catOf(listing.category).label})
            </dd>
            <dt className="text-stone-600">Function</dt>
            <dd>{occasion.title}</dd>
            <dt className="text-stone-600">Date</dt>
            <dd>{formatDate(occasion.date)}</dd>
            <dt className="text-stone-600">Guests</dt>
            <dd>{occasion.expectedGuests}</dd>
            <dt className="text-stone-600">Listed price</dt>
            <dd>
              from {fmt(listing.priceFrom)} {unitLabel[listing.priceUnit]}
            </dd>
          </dl>

          <Textarea
            label="Note for the vendor (optional)"
            hint="Share any special requirements"
            rows={3}
            maxLength={500}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />

          <p className="text-xs text-stone-600">
            The vendor has 3 days to reply and will confirm the price in a quotation. No payment is taken in this
            prototype.
          </p>

          {error && <Alert>{error}</Alert>}

          <div className="flex gap-3">
            <Button busy={busy} onClick={send}>
              Send request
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