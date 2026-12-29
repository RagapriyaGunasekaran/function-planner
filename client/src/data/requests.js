export const statusMeta = {
  PENDING: { label: 'Waiting for vendor', tone: 'warning' },
  ACCEPTED: { label: 'Vendor accepted', tone: 'success' },
  DECLINED: { label: 'Declined', tone: 'danger' },
  EXPIRED: { label: 'No reply', tone: 'neutral' },
  CANCELLED: { label: 'Cancelled', tone: 'neutral' },
}

export function timeLeft(iso) {
  const ms = Date.parse(iso) - Date.now()
  if (ms <= 0) return 'Expired'
  const hours = Math.floor(ms / 3600000)
  if (hours >= 48) return `${Math.floor(hours / 24)} days left`
  if (hours >= 1) return `${hours} hour${hours === 1 ? '' : 's'} left`
  return 'Less than an hour left'
}