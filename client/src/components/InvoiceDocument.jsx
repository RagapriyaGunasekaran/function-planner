import { Badge } from './ui'
import { catOf } from '../data/categories'
import { formatDate, typeOf } from '../data/occasionTypes'
import { dueText, invoiceStatus, kindLabel, methodLabel } from '../data/invoices'
import { fmt } from '../data/pricing'

function Party({ label, children }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-stone-500">{label}</p>
      <div className="mt-1 text-sm text-stone-800">{children}</div>
    </div>
  )
}

function Row({ label, value, strong = false, tone = '' }) {
  return (
    <div className={`flex justify-between ${strong ? 'border-t border-gold/30 pt-2' : ''} ${tone}`}>
      <dt className={strong ? 'font-medium text-maroon-dark' : 'text-stone-600'}>{label}</dt>
      <dd className={`tabular-nums ${strong ? 'font-display text-2xl text-maroon' : ''}`}>{value}</dd>
    </div>
  )
}

// the invoice as a document, ready to print or save as PDF
export default function InvoiceDocument({ doc, viewer, vendorPhone, paymentActions }) {
  const { invoice: inv, booking, quotation: q, vendor, occasion } = doc
  const meta = invoiceStatus[inv.status]
  const type = typeOf(occasion.type)
  const isAdvance = inv.kind === 'ADVANCE'

  const lines = isAdvance
    ? [
        {
          description: `Advance (${booking.advancePercent}%) against quotation ${q.number}`,
          quantity: 1,
          unitPrice: inv.amount,
          amount: inv.amount,
        },
      ]
    : q.items

  const ackLabel = (p) => {
    if (p.status === 'VOID') return <Badge>Voided</Badge>
    if (p.hostAck === 'AGREED') return <Badge tone="success">Family agreed</Badge>
    if (p.hostAck === 'DISPUTED') return <Badge tone="danger">Problem reported</Badge>
    return <Badge tone="neutral">{viewer === 'HOST' ? 'Awaiting your reply' : 'Awaiting family'}</Badge>
  }

  return (
    <article
      aria-label="Invoice"
      className="rounded-2xl border border-gold/40 bg-white p-6 shadow-sm sm:p-8 print:rounded-none print:border-0 print:p-0 print:shadow-none"
    >
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-gold/30 pb-5">
        <div>
          <p className="font-display text-3xl text-maroon">Invoice</p>
          <p className="mt-1 text-sm text-stone-600">
            {inv.number} · {kindLabel[inv.kind]}
          </p>
          <p className="text-sm text-stone-600">Issued {formatDate(inv.issuedAt)}</p>
        </div>
        <div className="text-right">
          {inv.status === 'PAID' ? (
            <span className="inline-block -rotate-6 rounded-md border-2 border-green-700 px-3 py-1 font-display text-2xl tracking-[0.25em] text-green-700">
              PAID
            </span>
          ) : (
            <Badge tone={meta.tone}>{meta.label}</Badge>
          )}
          <p className={`mt-2 text-sm ${inv.overdue ? 'font-medium text-red-700' : 'text-stone-600'}`}>{dueText(inv)}</p>
        </div>
      </header>

      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <Party label="From">
          <p className="font-medium">{vendor.name}</p>
          <p className="text-stone-600">
            {catOf(vendor.category).label} · {vendor.area ? `${vendor.area}, ` : ''}
            {vendor.city}
          </p>
          {vendorPhone && <p className="text-stone-600">{vendorPhone}</p>}
        </Party>
        <Party label="For">
          <p className="font-medium">{occasion.title || type.label}</p>
          <p className="text-stone-600">
            {type.label} · {occasion.city}
          </p>
          <p className="text-stone-600">
            {formatDate(occasion.date)} · {occasion.guests} guests
          </p>
        </Party>
      </div>

      <div className="mt-6 overflow-x-auto">
        <table className="w-full min-w-[460px] text-sm">
          <caption className="sr-only">Invoice lines</caption>
          <thead>
            <tr className="border-b border-gold/30 text-left text-xs uppercase tracking-wide text-stone-600">
              <th scope="col" className="py-2 pr-3 font-medium">Description</th>
              <th scope="col" className="px-3 py-2 text-right font-medium">Qty</th>
              <th scope="col" className="px-3 py-2 text-right font-medium">Rate</th>
              <th scope="col" className="py-2 pl-3 text-right font-medium">Amount</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((it, i) => (
              <tr key={i} className="border-b border-gold/15 align-top">
                <td className="py-2.5 pr-3">{it.description}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{it.quantity}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{fmt(it.unitPrice)}</td>
                <td className="py-2.5 pl-3 text-right tabular-nums">{fmt(it.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <dl className="ml-auto mt-5 w-full max-w-xs space-y-1.5 text-sm">
        {isAdvance ? (
          <>
            <Row label="Contract total" value={fmt(booking.totalAmount)} />
            <Row label="Balance to follow" value={fmt(booking.balance)} />
          </>
        ) : (
          <>
            <Row label="Subtotal" value={fmt(q.subtotal)} />
            {q.discount > 0 && <Row label="Discount" value={`− ${fmt(q.discount)}`} />}
            <Row label="Contract total" value={fmt(booking.totalAmount)} />
            <Row label="Less advance (invoiced separately)" value={`− ${fmt(booking.advance)}`} />
          </>
        )}
        <Row label="Amount of this invoice" value={fmt(inv.amount)} strong />
        <Row label="Received" value={fmt(inv.paid)} />
        <Row
          label="Outstanding"
          value={fmt(inv.outstanding)}
          tone={inv.outstanding > 0 && inv.overdue ? 'font-medium text-red-700' : 'text-stone-700'}
        />
      </dl>

      {inv.payments.length > 0 && (
        <section className="mt-8">
          <h2 className="font-display text-xl text-maroon">Payments</h2>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full min-w-[520px] text-sm">
              <caption className="sr-only">Payments on this invoice</caption>
              <thead>
                <tr className="border-b border-gold/30 text-left text-xs uppercase tracking-wide text-stone-600">
                  <th scope="col" className="py-2 pr-3 font-medium">Date</th>
                  <th scope="col" className="px-3 py-2 font-medium">Method</th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">Amount</th>
                  <th scope="col" className="px-3 py-2 font-medium">Status</th>
                  {paymentActions && <th scope="col" className="py-2 pl-3 font-medium print:hidden">Action</th>}
                </tr>
              </thead>
              <tbody>
                {inv.payments.map((p) => (
                  <tr key={p.id} className={`border-b border-gold/15 align-top ${p.status === 'VOID' ? 'text-stone-500' : ''}`}>
                    <td className="py-2.5 pr-3">{formatDate(p.paidOn)}</td>
                    <td className="px-3 py-2.5">
                      {methodLabel[p.method]}
                      {p.reference && <span className="block text-xs text-stone-500">{p.reference}</span>}
                    </td>
                    <td className={`px-3 py-2.5 text-right tabular-nums ${p.status === 'VOID' ? 'line-through' : ''}`}>
                      {fmt(p.amount)}
                    </td>
                    <td className="px-3 py-2.5">
                      {ackLabel(p)}
                      {p.status === 'VOID' && p.voidReason && <span className="mt-1 block text-xs">{p.voidReason}</span>}
                      {p.hostAck === 'DISPUTED' && p.status === 'RECORDED' && p.hostNote && (
                        <span className="mt-1 block text-xs text-red-700">“{p.hostNote}”</span>
                      )}
                    </td>
                    {paymentActions && <td className="py-2.5 pl-3 print:hidden">{paymentActions(p)}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {inv.note && (
        <p className="mt-5 rounded-xl bg-gold/10 p-3 text-sm text-stone-800">
          <span className="font-medium">Note:</span> {inv.note}
        </p>
      )}

      <p className="mt-6 border-t border-gold/20 pt-4 text-xs text-stone-500">
        Prototype: this is not a tax invoice. Payments are made directly to the vendor and recorded by the vendor.
      </p>
    </article>
  )
}