import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../db.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { HttpError } from '../utils/httpError.js'
import { expireStale } from '../utils/requests.js'
import { startOfTodayUTC } from '../utils/dates.js'
import { INVOICES_LIGHT, bookingMoney } from '../utils/money.js'

const router = Router()
router.use(requireAuth, requireRole('HOST'))

const EXPIRY_DAYS = 3
const MAX_ACTIVE_PER_FUNCTION = 20
const ACTIVE = ['PENDING', 'ACCEPTED']

const createSchema = z.object({
  occasionId: z.coerce.number().int().positive(),
  listingId: z.coerce.number().int().positive(),
  note: z.string().trim().max(500, 'The note is too long').optional(),
})

// what a host may see about a vendor: no email or phone
const LISTING_VIEW = {
  select: {
    id: true,
    name: true,
    category: true,
    city: true,
    area: true,
    priceFrom: true,
    priceUnit: true,
    imageUrl: true,
  },
}

router.post('/', async (req, res) => {
  const parsed = createSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0].message })
  }
  const { occasionId, listingId, note } = parsed.data

  const occasion = await prisma.occasion.findFirst({
    where: { id: occasionId, hostId: req.user.id },
  })
  if (!occasion) return res.status(404).json({ error: 'Function not found' })
  if (occasion.date < startOfTodayUTC()) {
    return res.status(400).json({ error: 'The date of this function has passed' })
  }

  const listing = await prisma.listing.findFirst({ where: { id: listingId, isActive: true } })
  if (!listing) return res.status(404).json({ error: 'Vendor not found' })

  if (listing.category === 'HALL' && listing.capacity && occasion.expectedGuests > listing.capacity) {
    return res.status(400).json({
      error: `This hall seats ${listing.capacity}, but your function expects ${occasion.expectedGuests} guests`,
    })
  }

  const categoryBooked = await prisma.booking.findFirst({
    where: { occasionId, category: listing.category, status: 'CONFIRMED' },
    select: { id: true },
  })
  if (categoryBooked) {
    return res.status(409).json({ error: 'You have already confirmed a vendor in this category for this function' })
  }

  const alreadyBooked = await prisma.booking.findFirst({
    where: { listingId, date: occasion.date, status: 'CONFIRMED' },
    select: { id: true },
  })
  if (alreadyBooked) {
    return res.status(409).json({ error: 'This vendor is not available on your function date' })
  }

  const blocked = await prisma.unavailableDate.findUnique({
    where: { listingId_date: { listingId, date: occasion.date } },
  })
  if (blocked) {
    return res.status(409).json({ error: 'This vendor is not available on your function date' })
  }

  await expireStale()

  const duplicate = await prisma.serviceRequest.findFirst({
    where: { occasionId, listingId, status: { in: ACTIVE } },
  })
  if (duplicate) {
    return res.status(409).json({ error: 'You already have an active request with this vendor' })
  }

  const activeCount = await prisma.serviceRequest.count({
    where: { occasionId, status: { in: ACTIVE } },
  })
  if (activeCount >= MAX_ACTIVE_PER_FUNCTION) {
    return res.status(400).json({ error: 'Too many active requests for this function' })
  }

  try {
    const request = await prisma.serviceRequest.create({
      data: {
        occasionId,
        listingId,
        date: occasion.date,
        guests: occasion.expectedGuests,
        note: note || null,
        expiresAt: new Date(Date.now() + EXPIRY_DAYS * 86400000),
      },
      include: { listing: LISTING_VIEW },
    })
    res.status(201).json({ request })
  } catch (err) {
    // two clicks at once: the database index stops the second one
    if (err.code === 'P2002') {
      return res.status(409).json({ error: 'You already have an active request with this vendor' })
    }
    throw err
  }
})

router.get('/', async (req, res) => {
  const occasionId = req.query.occasionId === undefined ? undefined : Number(req.query.occasionId)
  if (occasionId !== undefined && !Number.isInteger(occasionId)) {
    return res.status(400).json({ error: 'Invalid function' })
  }

  await expireStale()
  const rows = await prisma.serviceRequest.findMany({
    where: { occasion: { hostId: req.user.id }, ...(occasionId && { occasionId }) },
    orderBy: { createdAt: 'desc' },
    include: {
      listing: LISTING_VIEW,
      occasion: { select: { id: true, title: true, type: true, date: true, city: true } },
      quotations: {
        orderBy: { version: 'desc' },
        take: 1,
        select: { id: true, number: true, version: true, status: true, totalAmount: true, validUntil: true },
      },
      booking: { select: { id: true, status: true, totalAmount: true, advancePercent: true, invoices: INVOICES_LIGHT } },
    },
  })

  const requests = rows.map((r) => {
    if (!r.booking) return r
    const m = bookingMoney(r.booking)
    return {
      ...r,
      booking: {
        id: r.booking.id,
        status: r.booking.status,
        totalAmount: m.totalAmount,
        paid: m.paid,
        outstanding: m.outstanding,
        settled: m.settled,
      },
    }
  })
  res.json({ requests })
})

router.patch('/:id/cancel', async (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id <= 0) return res.status(404).json({ error: 'Request not found' })

  await prisma.$transaction(async (tx) => {
    const own = await tx.serviceRequest.findFirst({
      where: { id, occasion: { hostId: req.user.id } },
      select: { status: true },
    })
    if (!own) throw new HttpError(404, 'Request not found')
    if (!ACTIVE.includes(own.status)) throw new HttpError(409, 'This request can no longer be cancelled')

    // lock this booking's invoices so a payment cannot slip in while we check
    await tx.$queryRaw`
      SELECT i."id" FROM "Invoice" i
      JOIN "Booking" b ON b."id" = i."bookingId"
      WHERE b."requestId" = ${id}
      FOR UPDATE OF i`

    // once money has changed hands, a cancellation is settled with the vendor, not here
    const paid = await tx.payment.count({
      where: { status: 'RECORDED', invoice: { booking: { requestId: id, status: 'CONFIRMED' } } },
    })
    if (paid > 0) {
      throw new HttpError(409, 'Payments are already recorded for this booking. Please settle the cancellation with the vendor.')
    }

    await tx.serviceRequest.update({ where: { id }, data: { status: 'CANCELLED' } })
    await tx.quotation.updateMany({
      where: { requestId: id, status: { in: ['SENT', 'REVISION_REQUESTED'] } },
      data: { status: 'WITHDRAWN', systemNote: 'The family cancelled the request' },
    })
    await tx.invoice.updateMany({
      where: { status: 'ISSUED', booking: { requestId: id, status: 'CONFIRMED' } },
      data: { status: 'CANCELLED' },
    })
    await tx.booking.updateMany({
      where: { requestId: id, status: 'CONFIRMED' },
      data: { status: 'CANCELLED' },
    })
  })
  res.json({ ok: true })
})

export default router