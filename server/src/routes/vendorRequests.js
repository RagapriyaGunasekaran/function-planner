import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../db.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { expireStale } from '../utils/requests.js'

const router = Router()
router.use(requireAuth, requireRole('VENDOR'))

const respondSchema = z.object({
  action: z.enum(['ACCEPT', 'DECLINE'], { message: 'Choose accept or decline' }),
  note: z.string().trim().max(500, 'The message is too long').optional(),
})

const myListing = (vendorId) =>
  prisma.listing.findUnique({ where: { vendorId }, select: { id: true } })

router.get('/', async (req, res) => {
  const listing = await myListing(req.user.id)
  if (!listing) return res.json({ requests: [], needsListing: true })

  await expireStale()
  const rows = await prisma.serviceRequest.findMany({
    where: { listingId: listing.id },
    orderBy: { createdAt: 'desc' },
    include: {
      occasion: {
        select: { title: true, type: true, city: true, host: { select: { name: true, phone: true } } },
      },
            quotations: {
        orderBy: { version: 'desc' },
        take: 1,
        select: { id: true, number: true, version: true, status: true, totalAmount: true, validUntil: true },
      },
      booking: { select: { id: true, status: true } },
    },
  })

  // the family's identity is shared only after the vendor accepts
  const requests = rows.map(({ occasion, ...r }) => {
    const accepted = r.status === 'ACCEPTED'
    return {
      ...r,
      occasion: { type: occasion.type, city: occasion.city },
      title: accepted ? occasion.title : null,
      host: accepted ? { name: occasion.host.name, phone: occasion.host.phone } : null,
    }
  })
  res.json({ requests })
})

router.patch('/:id/respond', async (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id <= 0) return res.status(404).json({ error: 'Request not found' })

  const parsed = respondSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0].message })
  }
  const { action, note } = parsed.data

  const listing = await myListing(req.user.id)
  if (!listing) return res.status(404).json({ error: 'Request not found' })

  const request = await prisma.serviceRequest.findFirst({ where: { id, listingId: listing.id } })
  if (!request) return res.status(404).json({ error: 'Request not found' })

  await expireStale()
  const fresh = await prisma.serviceRequest.findUnique({ where: { id } })
  if (fresh.status === 'EXPIRED') return res.status(409).json({ error: 'This request has expired' })
  if (fresh.status !== 'PENDING') {
    return res.status(409).json({ error: 'This request has already been answered or closed' })
  }

  if (action === 'ACCEPT') {
    const blocked = await prisma.unavailableDate.findUnique({
      where: { listingId_date: { listingId: listing.id, date: request.date } },
    })
    if (blocked) {
      return res.status(409).json({
        error: 'You marked this date as unavailable. Unblock it in your calendar, or decline.',
      })
    }
    const booked = await prisma.booking.findFirst({
      where: { listingId: listing.id, date: request.date, status: 'CONFIRMED' },
      select: { id: true },
    })
    if (booked) {
      return res.status(409).json({ error: 'You already have a confirmed booking on this date. Decline this request.' })
    }
  }

  // only one response can win, even with two clicks or two tabs
  const result = await prisma.serviceRequest.updateMany({
    where: { id, listingId: listing.id, status: 'PENDING', expiresAt: { gt: new Date() } },
    data: {
      status: action === 'ACCEPT' ? 'ACCEPTED' : 'DECLINED',
      vendorNote: note || null,
      respondedAt: new Date(),
    },
  })
  if (result.count === 0) {
    return res.status(409).json({ error: 'This request was just updated. Refresh and try again.' })
  }
  res.json({ status: action === 'ACCEPT' ? 'ACCEPTED' : 'DECLINED' })
})

export default router