import { Check, X } from 'lucide-react'

const STEPS = ['Requested', 'Vendor replied', 'Quotation', 'Confirmed', 'Paid']
const REACHED = { PENDING: 0, ACCEPTED: 1 }
const END_LABEL = { DECLINED: 'Declined', EXPIRED: 'No reply', CANCELLED: 'Cancelled' }

// stage (0 to 4) lets the caller say how far a request has really got
export default function RequestTracker({ status, stage }) {
  const ended = END_LABEL[status]
  const reached = ended ? 0 : (stage ?? REACHED[status] ?? 0)
  const steps = ended ? [STEPS[0], ended] : STEPS

  return (
    <ol aria-label="Request progress" className="flex items-start">
      {steps.map((label, i) => {
        const isEnd = Boolean(ended) && i === 1
        const done = !isEnd && i <= reached
        const current = !ended && i === reached
        const dot = isEnd
          ? 'bg-stone-400 text-white'
          : done
            ? 'bg-maroon text-cream'
            : 'border-2 border-gold/60 bg-white'

        return (
          <li key={label} className="relative flex-1 text-center">
            {i < steps.length - 1 && (
              <span
                aria-hidden="true"
                className={`absolute left-1/2 top-3 h-px w-full ${!ended && i < reached ? 'bg-maroon' : 'bg-gold/40'}`}
              />
            )}
            <span
              className={`relative z-10 mx-auto flex h-6 w-6 items-center justify-center rounded-full ${dot} ${
                current ? 'ring-4 ring-gold/50' : ''
              }`}
            >
              {isEnd ? <X size={13} aria-hidden="true" /> : done ? <Check size={13} aria-hidden="true" /> : null}
            </span>
            <span
              className={`mt-2 block text-xs ${
                isEnd ? 'text-stone-700' : done ? 'font-medium text-maroon-dark' : 'text-stone-500'
              }`}
            >
              {label}
            </span>
          </li>
        )
      })}
    </ol>
  )
}