import { Badge } from './ui'
import { catOf } from '../data/categories'
import { formatDate } from '../data/occasionTypes'
import { fmt } from '../data/pricing'
import { quoteStatus, totals } from '../data/quotations'

function Party({ label, children }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-stone-500">{label}</p>
      <div className="mt-1 text-sm text-stone-800">{children}</div>
    </div>
  )
}

// the quotation as a document: used for the vendor's live preview and for the family's copy
export default function QuotationDocument({ quote, vendor, client, preview = false }) {
  const t = totals(quote.items, quote.discount, quote.advancePercent)
  const meta = quoteStatus[quote.status]

  return (
    <article aria-label="Quotation" className="rounded-2xl border border-gold/40 bg-white p-6 shadow-sm sm:p-8">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-gold/30 pb-5">
        <div>
          <p className="font-display text-3xl text-maroon">Quotation</p>
          <p className="mt-1 text-sm text-stone-600">
            {quote.number || 'QT-0000'}
            {quote.version > 1 ? ` · version ${quote.version}` : ''}
          </p>
        </div>
        {meta && <Badge tone={meta.tone}>{preview ? 'Preview' : meta.label}</Badge>}
      </header>

      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <Party label="From">
          <p className="font-medium">{vendor.name}</p>
          <p className="text-stone-600">
            {catOf(vendor.category).label} · {vendor.area ? `${vendor.area}, ` : ''}
            {vendor.city}
          </p>
          {vendor.phone && <p className="text-stone-600">{vendor.phone}</p>}
        </Party>
        <Party label="For">
          <p className="font-medium">{client.name || client.typeLabel}</p>
          <p className="text-stone-600">
            {client.typeLabel} · {client.city}
          </p>
          <p className="text-stone-600">
            {formatDate(client.date)} · {client.guests} guests
          </p>
        </Party>
      </div>

      <div className="mt-6 overflow-x-auto">
        <table className="w-full min-w-[460px] text-sm">
          <caption className="sr-only">Quotation lines</caption>
          <thead>
            <tr className="border-b border-gold/30 text-left text-xs uppercase tracking-wide text-stone-600">
              <th scope="col" className="py-2 pr-3 font-medium">
                Description
              </th>
              <th scope="col" className="px-3 py-2 text-right font-medium">
                Qty
              </th>
              <th scope="col" className="px-3 py-2 text-right font-medium">
                Rate
              </th>
              <th scope="col" className="py-2 pl-3 text-right font-medium">
                Amount
              </th>
            </tr>
          </thead>
          <tbody>
            {quote.items.map((it, i) => {
              const amount = (Number(it.quantity) || 0) * (Number(it.unitPrice) || 0)
              return (
                <tr key={i} className="border-b border-gold/15 align-top">
                  <td className="py-2.5 pr-3">{it.description || <span className="text-stone-400">Untitled line</span>}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{Number(it.quantity) || 0}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{fmt(Number(it.unitPrice) || 0)}</td>
                  <td className="py-2.5 pl-3 text-right tabular-nums">{fmt(amount)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <dl className="mt-5 ml-auto w-full max-w-xs space-y-1.5 text-sm" aria-live="polite">
        <div className="flex justify-between">
          <dt className="text-stone-600">Subtotal</dt>
          <dd className="tabular-nums">{fmt(t.subtotal)}</dd>
        </div>
        {Number(quote.discount) > 0 && (
          <div className="flex justify-between">
            <dt className="text-stone-600">Discount</dt>
            <dd className="tabular-nums">− {fmt(Number(quote.discount))}</dd>
          </div>
        )}
        <div className="flex items-baseline justify-between border-t border-gold/30 pt-2">
          <dt className="font-medium text-maroon-dark">Total</dt>
          <dd className="font-display text-2xl text-maroon tabular-nums">{fmt(t.total)}</dd>
        </div>
        <div className="flex justify-between text-stone-700">
          <dt>Advance ({quote.advancePercent}%)</dt>
          <dd className="tabular-nums">{fmt(t.advance)}</dd>
        </div>
        <div className="flex justify-between text-stone-700">
          <dt>Balance</dt>
          <dd className="tabular-nums">{fmt(t.balance)}</dd>
        </div>
      </dl>

      {quote.validUntil && (
        <p className="mt-5 text-sm text-stone-700">
          <span className="font-medium">Valid until:</span> {formatDate(quote.validUntil)}
        </p>
      )}
      {quote.message && (
        <p className="mt-4 rounded-xl bg-gold/10 p-3 text-sm text-stone-800">
          <span className="font-medium">Message:</span> {quote.message}
        </p>
      )}
      {quote.terms && (
        <div className="mt-4 text-sm text-stone-700">
          <p className="font-medium text-maroon-dark">Terms</p>
          <p className="mt-1 whitespace-pre-line">{quote.terms}</p>
        </div>
      )}

      <p className="mt-6 border-t border-gold/20 pt-4 text-xs text-stone-500">
        Prototype: no payment is taken in this app. The advance and balance are paid directly to the vendor.
      </p>
    </article>
  )
}