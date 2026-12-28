import 'dotenv/config'
import bcrypt from 'bcryptjs'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

const password = process.env.SEED_PASSWORD
if (!password || password.length < 8) {
  console.error('Set SEED_PASSWORD (at least 8 characters) in server/.env')
  process.exit(1)
}

const demo = [
  { email: 'demo.vendor1@example.com', name: 'Demo Vendor 1', listing: { category: 'HALL', name: 'Sample Mandapam (demo)', city: 'Coimbatore', area: 'RS Puram', description: 'Demo listing. AC hall with stage, dining area and parking.', priceFrom: 38000, priceUnit: 'PER_EVENT', capacity: 400, imageUrl: '/images/venues/valli.jpg' } },
  { email: 'demo.vendor2@example.com', name: 'Demo Vendor 2', listing: { category: 'HALL', name: 'Sample Garden Hall (demo)', city: 'Tiruppur', area: 'Avinashi Road', description: 'Demo listing. Open garden hall for medium-sized functions.', priceFrom: 24000, priceUnit: 'PER_EVENT', capacity: 250, imageUrl: '/images/venues/pushpa.jpg' } },
  { email: 'demo.vendor3@example.com', name: 'Demo Vendor 3', listing: { category: 'DECORATION', name: 'Sample Decorators (demo)', city: 'Coimbatore', area: 'Gandhipuram', description: 'Demo listing. Stage decoration with fresh flowers and lighting.', priceFrom: 25000, priceUnit: 'PER_EVENT', imageUrl: '/images/decor/stage-classic.jpg' } },
  { email: 'demo.vendor4@example.com', name: 'Demo Vendor 4', listing: { category: 'CATERING', name: 'Sample Caterers (demo)', city: 'Coimbatore', area: 'Peelamedu', description: 'Demo listing. Traditional vegetarian meals served on banana leaf.', priceFrom: 180, priceUnit: 'PER_PLATE', imageUrl: '/images/home/food.jpg' } },
  { email: 'demo.vendor5@example.com', name: 'Demo Vendor 5', listing: { category: 'CATERING', name: 'Sample Kitchen (demo)', city: 'Tiruppur', area: 'Kumaran Road', description: 'Demo listing. Vegetarian and non-vegetarian menus for large gatherings.', priceFrom: 250, priceUnit: 'PER_PLATE', imageUrl: '/images/home/food.jpg' } },
  { email: 'demo.vendor6@example.com', name: 'Demo Vendor 6', listing: { category: 'PRIEST', name: 'Sample Priest Services (demo)', city: 'Coimbatore', area: 'Saibaba Colony', description: 'Demo listing. Pooja and ceremony services for family functions.', priceFrom: 8000, priceUnit: 'PER_EVENT', imageUrl: '/images/services/priest.jpg' } },
  { email: 'demo.vendor7@example.com', name: 'Demo Vendor 7', listing: { category: 'PHOTOGRAPHY', name: 'Sample Studio (demo)', city: 'Coimbatore', area: 'Race Course', description: 'Demo listing. Photo and video coverage for the whole day.', priceFrom: 35000, priceUnit: 'PER_EVENT', imageUrl: '/images/services/photo.jpg' } },
  { email: 'demo.vendor8@example.com', name: 'Demo Vendor 8', listing: { category: 'MUSIC', name: 'Sample Mangala Isai (demo)', city: 'Tiruppur', area: 'Palladam Road', description: 'Demo listing. Nadaswaram and thavil group.', priceFrom: 15000, priceUnit: 'PER_EVENT', imageUrl: '/images/services/music.jpg' } },
  { email: 'demo.vendor9@example.com', name: 'Demo Vendor 9', listing: { category: 'MAKEUP', name: 'Sample Makeup Studio (demo)', city: 'Coimbatore', area: 'Town Hall', description: 'Demo listing. Function makeup, hair styling and saree draping.', priceFrom: 12000, priceUnit: 'PER_EVENT', imageUrl: '/images/services/makeup.jpg' } },
  { email: 'demo.vendor10@example.com', name: 'Demo Vendor 10', listing: { category: 'RETURN_GIFTS', name: 'Sample Gifts (demo)', city: 'Coimbatore', area: 'Ukkadam', description: 'Demo listing. Thamboolam bags and small keepsakes.', priceFrom: 60, priceUnit: 'PER_GUEST', imageUrl: '/images/services/gifts.jpg' } },
  { email: 'demo.vendor11@example.com', name: 'Demo Vendor 11', listing: { category: 'INVITATION_PRINTING', name: 'Sample Print House (demo)', city: 'Tiruppur', area: 'Mangalam Road', description: 'Demo listing. Printed invitation cards, includes 100 cards.', priceFrom: 4000, priceUnit: 'PER_EVENT', imageUrl: '/images/home/cards.jpg' } },
]

const passwordHash = await bcrypt.hash(password, 12)

for (const v of demo) {
  const user = await prisma.user.upsert({
    where: { email: v.email },
    update: {},
    create: { name: v.name, email: v.email, passwordHash, role: 'VENDOR' },
  })
  await prisma.listing.upsert({
    where: { vendorId: user.id },
    update: v.listing,
    create: { ...v.listing, vendorId: user.id },
  })
}

console.log(`Seeded ${demo.length} demo vendors`)
await prisma.$disconnect()