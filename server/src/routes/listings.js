import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../db.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { CATEGORIES } from '../utils/categories.js'
import { parseDay } from '../utils/dates.js'

const router = Router()
router.use(requireAuth, requireRole('HOST', 'ADMIN'))

// only these fields are shared with hosts: no vendor email, phone or account details
const PUBLIC_FIELDS = {
  id: true,
  category: true,
  name: true,
  city: true,
  area: true,
  description: true,
  priceFrom: true,
  priceUnit: true,
  capacity: true,
  imageUrl: true,
}

const querySchema = z.object({
  category: z.enum(CATEGORIES).optional(),
  city: z.string().trim().max(60).optional(),
  maxPrice: z.coerce.number().int().positive().optional(),
  minCapacity: z.coerce.number().int().positive().optional(),
  date: z.string().optional(),
})

router.get('/', async (req, res) => {
  const parsed = querySchema.safeParse(req.query)
  if (!parsed.success) return res.status(400).json({ error: 'Invalid filter' })
  const { category, city, maxPrice, minCapacity, date } = parsed.data

  const day = date ? parseDay(date) : null
  if (date && !day) return res.status(400).json({ error: 'Invalid date' })

  const listings = await prisma.listing.findMany({
    where: {
      isActive: true,
      ...(category && { category }),
      ...(city && { city: { contains: city, mode: 'insensitive' } }),
      ...(maxPrice && { priceFrom: { lte: maxPrice } }),
      ...(minCapacity && { capacity: { gte: minCapacity } }),
    },
    orderBy: { priceFrom: 'asc' },
    select: PUBLIC_FIELDS,
  })

  if (!day) return res.json({ listings })

    // availability for the function date: free unless blocked or already booked
  const ids = listings.map((l) => l.id)
  const [blocked, booked] = await Promise.all([
    prisma.unavailableDate.findMany({ where: { date: day, listingId: { in: ids } }, select: { listingId: true } }),
    prisma.booking.findMany({
      where: { date: day, status: 'CONFIRMED', listingId: { in: ids } },
      select: { listingId: true },
    }),
  ])
  const unavailable = new Set([...blocked, ...booked].map((b) => b.listingId))
  res.json({ listings: listings.map((l) => ({ ...l, available: !unavailable.has(l.id) })) })
})

export default router