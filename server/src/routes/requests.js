import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../db.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { expireStale } from '../utils/requests.js'
import { startOfTodayUTC } from '../utils/dates.js'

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
  const requests = await prisma.serviceRequest.findMany({
    where: { occasion: { hostId: req.user.id }, ...(occasionId && { occasionId }) },
    orderBy: { createdAt: 'desc' },
    include: {
      listing: LISTING_VIEW,
      occasion: { select: { id: true, title: true, type: true, date: true, city: true } },
    },
  })
  res.json({ requests })
})

router.patch('/:id/cancel', async (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id <= 0) return res.status(404).json({ error: 'Request not found' })

  const result = await prisma.serviceRequest.updateMany({
    where: { id, occasion: { hostId: req.user.id }, status: { in: ACTIVE } },
    data: { status: 'CANCELLED' },
  })
  if (result.count === 0) {
    const exists = await prisma.serviceRequest.findFirst({
      where: { id, occasion: { hostId: req.user.id } },
      select: { id: true },
    })
    if (!exists) return res.status(404).json({ error: 'Request not found' })
    return res.status(409).json({ error: 'This request can no longer be cancelled' })
  }
  res.json({ ok: true })
})

export default router