import { z } from 'zod'
import { HttpError } from './httpError.js'

export const ADVANCE_OPTIONS = [0, 10, 20, 30, 50, 100]
const MAX_LINE = 100_000_000
const MAX_TOTAL = 100_000_000

const itemSchema = z.object({
  description: z
    .string()
    .trim()
    .min(2, 'Describe each line (at least 2 characters)')
    .max(120, 'A line description is too long'),
  quantity: z.coerce
    .number({ message: 'Enter a quantity' })
    .int('Quantity must be a whole number')
    .min(1, 'Quantity must be at least 1')
    .max(100000, 'Quantity is too high'),
  unitPrice: z.coerce
    .number({ message: 'Enter a price' })
    .int('Price must be a whole number')
    .min(0, 'Price cannot be negative')
    .max(10_000_000, 'Price is too high'),
})

export const quotationSchema = z.object({
  items: z.array(itemSchema).min(1, 'Add at least one line').max(20, 'At most 20 lines'),
  discount: z.coerce
    .number({ message: 'Enter the discount' })
    .int('The discount must be a whole number')
    .min(0, 'The discount cannot be negative')
    .default(0),
  advancePercent: z.coerce
    .number({ message: 'Choose the advance' })
    .int()
    .refine((n) => ADVANCE_OPTIONS.includes(n), 'Choose an advance from the list'),
  validUntil: z.string({ message: 'Choose how long the quotation is valid' }),
  terms: z.string().trim().max(1000, 'The terms are too long').optional(),
  message: z.string().trim().max(500, 'The message is too long').optional(),
})

// all money is whole rupees, calculated here and never trusted from the browser
export function computeTotals(items, discount) {
  let subtotal = 0
  const lines = items.map((it, i) => {
    const amount = it.quantity * it.unitPrice
    if (amount > MAX_LINE) throw new HttpError(400, `Line ${i + 1} is too large`)
    subtotal += amount
    return { position: i, description: it.description, quantity: it.quantity, unitPrice: it.unitPrice, amount }
  })
  if (discount > subtotal) throw new HttpError(400, 'The discount cannot be more than the subtotal')
  const total = subtotal - discount
  if (total < 1) throw new HttpError(400, 'The total must be at least ₹1')
  if (total > MAX_TOTAL) throw new HttpError(400, 'The total is too large')
  return { lines, subtotal, total }
}

export const quoteNumber = (n) => `QT-${String(n).padStart(4, '0')}`