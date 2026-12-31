import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../db.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { HttpError } from '../utils/httpError.js'
import { parseDay, startOfTodayUTC } from '../utils/dates.js'
import { INVOICES_LIGHT, bookingMoney, rupees, schedule, sumRecorded } from '../utils/money.js'
import { INVOICE_DOC_INCLUDE, invoiceDocument } from '../utils/invoiceDoc.js'

const router = Router()
router.use(requireAuth, requireRole('VENDOR'))

const METHODS = ['CASH', 'UPI', 'BANK_TRANSFER', 'CHEQUE', 'OTHER']
const DAY = 86400000

const parseId = (v) => {
  const n = Number(v)
  return Number.isInteger(n) && n > 0 ? n : null
}

const myListing = (vendorId) =>
  prisma.listing.findUnique({ where: { vendorId }, select: { id: true, name: true } })

const invoiceNumber = (n) => `INV-${String(n).padStart(4, '0')}`

const invoiceSchema = z.object({
  kind: z.enum(['ADVANCE', 'FINAL'], { message: 'Choose the invoice type' }),
  dueDate: z.string({ message: 'Choose a due date' }),
  note: z.string().trim().max(300, 'The note is too long').optional(),
})

const paymentSchema = z.object({
  amount: z.coerce
    .number({ message: 'Enter the amount' })
    .int('The amount must be a whole number')
    .min(1, 'Enter an amount')
    .max(100_000_000, 'The amount is too large'),
  method: z.enum(METHODS, { message: 'Choose how it was paid' }),
  paidOn: z.string({ message: 'Choose the date of payment' }),
  reference: z.string().trim().max(60, 'The reference is too long').optional(),
  note: z.string().trim().max(200, 'The note is too long').optional(),
})

const voidSchema = z.object({
  reason: z.string().trim().min(3, 'Give a short reason').max(200, 'The reason is too long'),
})

const BOOKING_INCLUDE = {
  invoices: INVOICES_LIGHT,
  occasion: { select: { type: true, city: true, title: true, host: { select: { name: true, phone: true } } } },
  request: { select: { guests: true } },
  quotation: { select: { id: true, number: true, version: true } },
}

function bookingRow(b) {
  const live = b.status === 'CONFIRMED'
  return {
    id: b.id,
    status: b.status,
    category: b.category,
    date: b.date,
    guests: b.request.guests,
    quotation: b.quotation,
    occasion: { type: b.occasion.type, city: b.occasion.city, title: live ? b.occasion.title : null },
    contact: live ? { name: b.occasion.host.name, phone: b.occasion.host.phone } : null,
    money: bookingMoney(b),
  }
}

router.get('/bookings', async (req, res) => {
  const listing = await myListing(req.user.id)
  if (!listing) return res.json({ bookings: [], summary: null, needsListing: true })

  const rows = await prisma.booking.findMany({
    where: { listingId: listing.id },
    orderBy: { date: 'asc' },
    include: BOOKING_INCLUDE,
  })
  const bookings = rows.map(bookingRow)
  const live = bookings.filter((b) => b.status === 'CONFIRMED')
  const summary = {
    toCollect: live.reduce((s, b) => s + b.money.outstanding, 0),
    collected: live.reduce((s, b) => s + b.money.paid, 0),
    overdue: live.reduce((s, b) => s + b.money.overdueCount, 0),
  }
  res.json({ bookings, summary })
})

router.get('/bookings/:id', async (req, res) => {
  const id = parseId(req.params.id)
  const listing = await myListing(req.user.id)
  if (!id || !listing) return res.status(404).json({ error: 'Booking not found' })

  const b = await prisma.booking.findFirst({
    where: { id, listingId: listing.id },
    include: BOOKING_INCLUDE,
  })
  if (!b) return res.status(404).json({ error: 'Booking not found' })
  res.json({ booking: bookingRow(b), vendorName: listing.name })
})

// issue the advance or the final invoice
router.post('/bookings/:id/invoices', async (req, res) => {
  const id = parseId(req.params.id)
  if (!id) return res.status(404).json({ error: 'Booking not found' })

  const parsed = invoiceSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message })
  const { kind, note } = parsed.data

  const day = parseDay(parsed.data.dueDate)
  if (!day) return res.status(400).json({ error: 'Enter a valid due date' })
  if (day < startOfTodayUTC()) return res.status(400).json({ error: 'The due date cannot be in the past' })

  try {
    const invoice = await prisma.$transaction(async (tx) => {
      const b = await tx.booking.findFirst({
        where: { id, listing: { vendorId: req.user.id } },
        include: { invoices: { where: { status: { not: 'CANCELLED' } }, select: { kind: true } } },
      })
      if (!b) throw new HttpError(404, 'Booking not found')
      if (b.status !== 'CONFIRMED') throw new HttpError(409, 'This booking was cancelled')
      if (day > b.date) throw new HttpError(400, 'The due date cannot be after the function date')

      const { advance, balance } = schedule(b.totalAmount, b.advancePercent)
      const amount = kind === 'ADVANCE' ? advance : balance
      if (amount <= 0) {
        throw new HttpError(
          400,
          kind === 'ADVANCE'
            ? 'This booking has no advance to invoice'
            : 'The advance covers the full amount, so there is no balance to invoice'
        )
      }
      if (b.invoices.some((i) => i.kind === kind)) {
        throw new HttpError(409, `An active ${kind === 'ADVANCE' ? 'advance' : 'final'} invoice already exists`)
      }
      if (kind === 'FINAL' && advance > 0 && !b.invoices.some((i) => i.kind === 'ADVANCE')) {
        throw new HttpError(409, 'Issue the advance invoice first')
      }

      // the number comes from a counter updated atomically, and is never reused
      const { invoiceSeq } = await tx.listing.update({
        where: { id: b.listingId },
        data: { invoiceSeq: { increment: 1 } },
        select: { invoiceSeq: true },
      })
      return tx.invoice.create({
        data: { bookingId: b.id, number: invoiceNumber(invoiceSeq), kind, amount, dueDate: day, note: note || null },
        select: { id: true, number: true },
      })
    })
    res.status(201).json({ invoice })
  } catch (err) {
    // two simultaneous requests: the database index stops the second one
    if (err.code === 'P2002') return res.status(409).json({ error: 'This invoice was just issued' })
    throw err
  }
})

