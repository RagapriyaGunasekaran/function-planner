import { prisma } from '../db.js'
import { startOfTodayUTC } from './dates.js'

// stale items close lazily: whenever they are read
export async function expireStale() {
  await prisma.serviceRequest.updateMany({
    where: { status: 'PENDING', expiresAt: { lt: new Date() } },
    data: { status: 'EXPIRED' },
  })
  await prisma.quotation.updateMany({
    where: { status: 'SENT', validUntil: { lt: startOfTodayUTC() } },
    data: { status: 'EXPIRED' },
  })
}