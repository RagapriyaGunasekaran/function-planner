import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../db.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { HttpError } from '../utils/httpError.js'
import { expireStale } from '../utils/requests.js'
import { startOfTodayUTC } from '../utils/dates.js'
import { ITEMS, quoteView, versionView } from '../utils/quotationView.js'

const router = Router()
router.use(requireAuth, requireRole('HOST'))

const parseId = (v) => {
  const n = Number(v)
  return Number.isInteger(n) && n > 0 ? n : null
}

// vendor details a family may see; the phone is released only after confirmation
const LISTING = {
  select: {
    id: true,
    name: true,
    category: true,
    city: true,
    area: true,
    imageUrl: true,
    vendor: { select: { phone: true } },
  },
}

const ownedBy = (hostId) => ({ request: { occasion: { hostId } } })

const reviseSchema = z.object({
  note: z.string().trim().min(3, 'Tell the vendor what to change').max(500, 'The note is too long'),
})
const declineSchema = z.object({
  note: z.string().trim().max(500, 'The note is too long').optional(),
})

// quotations of one function, ready for the side-by-side compare
router.get('/', async (req, res) => {
  const occasionId = Number(req.query.occasionId)
  if (!Number.isInteger(occasionId) || occasionId <= 0) return res.status(400).json({ error: 'Invalid function' })

  await expireStale()
  const requests = await prisma.serviceRequest.findMany({
    where: { occasionId, status: 'ACCEPTED', occasion: { hostId: req.user.id } },
    include: {
      listing: LISTING,
      quotations: {
        orderBy: { version: 'desc' },
        take: 1,
        include: { items: ITEMS, booking: { select: { status: true } } },
      },
    },
  })

  const quotations = []
  const awaiting = []
  for (const r of requests) {
    const q = r.quotations[0]
    const l = r.listing
    if (!q) {
      awaiting.push({
        requestId: r.id,
        listing: { id: l.id, name: l.name, category: l.category, city: l.city, area: l.area },
      })
      continue
    }
    const confirmed = q.booking?.status === 'CONFIRMED'
    quotations.push({
      ...quoteView(q),
      bookingStatus: q.booking?.status ?? null,
      listing: { id: l.id, name: l.name, category: l.category, city: l.city, area: l.area, imageUrl: l.imageUrl },
      vendorPhone: confirmed ? l.vendor.phone : null,
    })
  }
  res.json({ quotations, awaiting })
})

router.get('/:id', async (req, res) => {
  const id = parseId(req.params.id)
  if (!id) return res.status(404).json({ error: 'Quotation not found' })

  await expireStale()
  const q = await prisma.quotation.findFirst({
    where: { id, ...ownedBy(req.user.id) },
    include: {
      items: ITEMS,
      booking: { select: { id: true, status: true } },
      request: {
        include: {
          listing: LISTING,
          occasion: { select: { id: true, title: true, type: true, city: true, date: true, expectedGuests: true } },
          quotations: {
            orderBy: { version: 'asc' },
            select: { id: true, version: true, status: true, totalAmount: true, createdAt: true },
          },
        },
      },
    },
  })
  if (!q) return res.status(404).json({ error: 'Quotation not found' })

  const l = q.request.listing
  const confirmed = q.booking?.status === 'CONFIRMED'

  res.json({
    quotation: quoteView(q),
    vendor: { name: l.name, category: l.category, city: l.city, area: l.area },
    occasion: q.request.occasion,
    request: { id: q.request.id, status: q.request.status, note: q.request.note, vendorNote: q.request.vendorNote },
    versions: q.request.quotations.map(versionView),
    booking: q.booking,
    contact: confirmed ? { name: l.name, phone: l.vendor.phone } : null,
  })
})

