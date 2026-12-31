import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { prisma } from './db.js'
import authRoutes from './routes/auth.js'
import occasionRoutes from './routes/occasions.js'
import listingRoutes from './routes/listings.js'
import vendorListingRoutes from './routes/vendorListing.js'
import requestRoutes from './routes/requests.js'
import vendorRequestRoutes from './routes/vendorRequests.js'
import vendorCalendarRoutes from './routes/vendorCalendar.js'
import quotationRoutes from './routes/quotations.js'
import vendorQuotationRoutes from './routes/vendorQuotations.js'
import invoiceRoutes from './routes/invoices.js'
import vendorBookingRoutes from './routes/vendorBookings.js'
import familyRoutes from './routes/families.js'
import inviteRoutes from './routes/invites.js'
import publicInviteRoutes from './routes/publicInvites.js'

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is missing in .env')
  process.exit(1)
}

const app = express()
app.set('trust proxy', 1)

app.use(helmet())
app.use(cors({ origin: process.env.CLIENT_URL }))
app.use(express.json({ limit: '100kb' }))

app.get('/api/health', async (req, res, next) => {
  try {
    await prisma.$queryRaw`SELECT 1`
    res.json({ status: 'ok', database: 'connected' })
  } catch (err) {
    next(err)
  }
})

app.use('/api/auth', authRoutes)
app.use('/api/occasions', occasionRoutes)
app.use('/api/listings', listingRoutes)
app.use('/api/vendor/listing', vendorListingRoutes)
app.use('/api/requests', requestRoutes)
app.use('/api/vendor/requests', vendorRequestRoutes)
app.use('/api/vendor/calendar', vendorCalendarRoutes)
app.use('/api/quotations', quotationRoutes)
app.use('/api/vendor', vendorQuotationRoutes)
app.use('/api/invoices', invoiceRoutes)
app.use('/api/vendor', vendorBookingRoutes)
app.use('/api/families', familyRoutes)
app.use('/api/invites', inviteRoutes)
app.use('/api/public/invite', publicInviteRoutes)

app.use((req, res) => {
  res.status(404).json({ error: 'Not found' })
})

app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON' })
  }
  // errors thrown with a status (HttpError) carry a message that is safe to show
  if (err.status && err.status < 500) {
    return res.status(err.status).json({ error: err.message })
  }
  console.error(err)
  res.status(500).json({ error: 'Something went wrong' })
})

const PORT = process.env.PORT || 5000
app.listen(PORT, () => console.log(`Server running on port ${PORT}`))