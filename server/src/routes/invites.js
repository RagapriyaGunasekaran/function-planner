import crypto from 'node:crypto'
import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../db.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { HttpError } from '../utils/httpError.js'
import { computeHeadcount } from '../utils/headcount.js'
import { familySchema } from './families.js'

const router = Router()
router.use(requireAuth, requireRole('HOST'))

const MAX_INVITES = 500
const REPLIES = ['PENDING', 'COMING', 'MAYBE', 'NOT_COMING']
const newToken = () => crypto.randomBytes(24).toString('base64url')

const parseId = (v) => {
  const n = Number(v)
  return Number.isInteger(n) && n > 0 ? n : null
}

const OCCASION = {
  id: true,
  title: true,
  type: true,
  date: true,
  city: true,
  expectedGuests: true,
  collectReplies: true,
  attendancePercent: true,
  headcountOverride: true,
}

const view = (i) => ({
  id: i.id,
  token: i.token,
  members: i.members,
  reply: i.reply,
  repliedBy: i.repliedBy,
  replyNote: i.replyNote,
  repliedAt: i.repliedAt,
  sentAt: i.sentAt,
  openedAt: i.openedAt,
  family: { id: i.family.id, name: i.family.name, phone: i.family.phone, relation: i.family.relation },
})

const createSchema = z
  .object({
    occasionId: z.coerce.number().int().positive(),
    familyIds: z.array(z.coerce.number().int().positive()).min(1, 'Choose at least one family').max(100, 'Add at most 100 at a time').optional(),
    family: familySchema.optional(),
  })
  .refine((d) => Boolean(d.familyIds) !== Boolean(d.family), {
    message: 'Choose families from your list, or enter a new one',
  })

const settingsSchema = z.object({
  occasionId: z.coerce.number().int().positive(),
  collectReplies: z.boolean().optional(),
  attendancePercent: z.coerce
    .number({ message: 'Enter a percentage' })
    .int('Use a whole percentage')
    .min(0, 'Percentage cannot be below 0')
    .max(100, 'Percentage cannot be above 100')
    .optional(),
  // null clears the override, so it comes first (a number schema would turn null into 0)
  headcountOverride: z.union([z.null(), z.coerce.number().int('Use a whole number').min(0, 'Cannot be negative').max(5000, 'Maximum 5000')]).optional(),
})

const patchSchema = z
  .object({
    members: z.coerce.number().int().min(1, 'At least 1 member').max(30, 'At most 30 members').optional(),
    sent: z.boolean().optional(),
    reply: z.enum(REPLIES).optional(),
    note: z.string().trim().max(200, 'The note is too long').optional(),
  })
  .refine((o) => Object.keys(o).length > 0, { message: 'Nothing to update' })

router.get('/', async (req, res) => {
  const occasionId = parseId(req.query.occasionId)
  if (!occasionId) return res.status(400).json({ error: 'Invalid function' })

  const occasion = await prisma.occasion.findFirst({
    where: { id: occasionId, hostId: req.user.id },
    select: OCCASION,
  })
  if (!occasion) return res.status(404).json({ error: 'Function not found' })

  const invites = await prisma.invite.findMany({
    where: { occasionId },
    orderBy: { family: { name: 'asc' } },
    include: { family: { select: { id: true, name: true, phone: true, relation: true } } },
  })
  res.json({ occasion, invites: invites.map(view), headcount: computeHeadcount(invites, occasion) })
})

// invite families from the address book, or create one and invite it
router.post('/', async (req, res) => {
  const parsed = createSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message })
  const { occasionId, familyIds, family } = parsed.data

  const result = await prisma.$transaction(async (tx) => {
    const occasion = await tx.occasion.findFirst({
      where: { id: occasionId, hostId: req.user.id },
      select: { id: true },
    })
    if (!occasion) throw new HttpError(404, 'Function not found')

    let families
    if (family) {
      try {
        const created = await tx.family.create({
          data: {
            hostId: req.user.id,
            name: family.name,
            phone: family.phone || null,
            relation: family.relation || null,
            members: family.members ?? 4,
          },
        })
        families = [created]
      } catch (err) {
        if (err.code === 'P2002') throw new HttpError(409, 'A family with this phone number is already in your list')
        throw err
      }
    } else {
      const unique = [...new Set(familyIds)]
      families = await tx.family.findMany({ where: { id: { in: unique }, hostId: req.user.id } })
      if (families.length !== unique.length) throw new HttpError(404, 'Some families were not found')
    }

    const existing = await tx.invite.count({ where: { occasionId } })
    if (existing + families.length > MAX_INVITES) {
      throw new HttpError(400, 'A function can have at most 500 invited families')
    }

    const rows = families.map((f) => ({ occasionId, familyId: f.id, token: newToken(), members: f.members }))
    const created = await tx.invite.createMany({ data: rows, skipDuplicates: true })
    return { added: created.count, skipped: rows.length - created.count }
  })

  res.status(201).json(result)
})

router.patch('/settings', async (req, res) => {
  const parsed = settingsSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message })
  const { occasionId, collectReplies, attendancePercent, headcountOverride } = parsed.data

  const data = {}
  if (collectReplies !== undefined) data.collectReplies = collectReplies
  if (attendancePercent !== undefined) data.attendancePercent = attendancePercent
  if (headcountOverride !== undefined) data.headcountOverride = headcountOverride
  if (Object.keys(data).length === 0) return res.status(400).json({ error: 'Nothing to update' })

  const own = await prisma.occasion.findFirst({
    where: { id: occasionId, hostId: req.user.id },
    select: { id: true },
  })
  if (!own) return res.status(404).json({ error: 'Function not found' })

  const occasion = await prisma.occasion.update({ where: { id: occasionId }, data, select: OCCASION })
  res.json({ occasion })
})

router.patch('/:id', async (req, res) => {
  const id = parseId(req.params.id)
  const parsed = patchSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message })
  const { members, sent, reply, note } = parsed.data

  const existing = id && (await prisma.invite.findFirst({ where: { id, occasion: { hostId: req.user.id } } }))
  if (!existing) return res.status(404).json({ error: 'Invitation not found' })

  const data = {}
  if (members !== undefined) data.members = members
  if (sent !== undefined) data.sentAt = sent ? (existing.sentAt ?? new Date()) : null
  if (reply !== undefined) {
    if (reply === 'PENDING') {
      Object.assign(data, { reply: 'PENDING', repliedBy: null, repliedAt: null, replyNote: null })
    } else {
      // the host recording a reply from a phone call
      Object.assign(data, { reply, repliedBy: 'HOST', repliedAt: new Date(), replyNote: note || null })
    }
  }

  await prisma.invite.update({ where: { id }, data })
  res.json({ ok: true })
})

// a new link, if the old one was shared by mistake: the old link stops working
router.post('/:id/regenerate', async (req, res) => {
  const id = parseId(req.params.id)
  const token = newToken()
  const result = id
    ? await prisma.invite.updateMany({
        where: { id, occasion: { hostId: req.user.id } },
        data: { token, openedAt: null },
      })
    : { count: 0 }
  if (result.count === 0) return res.status(404).json({ error: 'Invitation not found' })
  res.json({ token })
})

router.delete('/:id', async (req, res) => {
  const id = parseId(req.params.id)
  const result = id
    ? await prisma.invite.deleteMany({ where: { id, occasion: { hostId: req.user.id } } })
    : { count: 0 }
  if (result.count === 0) return res.status(404).json({ error: 'Invitation not found' })
  res.status(204).end()
})

export default router