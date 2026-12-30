import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Clock } from 'lucide-react'
import { Alert, Badge, Button, Card } from './ui'
import { useAuth } from '../auth/AuthContext'
import { api } from '../api'
import { categories, catOf } from '../data/categories'
import { fmt } from '../data/pricing'
import { quoteStatus, totals, validityClass, validityLabel } from '../data/quotations'

function QuoteCard({ q, lowest }) {
  const meta = quoteStatus[q.status]
  const t = totals(q.items, q.discount, q.advancePercent)
  const confirmed = q.bookingStatus === 'CONFIRMED'
  const open = q.status === 'SENT'

  return (
    <li className="w-72 shrink-0 snap-start">
      <div
        className={`flex h-full flex-col rounded-2xl border bg-white p-5 shadow-sm ${
          confirmed ? 'border-maroon ring-2 ring-gold/60' : lowest ? 'border-green-600' : 'border-gold/30'
        }`}
      >
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={meta.tone}>{confirmed ? 'Confirmed' : meta.label}</Badge>
          {lowest && <Badge tone="success">Lowest</Badge>}
        </div>
        <h4 className="mt-3 font-display text-lg text-maroon">{q.listing.name}</h4>
        <p className="text-xs text-stone-600">
          {q.number}
          {q.version > 1 ? ` · version ${q.version}` : ''}
        </p>

        <p className="mt-4 font-display text-3xl text-maroon tabular-nums">{fmt(q.totalAmount)}</p>
        <p className="text-xs text-stone-600">
          Advance {q.advancePercent}% · {fmt(t.advance)}
        </p>

        {open && (
          <p className={`mt-2 flex items-center gap-1 text-xs ${validityClass(q.validUntil)}`}>
            <Clock size={13} aria-hidden="true" /> {validityLabel(q.validUntil)}
          </p>
        )}

        <ul className="mt-4 space-y-1 border-t border-gold/20 pt-3 text-xs text-stone-700">
          {q.items.slice(0, 3).map((it, i) => (
            <li key={i} className="flex justify-between gap-3">
              <span className="truncate">{it.description}</span>
              <span className="tabular-nums">{fmt(it.amount)}</span>
            </li>
          ))}
          {q.items.length > 3 && <li className="text-stone-500">+ {q.items.length - 3} more</li>}
          {q.discount > 0 && <li className="text-green-700">Discount {fmt(q.discount)}</li>}
        </ul>

        <Button as={Link} to={`/quotations/${q.id}`} variant={open ? 'primary' : 'secondary'} className="mt-auto w-full">
          {open ? 'Review and decide' : 'View'}
        </Button>
      </div>
    </li>
  )
}

// every vendor's quotation for one category, next to each other
export default function ComparePanel({ occasionId, watch }) {
  const { token } = useAuth()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    api(`/quotations?occasionId=${occasionId}`, { token })
      .then((d) => !cancelled && setData(d))
      .catch((e) => !cancelled && setError(e.message))
    return () => {
      cancelled = true
    }
  }, [occasionId, token, watch])

  const groups = useMemo(() => {
    if (!data) return []
    return categories
      .map((c) => ({
        category: c.value,
        quotes: data.quotations.filter((q) => q.listing.category === c.value),
        awaiting: data.awaiting.filter((a) => a.listing.category === c.value),
      }))
      .filter((g) => g.quotes.length || g.awaiting.length)
  }, [data])

  if (error) return <Alert>{error}</Alert>
  if (!data || groups.length === 0) return null

  return (
    <section>
      <h2 className="mb-4 font-display text-2xl text-maroon">Quotations</h2>
      <div className="space-y-6">
        {groups.map((g) => {
          const confirmed = g.quotes.find((q) => q.bookingStatus === 'CONFIRMED')
          const shown = confirmed ? [confirmed] : g.quotes
          const sent = shown.filter((q) => q.status === 'SENT')
          const min = sent.length > 1 ? Math.min(...sent.map((q) => q.totalAmount)) : null

          return (
            <Card key={g.category} className="p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-display text-xl text-maroon">{catOf(g.category).label}</h3>
                <span className="text-xs text-stone-600">
                  {confirmed ? 'Vendor confirmed' : `${shown.length} quotation${shown.length === 1 ? '' : 's'}`}
                  {g.awaiting.length > 0 && !confirmed ? ` · ${g.awaiting.length} awaiting` : ''}
                </span>
              </div>

              <ul className="mt-4 flex snap-x gap-4 overflow-x-auto pb-2">
                {shown.map((q) => (
                  <QuoteCard key={q.id} q={q} lowest={min !== null && q.status === 'SENT' && q.totalAmount === min} />
                ))}
                {!confirmed &&
                  g.awaiting.map((a) => (
                    <li key={a.requestId} className="w-72 shrink-0 snap-start">
                      <div className="flex h-full flex-col justify-center rounded-2xl border border-dashed border-gold/60 p-5 text-center">
                        <p className="font-medium text-maroon-dark">{a.listing.name}</p>
                        <p className="mt-1 text-sm text-stone-600">Accepted your request. Waiting for the quotation.</p>
                      </div>
                    </li>
                  ))}
              </ul>
            </Card>
          )
        })}
      </div>
    </section>
  )
}