import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../db.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { INVOICES_LIGHT, bookingMoney } from '../utils/money.js'
import { INVOICE_DOC_INCLUDE, invoiceDocument } from '../utils/invoiceDoc.js'

const router = Router()
router.use(requireAuth, requireRole('HOST'))

const parseId = (v) => {
  const n = Number(v)
  return Number.isInteger(n) && n > 0 ? n : null
}

const ackSchema = z
  .object({
    action: z.enum(['AGREE', 'DISPUTE'], { message: 'Choose agree or report a problem' }),
    note: z.string().trim().max(300, 'The note is too long').optional(),
  })
  .refine((d) => d.action !== 'DISPUTE' || (d.note && d.note.length >= 3), {
    message: 'Tell the vendor what is wrong',
    path: ['note'],
  })

// the money position of one function: what is committed, invoiced, paid and still due
router.get('/', async (req, res) => {
  const occasionId = parseId(req.query.occasionId)
  if (!occasionId) return res.status(400).json({ error: 'Invalid function' })

  const rows = await prisma.booking.findMany({
    where: { occasionId, status: 'CONFIRMED', occasion: { hostId: req.user.id } },
    orderBy: { createdAt: 'asc' },
    include: {
      invoices: INVOICES_LIGHT,
      listing: { select: { name: true } },
      quotation: { select: { id: true, number: true, version: true } },
    },
  })

  const bookings = rows.map((b) => ({
    id: b.id,
    category: b.category,
    vendorName: b.listing.name,
    date: b.date,
    quotation: b.quotation,
    money: bookingMoney(b),
  }))
  const totals = {
    committed: bookings.reduce((s, b) => s + b.money.totalAmount, 0),
    invoiced: bookings.reduce((s, b) => s + b.money.invoiced, 0),
    paid: bookings.reduce((s, b) => s + b.money.paid, 0),
    outstanding: bookings.reduce((s, b) => s + b.money.outstanding, 0),
    overdue: bookings.reduce((s, b) => s + b.money.overdueCount, 0),
  }
  res.json({ bookings, totals })
})

router.get('/:id', async (req, res) => {
  const id = parseId(req.params.id)
  if (!id) return res.status(404).json({ error: 'Invoice not found' })

  const inv = await prisma.invoice.findFirst({
    where: { id, booking: { occasion: { hostId: req.user.id } } },
    include: INVOICE_DOC_INCLUDE,
  })
  if (!inv) return res.status(404).json({ error: 'Invoice not found' })
  res.json(invoiceDocument(inv, 'HOST'))
})

// the family agrees with a recorded payment, or reports a problem
router.patch('/payments/:id/ack', async (req, res) => {
  const id = parseId(req.params.id)
  if (!id) return res.status(404).json({ error: 'Payment not found' })

  const parsed = ackSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message })
  const { action, note } = parsed.data

  const result = await prisma.payment.updateMany({
    where: { id, status: 'RECORDED', invoice: { booking: { occasion: { hostId: req.user.id } } } },
    data: { hostAck: action === 'AGREE' ? 'AGREED' : 'DISPUTED', hostNote: action === 'AGREE' ? null : note },
  })
  if (result.count === 0) {
    const exists = await prisma.payment.findFirst({
      where: { id, invoice: { booking: { occasion: { hostId: req.user.id } } } },
      select: { id: true },
    })
    if (!exists) return res.status(404).json({ error: 'Payment not found' })
    return res.status(409).json({ error: 'This payment was voided by the vendor' })
  }
  res.json({ ok: true })
})

export default router