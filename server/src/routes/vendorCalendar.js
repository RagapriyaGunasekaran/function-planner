import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../db.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { expireStale } from '../utils/requests.js'
import { parseDay, startOfTodayUTC } from '../utils/dates.js'

const router = Router()
router.use(requireAuth, requireRole('VENDOR'))

const monthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/)
const blockSchema = z.object({
  date: z.string(),
  reason: z.string().trim().max(100, 'The reason is too long').optional(),
})

const myListing = (vendorId) =>
  prisma.listing.findUnique({ where: { vendorId }, select: { id: true } })

router.get('/', async (req, res) => {
  const month = monthSchema.safeParse(req.query.month)
  if (!month.success) return res.status(400).json({ error: 'Invalid month' })

  const listing = await myListing(req.user.id)
  if (!listing) return res.json({ unavailable: [], requests: [], needsListing: true })

  const [y, m] = month.data.split('-').map(Number)
  const start = new Date(Date.UTC(y, m - 1, 1))
  const end = new Date(Date.UTC(y, m, 1))

  await expireStale()
  const [unavailable, requests] = await Promise.all([
    prisma.unavailableDate.findMany({
      where: { listingId: listing.id, date: { gte: start, lt: end } },
      orderBy: { date: 'asc' },
      select: { id: true, date: true, reason: true },
    }),
    prisma.serviceRequest.findMany({
      where: {
        listingId: listing.id,
        status: { in: ['PENDING', 'ACCEPTED'] },
        date: { gte: start, lt: end },
      },
      select: { id: true, date: true, status: true },
    }),
  ])
  res.json({ unavailable, requests })
})

router.post('/', async (req, res) => {
  const parsed = blockSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0].message })
  }
  const day = parseDay(parsed.data.date)
  if (!day) return res.status(400).json({ error: 'Enter a valid date' })
  if (day < startOfTodayUTC()) return res.status(400).json({ error: 'You cannot block a past date' })

  const listing = await myListing(req.user.id)
  if (!listing) return res.status(400).json({ error: 'Create your listing first' })

  try {
    const unavailable = await prisma.unavailableDate.create({
      data: { listingId: listing.id, date: day, reason: parsed.data.reason || null },
      select: { id: true, date: true, reason: true },
    })
    const affectedPending = await prisma.serviceRequest.count({
      where: { listingId: listing.id, date: day, status: 'PENDING' },
    })
    res.status(201).json({ unavailable, affectedPending })
  } catch (err) {
    if (err.code === 'P2002') return res.status(409).json({ error: 'This date is already blocked' })
    throw err
  }
})

router.delete('/:id', async (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id <= 0) return res.status(404).json({ error: 'Date not found' })

  const result = await prisma.unavailableDate.deleteMany({
    where: { id, listing: { vendorId: req.user.id } },
  })
  if (result.count === 0) return res.status(404).json({ error: 'Date not found' })
  res.status(204).end()
})

export default router