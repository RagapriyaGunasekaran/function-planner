export const ITEMS = { orderBy: { position: 'asc' } }

// the shape of a quotation sent to the browser
export function quoteView(q) {
  return {
    id: q.id,
    requestId: q.requestId,
    number: q.number,
    version: q.version,
    status: q.status,
    validUntil: q.validUntil,
    guests: q.guests,
    discount: q.discount,
    subtotal: q.items.reduce((s, i) => s + i.amount, 0),
    totalAmount: q.totalAmount,
    advancePercent: q.advancePercent,
    terms: q.terms,
    message: q.message,
    hostNote: q.hostNote,
    systemNote: q.systemNote,
    createdAt: q.createdAt,
    respondedAt: q.respondedAt,
    items: q.items.map((i) => ({
      description: i.description,
      quantity: i.quantity,
      unitPrice: i.unitPrice,
      amount: i.amount,
    })),
  }
}

export const versionView = (v) => ({
  id: v.id,
  version: v.version,
  status: v.status,
  totalAmount: v.totalAmount,
  createdAt: v.createdAt,
})