import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../db.js'
import { requireAuth, requireRole } from '../middleware/auth.js'

const router = Router()
router.use(requireAuth, requireRole('HOST'))

const MAX_FAMILIES = 1000

export const familySchema = z.object({
  name: z.string().trim().min(2, 'Enter the family name').max(80, 'The name is too long'),
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, 'Enter a 10-digit mobile number')
    .or(z.literal(''))
    .optional(),
  relation: z.string().trim().max(40, 'The relation is too long').optional(),
  members: z.coerce
    .number({ message: 'Enter the number of members' })
    .int('Members must be a whole number')
    .min(1, 'At least 1 member')
    .max(30, 'At most 30 members')
    .optional(),
})

const updateSchema = familySchema
  .partial()
  .refine((o) => Object.keys(o).length > 0, { message: 'Nothing to update' })

const parseId = (v) => {
  const n = Number(v)
  return Number.isInteger(n) && n > 0 ? n : null
}

const view = (f) => ({
  id: f.id,
  name: f.name,
  phone: f.phone,
  relation: f.relation,
  members: f.members,
  invites: f._count?.invites ?? 0,
})

router.get('/', async (req, res) => {
  const families = await prisma.family.findMany({
    where: { hostId: req.user.id },
    orderBy: { name: 'asc' },
    include: { _count: { select: { invites: true } } },
  })
  res.json({ families: families.map(view) })
})

router.post('/', async (req, res) => {
  const parsed = familySchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message })
  const { name, phone, relation, members } = parsed.data

  const count = await prisma.family.count({ where: { hostId: req.user.id } })
  if (count >= MAX_FAMILIES) return res.status(400).json({ error: 'You have reached the limit of 1000 families' })

  try {
    const family = await prisma.family.create({
      data: { hostId: req.user.id, name, phone: phone || null, relation: relation || null, members: members ?? 4 },
    })
    res.status(201).json({ family: view(family) })
  } catch (err) {
    if (err.code === 'P2002') {
      return res.status(409).json({ error: 'A family with this phone number is already in your list' })
    }
    throw err
  }
})

router.patch('/:id', async (req, res) => {
  const id = parseId(req.params.id)
  const parsed = updateSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message })

  const own = id && (await prisma.family.findFirst({ where: { id, hostId: req.user.id }, select: { id: true } }))
  if (!own) return res.status(404).json({ error: 'Family not found' })

  const { phone, relation, ...rest } = parsed.data
  const data = { ...rest }
  if (phone !== undefined) data.phone = phone || null
  if (relation !== undefined) data.relation = relation || null

  try {
    const family = await prisma.family.update({
      where: { id },
      data,
      include: { _count: { select: { invites: true } } },
    })
    res.json({ family: view(family) })
  } catch (err) {
    if (err.code === 'P2002') {
      return res.status(409).json({ error: 'Another family in your list has this phone number' })
    }
    throw err
  }
})

router.delete('/:id', async (req, res) => {
  const id = parseId(req.params.id)
  const own = id && (await prisma.family.findFirst({ where: { id, hostId: req.user.id }, select: { id: true } }))
  if (!own) return res.status(404).json({ error: 'Family not found' })

  try {
    await prisma.family.delete({ where: { id } })
    res.status(204).end()
  } catch (err) {
    // the database refuses to delete a family that is still invited somewhere
    if (err.code === 'P2003') {
      return res.status(409).json({ error: 'This family is invited to a function. Remove them from the guest list first.' })
    }
    throw err
  }
})

export default router