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

  // availability for the function date: a vendor is free unless they blocked it
  const blocked = await prisma.unavailableDate.findMany({
    where: { date: day, listingId: { in: listings.map((l) => l.id) } },
    select: { listingId: true },
  })
  const blockedIds = new Set(blocked.map((b) => b.listingId))
  res.json({ listings: listings.map((l) => ({ ...l, available: !blockedIds.has(l.id) })) })
})

router.get('/:id', async (req, res) => {
  const id = Number(req.params.id)
  const listing =
    Number.isInteger(id) &&
    (await prisma.listing.findFirst({ where: { id, isActive: true }, select: PUBLIC_FIELDS }))
  if (!listing) return res.status(404).json({ error: 'Listing not found' })
  res.json({ listing })
})

export default router