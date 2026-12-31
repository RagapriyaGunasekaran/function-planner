import { ITEMS } from './quotationView.js'
import { invoiceView, schedule } from './money.js'

// everything the invoice page needs, in one query
export const INVOICE_DOC_INCLUDE = {
  payments: { orderBy: { id: 'asc' } },
  booking: {
    include: {
      listing: {
        select: { name: true, category: true, city: true, area: true, vendor: { select: { phone: true } } },
      },
      quotation: { include: { items: ITEMS } },
      request: { select: { guests: true } },
      occasion: {
        select: { id: true, title: true, type: true, city: true, host: { select: { name: true, phone: true } } },
      },
    },
  },
}

const paymentView = (p) => ({
  id: p.id,
  amount: p.amount,
  method: p.method,
  paidOn: p.paidOn,
  reference: p.reference,
  note: p.note,
  status: p.status,
  voidReason: p.voidReason,
  hostAck: p.hostAck,
  hostNote: p.hostNote,
  createdAt: p.createdAt,
})

export function invoiceDocument(inv, role) {
  const b = inv.booking
  const q = b.quotation
  const live = b.status === 'CONFIRMED'
  const { advance, balance } = schedule(b.totalAmount, b.advancePercent)

  return {
    invoice: { ...invoiceView(inv), payments: inv.payments.map(paymentView) },
    booking: {
      id: b.id,
      status: b.status,
      date: b.date,
      totalAmount: b.totalAmount,
      advancePercent: b.advancePercent,
      advance,
      balance,
    },
    quotation: {
      id: q.id,
      number: q.number,
      version: q.version,
      discount: q.discount,
      subtotal: q.items.reduce((s, i) => s + i.amount, 0),
      items: q.items.map((i) => ({
        description: i.description,
        quantity: i.quantity,
        unitPrice: i.unitPrice,
        amount: i.amount,
      })),
    },
    vendor: { name: b.listing.name, category: b.listing.category, city: b.listing.city, area: b.listing.area },
    occasion: {
      id: b.occasion.id,
      type: b.occasion.type,
      city: b.occasion.city,
      date: b.date,
      guests: b.request.guests,
      title: live ? b.occasion.title : null,
    },
    // the other side's contact is shared only while the booking stands
    contact: !live
      ? null
      : role === 'HOST'
        ? { name: b.listing.name, phone: b.listing.vendor.phone }
        : { name: b.occasion.host.name, phone: b.occasion.host.phone },
  }
}