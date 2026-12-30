import { daysUntil } from './occasionTypes'

export const quoteStatus = {
  SENT: { label: 'Open', tone: 'warning' },
  ACCEPTED: { label: 'Accepted', tone: 'success' },
  DECLINED: { label: 'Declined', tone: 'danger' },
  REVISION_REQUESTED: { label: 'Revision requested', tone: 'info' },
  EXPIRED: { label: 'Expired', tone: 'neutral' },
  WITHDRAWN: { label: 'Withdrawn', tone: 'neutral' },
}

export const ADVANCE_OPTIONS = [0, 10, 20, 30, 50, 100]

export function validityLabel(validUntil) {
  const d = daysUntil(validUntil)
  if (d < 0) return 'Expired'
  if (d === 0) return 'Valid until today'
  if (d === 1) return 'Valid for 1 more day'
  return `Valid for ${d} more days`
}

// text colour for a validity label
export function validityClass(validUntil) {
  const d = daysUntil(validUntil)
  if (d < 0) return 'text-red-700'
  if (d <= 2) return 'font-medium text-amber-800'
  return 'text-stone-600'
}

const NAMES = {
  HALL: 'Hall rent',
  DECORATION: 'Stage and hall decoration',
  CATERING: 'Meals',
  PRIEST: 'Ceremony services',
  PHOTOGRAPHY: 'Photo and video coverage',
  MUSIC: 'Music performance',
  MAKEUP: 'Makeup and styling',
  RETURN_GIFTS: 'Return gifts',
  INVITATION_PRINTING: 'Printed invitations',
}

// a first line built from the vendor's own listing, so most quotations need only small edits
export function suggestLines(category, unit, price, guests) {
  const suffix = unit === 'PER_PLATE' ? ' (per plate)' : unit === 'PER_GUEST' ? ' (per guest)' : ''
  return [
    {
      description: (NAMES[category] ?? 'Service') + suffix,
      quantity: unit === 'PER_EVENT' ? 1 : guests,
      unitPrice: price,
    },
  ]
}

export function totals(items, discount = 0, advancePercent = 0) {
  const subtotal = items.reduce((s, i) => s + (Number(i.quantity) || 0) * (Number(i.unitPrice) || 0), 0)
  const total = Math.max(0, subtotal - (Number(discount) || 0))
  const advance = Math.round((total * advancePercent) / 100)
  return { subtotal, total, advance, balance: total - advance }
}