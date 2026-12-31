import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../db.js'
import { requireAuth, requireRole } from '../middleware/auth.js'

const router = Router()

// every route here needs a logged-in host
router.use(requireAuth, requireRole('HOST'))

const TYPES = [
  'MARRIAGE',
  'VALAIKAAPPU',
  'EAR_PIERCING',
  'PUBERTY',
  'NAMING',
  'HOUSEWARMING',
  'BIRTHDAY',
  'OTHER',
]

function startOfToday() {
  const d = new Date()
  d.setUTCHours(0, 0, 0, 0)
  return d
}

const occasionSchema = z.object({
  title: z.string().trim().min(2, 'Title is too short').max(100, 'Title is too long'),
  type: z.enum(TYPES, { message: 'Choose a function type' }),
  date: z.coerce
    .date({ message: 'Enter a valid date' })
    .refine((d) => d >= startOfToday(), { message: 'The date cannot be in the past' }),
  city: z.string().trim().min(2, 'Enter the city').max(60, 'City name is too long'),
  expectedGuests: z.coerce
    .number({ message: 'Enter the number of guests' })
    .int('Guests must be a whole number')
    .min(1, 'At least 1 guest')
    .max(5000, 'Maximum 5000 guests'),
})

const updateSchema = occasionSchema
  .partial()
  .refine((o) => Object.keys(o).length > 0, { message: 'Nothing to update' })

function parseId(req) {
  const id = Number(req.params.id)
  return Number.isInteger(id) && id > 0 ? id : null
}

// the host's own function, or null
function findOwn(id, hostId) {
  return prisma.occasion.findFirst({ where: { id, hostId } })
}

const recordedPayments = (occasionId, confirmedOnly = false) =>
  prisma.payment.count({
    where: {
      status: 'RECORDED',
      invoice: { booking: { occasionId, ...(confirmedOnly && { status: 'CONFIRMED' }) } },
    },
  })

router.get('/', async (req, res) => {
  const occasions = await prisma.occasion.findMany({
    where: { hostId: req.user.id },
    orderBy: { date: 'asc' },
  })
  res.json({ occasions })
})

router.post('/', async (req, res) => {
  const parsed = occasionSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0].message })
  }
  const occasion = await prisma.occasion.create({
    data: { ...parsed.data, hostId: req.user.id },
  })
  res.status(201).json({ occasion })
})

router.get('/:id', async (req, res) => {
  const id = parseId(req)
  const occasion = id && (await findOwn(id, req.user.id))
  if (!occasion) return res.status(404).json({ error: 'Function not found' })
  res.json({ occasion })
})

router.patch('/:id', async (req, res) => {
  const id = parseId(req)
  const existing = id && (await findOwn(id, req.user.id))
  if (!existing) return res.status(404).json({ error: 'Function not found' })

  const parsed = updateSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0].message })
  }

  const dateChanged =
    parsed.data.date !== undefined && parsed.data.date.getTime() !== existing.date.getTime()

  // after money has changed hands, the vendors must agree to any change
  if (dateChanged && (await recordedPayments(id, true)) > 0) {
    return res.status(409).json({
      error: 'Payments are already recorded for this function, so the date cannot be changed here. Settle it with the vendors first.',
    })
  }

  // vendors replied for the old date, so those requests are closed with the change
  const result = await prisma.$transaction(async (tx) => {
    const occasion = await tx.occasion.update({ where: { id }, data: parsed.data })
    let cancelled = 0
    if (dateChanged) {
      const affected = await tx.serviceRequest.findMany({
        where: { occasionId: id, status: { in: ['PENDING', 'ACCEPTED'] } },
        select: { id: true },
      })
      const ids = affected.map((a) => a.id)
      cancelled = ids.length
      if (ids.length) {
        await tx.serviceRequest.updateMany({
          where: { id: { in: ids } },
          data: { status: 'CANCELLED', systemNote: 'The function date was changed' },
        })
        await tx.quotation.updateMany({
          where: { requestId: { in: ids }, status: { in: ['SENT', 'REVISION_REQUESTED'] } },
          data: { status: 'WITHDRAWN', systemNote: 'The function date was changed' },
        })
        await tx.invoice.updateMany({
          where: { status: 'ISSUED', booking: { requestId: { in: ids }, status: 'CONFIRMED' } },
          data: { status: 'CANCELLED' },
        })
        await tx.booking.updateMany({
          where: { requestId: { in: ids }, status: 'CONFIRMED' },
          data: { status: 'CANCELLED' },
        })
      }
    }
    return { occasion, cancelled }
  })

  res.json({ occasion: result.occasion, cancelledRequests: result.cancelled })
})

router.delete('/:id', async (req, res) => {
  const id = parseId(req)
  const existing = id && (await findOwn(id, req.user.id))
  if (!existing) return res.status(404).json({ error: 'Function not found' })

  if ((await recordedPayments(id)) > 0) {
    return res.status(409).json({ error: 'This function has recorded payments, so it cannot be deleted' })
  }

  await prisma.occasion.delete({ where: { id } })
  res.status(204).end()
})

export default router