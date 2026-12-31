import { formatDate } from './occasionTypes'

export const invoiceStatus = {
  ISSUED: { label: 'Unpaid', tone: 'warning' },
  PARTLY_PAID: { label: 'Partly paid', tone: 'info' },
  PAID: { label: 'Paid', tone: 'success' },
  CANCELLED: { label: 'Cancelled', tone: 'neutral' },
}

export const kindLabel = { ADVANCE: 'Advance invoice', FINAL: 'Final invoice' }

export const METHODS = [
  { value: 'UPI', label: 'UPI' },
  { value: 'CASH', label: 'Cash' },
  { value: 'BANK_TRANSFER', label: 'Bank transfer' },
  { value: 'CHEQUE', label: 'Cheque' },
  { value: 'OTHER', label: 'Other' },
]
export const methodLabel = Object.fromEntries(METHODS.map((m) => [m.value, m.label]))

export const localToday = () => new Date().toLocaleDateString('en-CA') // YYYY-MM-DD in local time

export function shiftDay(ymd, days) {
  const d = new Date(`${ymd}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

// a sensible due date: 3 days for the advance, a week before the function for the balance
export function defaultDue(kind, functionDay) {
  const today = localToday()
  const wanted = kind === 'ADVANCE' ? shiftDay(today, 3) : shiftDay(functionDay, -7)
  const lower = wanted < today ? today : wanted
  return lower > functionDay ? functionDay : lower
}

export function dueText(inv) {
  if (inv.status === 'CANCELLED') return 'Cancelled'
  if (inv.status === 'PAID') return 'Paid in full'
  if (inv.overdue) return `Overdue, was due ${formatDate(inv.dueDate)}`
  return `Due ${formatDate(inv.dueDate)}`
}

// opens WhatsApp with the message ready; with no phone, the user picks the contact
export function whatsappLink(phone, text) {
  const digits = (phone || '').replace(/\D/g, '')
  const to = digits.length === 10 ? `91${digits}` : digits
  return `https://wa.me/${to}?text=${encodeURIComponent(text)}`
}