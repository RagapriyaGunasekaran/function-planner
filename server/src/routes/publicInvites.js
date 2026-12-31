import { Router } from 'express'
import { z } from 'zod'
import { rateLimit } from 'express-rate-limit'
import { prisma } from '../db.js'
import { startOfTodayUTC } from '../utils/dates.js'

const router = Router()

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please try again later.' },
})
router.use(limiter)
router.use((req, res, next) => {
  res.set('Cache-Control', 'no-store')
  next()
})

const tokenOk = (t) => /^[A-Za-z0-9_-]{20,64}$/.test(t)
const NOT_FOUND = { error: 'This invitation link is not valid' }

const replySchema = z.object({
  reply: z.enum(['COMING', 'MAYBE', 'NOT_COMING'], { message: 'Choose a reply' }),
  note: z.string().trim().max(200, 'The note is too long').optional(),
})

const WITH = {
  family: { select: { name: true } },
  occasion: {
    select: {
      title: true,
      type: true,
      date: true,
      city: true,
      collectReplies: true,
      host: { select: { name: true } },
    },
  },
}

// only what this one family needs: nothing about other guests, money, or contact details
const view = (i) => ({
  familyName: i.family.name,
  hostName: i.occasion.host.name,
  title: i.occasion.title,
  type: i.occasion.type,
  date: i.occasion.date,
  city: i.occasion.city,
  collectReplies: i.occasion.collectReplies,
  closed: i.occasion.date < startOfTodayUTC(),
  reply: i.reply,
  replyNote: i.replyNote,
  repliedAt: i.repliedAt,
})

router.get('/:token', async (req, res) => {
  if (!tokenOk(req.params.token)) return res.status(404).json(NOT_FOUND)

  const invite = await prisma.invite.findUnique({ where: { token: req.params.token }, include: WITH })
  if (!invite) return res.status(404).json(NOT_FOUND)

  // remember the first time the link was opened
  if (!invite.openedAt) {
    await prisma.invite.updateMany({ where: { id: invite.id, openedAt: null }, data: { openedAt: new Date() } })
  }
  res.json({ invitation: view(invite) })
})

router.patch('/:token/reply', async (req, res) => {
  if (!tokenOk(req.params.token)) return res.status(404).json(NOT_FOUND)

  const parsed = replySchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message })

  const invite = await prisma.invite.findUnique({ where: { token: req.params.token }, include: WITH })
  if (!invite) return res.status(404).json(NOT_FOUND)
  if (!invite.occasion.collectReplies) {
    return res.status(409).json({ error: 'The host is not collecting replies online for this function' })
  }
  if (invite.occasion.date < startOfTodayUTC()) {
    return res.status(409).json({ error: 'This function has already taken place' })
  }

  const updated = await prisma.invite.update({
    where: { id: invite.id },
    data: {
      reply: parsed.data.reply,
      repliedBy: 'GUEST',
      repliedAt: new Date(),
      replyNote: parsed.data.note || null,
      openedAt: invite.openedAt ?? new Date(),
    },
    include: WITH,
  })
  res.json({ invitation: view(updated) })
})

export default router