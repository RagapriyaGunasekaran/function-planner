import { Router } from 'express'
import { prisma } from '../db.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { HttpError } from '../utils/httpError.js'
import { expireStale } from '../utils/requests.js'
import { parseDay, startOfTodayUTC } from '../utils/dates.js'
import { computeTotals, quotationSchema, quoteNumber } from '../utils/quotation.js'
import { ITEMS, quoteView, versionView } from '../utils/quotationView.js'

const router = Router()
router.use(requireAuth, requireRole('VENDOR'))

const parseId = (v) => {
  const n = Number(v)
  return Number.isInteger(n) && n > 0 ? n : null
}

const myListing = (vendorId) =>
  prisma.listing.findUnique({
    where: { vendorId },
    select: { id: true, name: true, category: true, priceFrom: true, priceUnit: true, city: true, area: true },
  })

// returns the reason a quotation cannot be sent right now, or null
async function quoteBlocker(db, listingId, request, latest) {
  if (request.status !== 'ACCEPTED') return 'You can send a quotation only for a request you have accepted'
  if (request.date < startOfTodayUTC()) return 'The date of this function has passed'
  if (latest?.status === 'SENT') return 'A quotation is already with the family. Withdraw it first to send a new one.'
  if (latest?.status === 'ACCEPTED') return 'The family has already accepted your quotation'
  if (latest?.status === 'DECLINED') return 'The family declined your quotation'

  const [blocked, booked, held] = await Promise.all([
    db.unavailableDate.findUnique({ where: { listingId_date: { listingId, date: request.date } } }),
    db.booking.findFirst({ where: { listingId, date: request.date, status: 'CONFIRMED' }, select: { id: true } }),
    db.quotation.findFirst({
      where: {
        status: 'SENT',
        validUntil: { gte: startOfTodayUTC() },
        request: { listingId, date: request.date, id: { not: request.id } },
      },
      select: { id: true },
    }),
  ])
  if (blocked) return 'You marked this date as unavailable. Unblock it in your calendar first.'
  if (booked) return 'You already have a confirmed booking on this date.'
  if (held) {
    return 'You already have an open quotation for another family on this date. Wait for it to expire or withdraw it.'
  }
  return null
}

// everything the quotation builder needs
router.get('/requests/:id/builder', async (req, res) => {
  const id = parseId(req.params.id)
  const listing = await myListing(req.user.id)
  if (!id || !listing) return res.status(404).json({ error: 'Request not found' })

  await expireStale()
  const request = await prisma.serviceRequest.findFirst({
    where: { id, listingId: listing.id },
    include: {
      occasion: { select: { type: true, city: true } },
      quotations: { orderBy: { version: 'desc' }, take: 1, include: { items: ITEMS } },
    },
  })
  if (!request) return res.status(404).json({ error: 'Request not found' })

  const latest = request.quotations[0] ?? null
  const blocker = await quoteBlocker(prisma, listing.id, request, latest)

  res.json({
    request: {
      id: request.id,
      status: request.status,
      date: request.date,
      guests: request.guests,
      note: request.note,
      type: request.occasion.type,
      city: request.occasion.city,
    },
    listing: {
      name: listing.name,
      category: listing.category,
      priceFrom: listing.priceFrom,
      priceUnit: listing.priceUnit,
      city: listing.city,
      area: listing.area,
    },
    latest: latest ? quoteView(latest) : null,
    blocker,
  })
})

// send a quotation, or a new version of one
router.post('/requests/:id/quotation', async (req, res) => {
  const id = parseId(req.params.id)
  if (!id) return res.status(404).json({ error: 'Request not found' })

  const parsed = quotationSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message })
  const data = parsed.data

  const { lines, total } = computeTotals(data.items, data.discount)
  const day = parseDay(data.validUntil)
  if (!day) return res.status(400).json({ error: 'Enter a valid date' })
  if (day < startOfTodayUTC()) return res.status(400).json({ error: 'The validity date cannot be in the past' })

  await expireStale()

  const quotation = await prisma.$transaction(async (tx) => {
    const listing = await tx.listing.findUnique({ where: { vendorId: req.user.id }, select: { id: true } })
    if (!listing) throw new HttpError(404, 'Request not found')

    const request = await tx.serviceRequest.findFirst({
      where: { id, listingId: listing.id },
      include: { quotations: { orderBy: { version: 'desc' }, take: 1 } },
    })
    if (!request) throw new HttpError(404, 'Request not found')

    const latest = request.quotations[0] ?? null
    const blocker = await quoteBlocker(tx, listing.id, request, latest)
    if (blocker) throw new HttpError(409, blocker)
    if (day > request.date) throw new HttpError(400, 'A quotation cannot be valid beyond the function date')

    // the number is given once per request, from a counter updated atomically
    let number = latest?.number
    if (!number) {
      const { quoteSeq } = await tx.listing.update({
        where: { id: listing.id },
        data: { quoteSeq: { increment: 1 } },
        select: { quoteSeq: true },
      })
      number = quoteNumber(quoteSeq)
    }

    return tx.quotation.create({
      data: {
        requestId: id,
        number,
        version: (latest?.version ?? 0) + 1,
        validUntil: day,
        guests: request.guests,
        discount: data.discount,
        totalAmount: total,
        advancePercent: data.advancePercent,
        terms: data.terms || null,
        message: data.message || null,
        items: { create: lines },
      },
      include: { items: ITEMS },
    })
  })

  res.status(201).json({ quotation: quoteView(quotation) })
})

