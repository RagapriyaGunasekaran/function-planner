import { startOfTodayUTC } from './dates.js'

export const advanceOf = (total, pct) => Math.round((total * pct) / 100)

// the payment schedule of a booking: the advance, then the balance
export function schedule(total, pct) {
  const advance = advanceOf(total, pct)
  return { advance, balance: total - advance }
}

export const sumRecorded = (payments) =>
  payments.filter((p) => p.status === 'RECORDED').reduce((s, p) => s + p.amount, 0)

export const rupees = (n) => `₹${n.toLocaleString('en-IN')}`

// the invoice data needed to work out a booking's money position
export const INVOICES_LIGHT = {
  orderBy: { id: 'asc' },
  select: {
    id: true,
    number: true,
    kind: true,
    amount: true,
    dueDate: true,
    note: true,
    status: true,
    issuedAt: true,
    payments: { select: { amount: true, status: true } },
  },
}

export function invoiceView(inv) {
  const paid = sumRecorded(inv.payments ?? [])
  const cancelled = inv.status === 'CANCELLED'
  const outstanding = cancelled ? 0 : inv.amount - paid
  // overdue is worked out when read, so it can never be out of date
  const overdue = !cancelled && outstanding > 0 && inv.dueDate < startOfTodayUTC()
  return {
    id: inv.id,
    number: inv.number,
    kind: inv.kind,
    amount: inv.amount,
    dueDate: inv.dueDate,
    note: inv.note,
    status: inv.status,
    issuedAt: inv.issuedAt,
    paid,
    outstanding,
    overdue,
  }
}

export function bookingMoney(b) {
  const { advance, balance } = schedule(b.totalAmount, b.advancePercent)
  const invoices = (b.invoices ?? []).map(invoiceView)
  const active = invoices.filter((i) => i.status !== 'CANCELLED')
  const paid = active.reduce((s, i) => s + i.paid, 0)
  return {
    totalAmount: b.totalAmount,
    advancePercent: b.advancePercent,
    advance,
    balance,
    invoices,
    invoiced: active.reduce((s, i) => s + i.amount, 0),
    paid,
    outstanding: b.totalAmount - paid,
    settled: paid >= b.totalAmount,
    overdueCount: active.filter((i) => i.overdue).length,
    needs: {
      advance: advance > 0 && !active.some((i) => i.kind === 'ADVANCE'),
      final: balance > 0 && !active.some((i) => i.kind === 'FINAL'),
    },
  }
}