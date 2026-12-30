import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../db.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { CATEGORIES, UNIT_FOR } from '../utils/categories.js'

const router = Router()
router.use(requireAuth, requireRole('VENDOR'))

const listingSchema = z
  .object({
    category: z.enum(CATEGORIES, { message: 'Choose a category' }),
    name: z.string().trim().min(2, 'Name is too short').max(80, 'Name is too long'),
    city: z.string().trim().min(2, 'Enter the city').max(60, 'City name is too long'),
    area: z.string().trim().max(60, 'Area is too long').optional(),
    description: z
      .string()
      .trim()
      .min(10, 'Describe your service in at least 10 characters')
      .max(1000, 'Description is too long'),
    priceFrom: z.coerce
      .number({ message: 'Enter a price' })
      .int('Price must be a whole number')
      .min(1, 'Enter a price')
      .max(10_000_000, 'Price is too high'),
    capacity: z.coerce
      .number()
      .int()
      .min(10, 'Capacity must be at least 10')
      .max(10000, 'Capacity is too high')
      .optional(),
    imageUrl: z
      .string()
      .trim()
      .max(300, 'Image link is too long')
      .refine(
        (u) => !u.includes('..') && (/^https:\/\/\S+$/.test(u) || /^\/images\/[\w\-./]+$/.test(u)),
        'Image link must start with https:// (or /images/ for photos in this app)'
      )
      .optional(),
    isActive: z.boolean().optional(),
  })
  .refine((d) => d.category !== 'HALL' || d.capacity !== undefined, {
    message: 'Enter the hall capacity',
    path: ['capacity'],
  })

router.get('/', async (req, res) => {
  const listing = await prisma.listing.findUnique({ where: { vendorId: req.user.id } })
  res.json({ listing })
})

// creates the listing the first time, updates it afterwards
router.put('/', async (req, res) => {
  const parsed = listingSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0].message })
  }
  const { category, capacity, area, imageUrl, isActive, ...rest } = parsed.data

  const data = {
    ...rest,
    category,
    area: area || null,
    imageUrl: imageUrl || null,
    capacity: category === 'HALL' ? capacity : null,
    priceUnit: UNIT_FOR[category],
    ...(isActive !== undefined && { isActive }),
  }

  const listing = await prisma.listing.upsert({
    where: { vendorId: req.user.id },
    create: { ...data, vendorId: req.user.id },
    update: data,
  })
  res.json({ listing })
})

export default router