// the latest quotation of each request
router.get('/quotations', async (req, res) => {
  const listing = await myListing(req.user.id)
  if (!listing) return res.json({ quotations: [], needsListing: true })

  await expireStale()
  const requests = await prisma.serviceRequest.findMany({
    where: { listingId: listing.id, quotations: { some: {} } },
    include: {
      occasion: { select: { type: true, city: true } },
      quotations: { orderBy: { version: 'desc' }, take: 1, include: { items: ITEMS } },
    },
  })

  const quotations = requests
    .map((r) => ({
      ...quoteView(r.quotations[0]),
      requestStatus: r.status,
      request: { id: r.id, date: r.date, guests: r.guests, type: r.occasion.type, city: r.occasion.city },
    }))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))

  res.json({ quotations })
})

router.get('/quotations/:id', async (req, res) => {
  const id = parseId(req.params.id)
  const listing = await myListing(req.user.id)
  if (!id || !listing) return res.status(404).json({ error: 'Quotation not found' })

  await expireStale()
  const q = await prisma.quotation.findFirst({
    where: { id, request: { listingId: listing.id } },
    include: {
      items: ITEMS,
      booking: { select: { id: true, status: true } },
      request: {
        include: {
          occasion: {
            select: { title: true, type: true, city: true, host: { select: { name: true, phone: true } } },
          },
          quotations: {
            orderBy: { version: 'asc' },
            select: { id: true, version: true, status: true, totalAmount: true, createdAt: true },
          },
        },
      },
    },
  })
  if (!q) return res.status(404).json({ error: 'Quotation not found' })

  const confirmed = q.booking?.status === 'CONFIRMED'
  const versions = q.request.quotations
  const isLatest = versions[versions.length - 1].id === q.id

  res.json({
    quotation: quoteView(q),
    vendor: { name: listing.name, category: listing.category, city: listing.city, area: listing.area },
    // the family's title and contact are shared only once the booking is confirmed
    occasion: {
      title: confirmed ? q.request.occasion.title : null,
      type: q.request.occasion.type,
      city: q.request.occasion.city,
      date: q.request.date,
      expectedGuests: q.request.guests,
    },
    request: { id: q.request.id, status: q.request.status, note: q.request.note, vendorNote: q.request.vendorNote },
    versions: versions.map(versionView),
    booking: q.booking,
    contact: confirmed ? { name: q.request.occasion.host.name, phone: q.request.occasion.host.phone } : null,
    canRevise:
      isLatest && ['REVISION_REQUESTED', 'EXPIRED', 'WITHDRAWN'].includes(q.status) && q.request.status === 'ACCEPTED',
  })
})

// taking a quotation back releases the date hold
router.patch('/quotations/:id/withdraw', async (req, res) => {
  const id = parseId(req.params.id)
  if (!id) return res.status(404).json({ error: 'Quotation not found' })

  const result = await prisma.quotation.updateMany({
    where: { id, status: 'SENT', request: { listing: { vendorId: req.user.id } } },
    data: { status: 'WITHDRAWN', systemNote: 'Withdrawn by the vendor' },
  })
  if (result.count === 0) {
    const exists = await prisma.quotation.findFirst({
      where: { id, request: { listing: { vendorId: req.user.id } } },
      select: { id: true },
    })
    if (!exists) return res.status(404).json({ error: 'Quotation not found' })
    return res.status(409).json({ error: 'This quotation can no longer be withdrawn' })
  }
  res.json({ ok: true })
})

export default router