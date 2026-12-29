import { prisma } from '../db.js'

// requests expire lazily: whenever they are read, stale pending ones are closed
export function expireStale() {
  return prisma.serviceRequest.updateMany({
    where: { status: 'PENDING', expiresAt: { lt: new Date() } },
    data: { status: 'EXPIRED' },
  })
}