// the important one: confirming a booking, all or nothing
router.patch('/:id/accept', async (req, res) => {
  const id = parseId(req.params.id)
  if (!id) return res.status(404).json({ error: 'Quotation not found' })

  const q = await prisma.quotation.findFirst({
    where: { id, ...ownedBy(req.user.id) },
    include: { request: { include: { listing: { select: { id: true, category: true } } } } },
  })
  if (!q) return res.status(404).json({ error: 'Quotation not found' })
  const r = q.request

  try {
    const booking = await prisma.$transaction(async (tx) => {
      // 1. only one accept can win, and only while the quotation is valid
      const won = await tx.quotation.updateMany({
        where: { id, status: 'SENT', validUntil: { gte: startOfTodayUTC() } },
        data: { status: 'ACCEPTED', respondedAt: new Date() },
      })
      if (won.count === 0) {
        throw new HttpError(409, 'This quotation is no longer open. It may have expired or been withdrawn.')
      }

      // 2. the request must still be active
      const open = await tx.serviceRequest.findFirst({ where: { id: r.id, status: 'ACCEPTED' }, select: { id: true } })
      if (!open) throw new HttpError(409, 'This request is no longer active')

      // 3. friendly messages first; the database indexes are the final guard against races
      const sameCategory = await tx.booking.findFirst({
        where: { occasionId: r.occasionId, category: r.listing.category, status: 'CONFIRMED' },
        select: { id: true },
      })
      if (sameCategory) throw new HttpError(409, 'You have already confirmed a vendor in this category')

      const taken = await tx.booking.findFirst({
        where: { listingId: r.listingId, date: r.date, status: 'CONFIRMED' },
        select: { id: true },
      })
      if (taken) throw new HttpError(409, 'This vendor was just booked for that date by another family')

      const blocked = await tx.unavailableDate.findUnique({
        where: { listingId_date: { listingId: r.listingId, date: r.date } },
      })
      if (blocked) throw new HttpError(409, 'The vendor is no longer available on this date')

      // 4. create the booking
      const created = await tx.booking.create({
        data: {
          requestId: r.id,
          quotationId: id,
          listingId: r.listingId,
          occasionId: r.occasionId,
          category: r.listing.category,
          date: r.date,
          totalAmount: q.totalAmount,
          advancePercent: q.advancePercent,
        },
      })

      // 5. close the family's other vendors in this category
      const others = await tx.serviceRequest.findMany({
        where: {
          occasionId: r.occasionId,
          id: { not: r.id },
          status: { in: ['PENDING', 'ACCEPTED'] },
          listing: { category: r.listing.category },
        },
        select: { id: true },
      })
      const otherIds = others.map((o) => o.id)
      if (otherIds.length) {
        await tx.serviceRequest.updateMany({
          where: { id: { in: otherIds } },
          data: { status: 'CANCELLED', systemNote: 'The family chose another vendor in this category' },
        })
        await tx.quotation.updateMany({
          where: { requestId: { in: otherIds }, status: { in: ['SENT', 'REVISION_REQUESTED'] } },
          data: { status: 'WITHDRAWN', systemNote: 'The family chose another vendor' },
        })
      }

      // 6. close other families waiting for this vendor on the same date
      const rivals = await tx.serviceRequest.findMany({
        where: {
          listingId: r.listingId,
          date: r.date,
          id: { not: r.id },
          status: { in: ['PENDING', 'ACCEPTED'] },
        },
        select: { id: true },
      })
      const rivalIds = rivals.map((o) => o.id)
      if (rivalIds.length) {
        await tx.serviceRequest.updateMany({
          where: { id: { in: rivalIds } },
          data: { status: 'DECLINED', systemNote: 'This date is no longer available' },
        })
        await tx.quotation.updateMany({
          where: { requestId: { in: rivalIds }, status: { in: ['SENT', 'REVISION_REQUESTED'] } },
          data: { status: 'WITHDRAWN', systemNote: 'The vendor was booked for this date' },
        })
      }

      return created
    })
    res.json({ booking: { id: booking.id, status: booking.status } })
  } catch (err) {
    // two simultaneous confirmations: the partial unique indexes stop the second one
    if (err.code === 'P2002') {
      return res.status(409).json({ error: 'This booking could not be confirmed because the date or category was just taken' })
    }
    throw err
  }
})

router.patch('/:id/revision', async (req, res) => {
  const id = parseId(req.params.id)
  if (!id) return res.status(404).json({ error: 'Quotation not found' })
  const parsed = reviseSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message })

  const result = await prisma.quotation.updateMany({
    where: { id, status: 'SENT', validUntil: { gte: startOfTodayUTC() }, ...ownedBy(req.user.id) },
    data: { status: 'REVISION_REQUESTED', hostNote: parsed.data.note, respondedAt: new Date() },
  })
  if (result.count === 0) {
    const exists = await prisma.quotation.findFirst({ where: { id, ...ownedBy(req.user.id) }, select: { id: true } })
    if (!exists) return res.status(404).json({ error: 'Quotation not found' })
    return res.status(409).json({ error: 'This quotation is no longer open' })
  }
  res.json({ ok: true })
})

router.patch('/:id/decline', async (req, res) => {
  const id = parseId(req.params.id)
  if (!id) return res.status(404).json({ error: 'Quotation not found' })
  const parsed = declineSchema.safeParse(req.body ?? {})
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message })

  const result = await prisma.quotation.updateMany({
    where: { id, status: 'SENT', ...ownedBy(req.user.id) },
    data: { status: 'DECLINED', hostNote: parsed.data.note || null, respondedAt: new Date() },
  })
  if (result.count === 0) {
    const exists = await prisma.quotation.findFirst({ where: { id, ...ownedBy(req.user.id) }, select: { id: true } })
    if (!exists) return res.status(404).json({ error: 'Quotation not found' })
    return res.status(409).json({ error: 'This quotation is no longer open' })
  }
  res.json({ ok: true })
})

export default router