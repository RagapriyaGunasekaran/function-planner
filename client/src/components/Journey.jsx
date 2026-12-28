import { Badge, Card } from './ui'

const DAY = 86400000

const MILESTONES = [
  { days: 60, label: 'Confirm venue and caterer' },
  { days: 30, label: 'Send invitations' },
  { days: 14, label: 'Finalise guest list' },
  { days: 7, label: 'Confirm final headcount' },
  { days: 0, label: 'Function day' },
]

const startOfToday = () => {
  const n = new Date()
  return Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())
}

const short = (ms) =>
  new Date(ms).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' })

export default function Journey({ date }) {
  const fn = Date.parse(date)
  const now = startOfToday()
  const items = MILESTONES.map((m) => {
    const due = fn - m.days * DAY
    return { ...m, due, left: Math.round((due - now) / DAY) }
  })
  const nextIdx = items.findIndex((i) => i.left >= 0)

  return (
    <Card>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-xl text-maroon">Suggested timeline</h2>
        <span className="text-xs text-stone-600">Typical milestones, counted back from your date</span>
      </div>

      <ol className="mt-6 grid gap-6 sm:grid-cols-5 sm:gap-3">
        {items.map((it, i) => {
          const state = it.left < 0 ? 'past' : i === nextIdx ? 'next' : 'later'
          const when =
            it.left < 0 ? 'Date passed' : it.left === 0 ? 'Today' : `In ${it.left} day${it.left === 1 ? '' : 's'}`
          const dot =
            state === 'next'
              ? 'bg-maroon ring-4 ring-gold/50'
              : state === 'past'
                ? 'bg-stone-300'
                : 'border-2 border-gold bg-white'
          return (
            <li key={it.label}>
              <div className="flex items-center">
                <span className={`h-3.5 w-3.5 shrink-0 rounded-full ${dot}`} />
                {i < items.length - 1 && <span className="ml-2 hidden h-px flex-1 bg-gold/40 sm:block" />}
              </div>
              <p className={`mt-3 text-sm font-medium ${state === 'past' ? 'text-stone-500' : 'text-maroon-dark'}`}>
                {it.label}
              </p>
              <p className="text-xs text-stone-600">{it.days === 0 ? short(it.due) : `by ${short(it.due)}`}</p>
              <p className="mt-1 text-xs text-stone-600">
                {state === 'next' ? <Badge tone="warning">Next: {when}</Badge> : when}
              </p>
            </li>
          )
        })}
      </ol>
    </Card>
  )
}