router.get('/invoices/:id', async (req, res) => {
  const id = parseId(req.params.id)
  if (!id) return res.status(404).json({ error: 'Invoice not found' })

  const inv = await prisma.invoice.findFirst({
    where: { id, booking: { listing: { vendorId: req.user.id } } },
    include: INVOICE_DOC_INCLUDE,
  })
  if (!inv) return res.status(404).json({ error: 'Invoice not found' })
  res.json(invoiceDocument(inv, 'VENDOR'))
})

// only an invoice with no payments can be cancelled, then it can be reissued
router.patch('/invoices/:id/cancel', async (req, res) => {
  const id = parseId(req.params.id)
  if (!id) return res.status(404).json({ error: 'Invoice not found' })

  const result = await prisma.invoice.updateMany({
    where: {
      id,
      status: 'ISSUED',
      booking: { listing: { vendorId: req.user.id } },
      payments: { none: { status: 'RECORDED' } },
    },
    data: { status: 'CANCELLED' },
  })
  if (result.count === 0) {
    const exists = await prisma.invoice.findFirst({
      where: { id, booking: { listing: { vendorId: req.user.id } } },
      select: { id: true },
    })
    if (!exists) return res.status(404).json({ error: 'Invoice not found' })
    return res.status(409).json({ error: 'This invoice has payments or is already closed, so it cannot be cancelled' })
  }
  res.json({ ok: true })
})

router.post('/invoices/:id/payments', async (req, res) => {
  const id = parseId(req.params.id)
  if (!id) return res.status(404).json({ error: 'Invoice not found' })

  const parsed = paymentSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message })
  const { amount, method, reference, note } = parsed.data

  const day = parseDay(parsed.data.paidOn)
  if (!day) return res.status(400).json({ error: 'Enter a valid payment date' })
  // server time is UTC, so one day of tolerance keeps "today" in India valid
  if (day > new Date(startOfTodayUTC().getTime() + DAY)) {
    return res.status(400).json({ error: 'The payment date cannot be in the future' })
  }

  const payment = await prisma.$transaction(async (tx) => {
    const owned = await tx.invoice.findFirst({
      where: { id, booking: { listing: { vendorId: req.user.id } } },
      select: { id: true },
    })
    if (!owned) throw new HttpError(404, 'Invoice not found')

    // lock the invoice so two payments cannot both pass the balance check
    await tx.$queryRaw`SELECT "id" FROM "Invoice" WHERE "id" = ${id} FOR UPDATE`

    const inv = await tx.invoice.findUnique({
      where: { id },
      include: { booking: { select: { status: true } }, payments: { select: { amount: true, status: true } } },
    })
    if (inv.booking.status !== 'CONFIRMED') throw new HttpError(409, 'This booking was cancelled')
    if (inv.status === 'CANCELLED') throw new HttpError(409, 'This invoice was cancelled')
    if (inv.status === 'PAID') throw new HttpError(409, 'This invoice is already fully paid')

    const paid = sumRecorded(inv.payments)
    const outstanding = inv.amount - paid
    if (amount > outstanding) throw new HttpError(400, `Only ${rupees(outstanding)} is outstanding on this invoice`)

    const created = await tx.payment.create({
      data: { invoiceId: id, amount, method, paidOn: day, reference: reference || null, note: note || null },
      select: { id: true },
    })
    await tx.invoice.update({
      where: { id },
      data: { status: paid + amount >= inv.amount ? 'PAID' : 'PARTLY_PAID' },
    })
    return created
  })
  res.status(201).json({ payment })
})

// a wrong entry is voided with a reason, never deleted
router.patch('/payments/:id/void', async (req, res) => {
  const id = parseId(req.params.id)
  if (!id) return res.status(404).json({ error: 'Payment not found' })

  const parsed = voidSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message })

  await prisma.$transaction(async (tx) => {
    const p = await tx.payment.findFirst({
      where: { id, invoice: { booking: { listing: { vendorId: req.user.id } } } },
      select: { invoiceId: true },
    })
    if (!p) throw new HttpError(404, 'Payment not found')

    await tx.$queryRaw`SELECT "id" FROM "Invoice" WHERE "id" = ${p.invoiceId} FOR UPDATE`

    const r = await tx.payment.updateMany({
      where: { id, status: 'RECORDED' },
      data: { status: 'VOID', voidReason: parsed.data.reason, voidedAt: new Date() },
    })
    if (r.count === 0) throw new HttpError(409, 'This payment was already voided')

    const inv = await tx.invoice.findUnique({
      where: { id: p.invoiceId },
      include: { payments: { select: { amount: true, status: true } } },
    })
    const paid = sumRecorded(inv.payments)
    await tx.invoice.update({
      where: { id: inv.id },
      data: { status: paid >= inv.amount ? 'PAID' : paid > 0 ? 'PARTLY_PAID' : 'ISSUED' },
    })
  })
  res.json({ ok: true })
})

export default router