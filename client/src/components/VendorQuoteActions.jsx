import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { Badge, Button } from './ui'
import { fmt } from '../data/pricing'
import { quoteStatus, validityClass, validityLabel } from '../data/quotations'

// shown on an accepted request in the vendor's inbox
export default function VendorQuoteActions({ r }) {
  const q = r.quotations?.[0]
  const booked = r.booking?.status === 'CONFIRMED'
  const canSend = !booked && (!q || ['REVISION_REQUESTED', 'EXPIRED', 'WITHDRAWN'].includes(q.status))

  return (
    <div className="space-y-3 rounded-xl border border-gold/30 p-4">
      {q && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span>
            {q.number}
            {q.version > 1 ? ` v${q.version}` : ''} · <span className="font-medium">{fmt(q.totalAmount)}</span>
          </span>
          <Badge tone={quoteStatus[q.status].tone}>{quoteStatus[q.status].label}</Badge>
        </div>
      )}
      {q?.status === 'SENT' && <p className={`text-xs ${validityClass(q.validUntil)}`}>{validityLabel(q.validUntil)}</p>}
      {q?.status === 'REVISION_REQUESTED' && <p className="text-sm text-stone-700">The family asked for a revision.</p>}
      {q?.status === 'DECLINED' && <p className="text-sm text-stone-700">The family declined your quotation.</p>}
      {booked && <p className="text-sm text-stone-700">Booking confirmed. Issue invoices and record payments next.</p>}
      {!q && <p className="text-sm text-stone-700">Next step: send the family a quotation.</p>}

      <div className="flex flex-wrap gap-2">
        {booked && (
          <Button as={Link} to={`/vendor/bookings/${r.booking.id}`}>
            Manage invoices <ArrowRight size={16} aria-hidden="true" />
          </Button>
        )}
        {canSend && (
          <Button as={Link} to={`/vendor/requests/${r.id}/quote`}>
            {q ? 'Send a new version' : 'Create quotation'}
          </Button>
        )}
        {q && (
          <Button as={Link} to={`/quotations/${q.id}`} variant="secondary">
            View quotation <ArrowRight size={16} aria-hidden="true" />
          </Button>
        )}
      </div>
    </div>
  )
}