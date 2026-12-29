import { ChevronLeft, ChevronRight } from 'lucide-react'

const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const pad = (n) => String(n).padStart(2, '0')

export const todayStr = () => new Date().toLocaleDateString('en-CA') // YYYY-MM-DD, local time

// marks: { 'YYYY-MM-DD': { blocked?: true, pending?: n, accepted?: n } }
export default function MonthCalendar({ month, onMonthChange, marks, onPick, busyDate }) {
  const [y, m] = month.split('-').map(Number)
  const first = new Date(Date.UTC(y, m - 1, 1))
  const offset = (first.getUTCDay() + 6) % 7 // weeks start on Monday
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate()
  const today = todayStr()
  const monthName = first.toLocaleDateString('en-IN', { month: 'long', timeZone: 'UTC' })
  const cells = [...Array(offset).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)]

  const shift = (delta) => {
    const d = new Date(Date.UTC(y, m - 1 + delta, 1))
    onMonthChange(`${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`)
  }

  const navBtn =
    'flex h-11 w-11 items-center justify-center rounded-full border border-gold/50 text-maroon hover:bg-gold/10'

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <button type="button" aria-label="Previous month" onClick={() => shift(-1)} className={navBtn}>
          <ChevronLeft size={18} />
        </button>
        <h2 className="font-display text-xl text-maroon" aria-live="polite">
          {monthName} {y}
        </h2>
        <button type="button" aria-label="Next month" onClick={() => shift(1)} className={navBtn}>
          <ChevronRight size={18} />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-xs text-stone-600" aria-hidden="true">
        {DOW.map((d) => (
          <div key={d} className="py-1">
            {d}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {cells.map((d, i) => {
          if (d === null) return <div key={`e${i}`} />
          const date = `${month}-${pad(d)}`
          const mk = marks[date] ?? {}
          const past = date < today
          const label =
            `${d} ${monthName}` +
            (mk.blocked ? ', blocked' : '') +
            (mk.pending ? `, ${mk.pending} pending` : '') +
            (mk.accepted ? `, ${mk.accepted} accepted` : '')

          let style = 'border border-gold/30 bg-white text-stone-900 hover:bg-gold/15'
          if (past) style = 'cursor-not-allowed border border-transparent text-stone-400'
          else if (mk.blocked) style = 'border border-stone-400 bg-stone-300 font-medium text-stone-900'

          return (
            <button
              key={date}
              type="button"
              disabled={past || busyDate === date}
              aria-pressed={Boolean(mk.blocked)}
              aria-label={label}
              onClick={() => onPick(date)}
              className={`relative flex h-12 w-full flex-col items-center justify-center rounded-xl text-sm transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-maroon ${style} ${
                date === today ? 'ring-2 ring-maroon' : ''
              }`}
            >
              {d}
              <span className="absolute bottom-1 flex gap-1" aria-hidden="true">
                {mk.pending ? <span className="h-1.5 w-1.5 rounded-full bg-amber-500" /> : null}
                {mk.accepted ? <span className="h-1.5 w-1.5 rounded-full bg-green-600" /> : null}
              </span>
            </button>
          )
        })}
      </div>

      <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-stone-700">
        <li className="flex items-center gap-1.5">
          <span className="h-4 w-4 rounded bg-stone-300" /> Blocked
        </li>
        <li className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-amber-500" /> Pending request
        </li>
        <li className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-green-600" /> Accepted request
        </li>
        <li className="flex items-center gap-1.5">
          <span className="h-4 w-4 rounded border-2 border-maroon" /> Today
        </li>
      </ul>
    </div>
  )
}