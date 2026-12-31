import { formatDate } from './occasionTypes'

export const replyMeta = {
  PENDING: { label: 'No reply yet', tone: 'neutral' },
  COMING: { label: 'Coming', tone: 'success' },
  MAYBE: { label: 'Not sure yet', tone: 'warning' },
  NOT_COMING: { label: "Can't make it", tone: 'danger' },
}

export const REPLY_CHOICES = [
  { value: 'COMING', label: "We'll come", ta: 'வருகிறோம்' },
  { value: 'MAYBE', label: 'Not sure yet', ta: 'இன்னும் உறுதியில்லை' },
  { value: 'NOT_COMING', label: "Can't make it", ta: 'வர இயலாது' },
]

export const RELATION_SUGGESTIONS = ['Close family', 'Relatives', 'Friends', 'Neighbours', 'Colleagues']

export const inviteUrl = (token) => `${window.location.origin}/i/${token}`

export const shortDay = (iso) =>
  new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })

export function inviteMessage({ familyName, title, date, city, url }) {
  const when = formatDate(date)
  return (
    `Vanakkam ${familyName}! You are warmly invited to ${title} on ${when} in ${city}.\n` +
    `Your invitation: ${url}\n\n` +
    `வணக்கம்! ${title} (${when}, ${city}) விழாவிற்கு உங்களை அன்புடன் அழைக்கிறோம்.\n` +
    `அழைப்பிதழ்: ${url}`
  )
}

// a calendar file the guest can open to save the date
export function calendarHref({ title, date, city }) {
  const day = date.slice(0, 10)
  const start = day.replaceAll('-', '')
  const next = new Date(`${day}T00:00:00Z`)
  next.setUTCDate(next.getUTCDate() + 1)
  const end = next.toISOString().slice(0, 10).replaceAll('-', '')
  const esc = (s) => String(s).replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n')
  const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z'
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Mangalam//Invitation//EN',
    'BEGIN:VEVENT',
    `UID:${start}-${Math.random().toString(36).slice(2)}@mangalam.demo`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${start}`,
    `DTEND;VALUE=DATE:${end}`,
    `SUMMARY:${esc(title)}`,
    `LOCATION:${esc(city)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ]
  return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(lines.join('\r\n'))
}