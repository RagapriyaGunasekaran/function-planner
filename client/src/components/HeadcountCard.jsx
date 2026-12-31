import { useEffect, useId, useState } from 'react'
import { Button, Card, Input } from './ui'

function Switch({ checked, onChange, label, hint, busy }) {
  const id = useId()
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <p id={id} className="text-sm font-medium text-maroon-dark">
          {label}
        </p>
        <p className="text-xs text-stone-600">{hint}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={id}
        disabled={busy}
        onClick={() => onChange(!checked)}
        className="flex h-11 w-14 shrink-0 items-center justify-end disabled:opacity-50"
      >
        <span className={`relative h-7 w-12 rounded-full transition ${checked ? 'bg-maroon' : 'bg-stone-300'}`}>
          <span
            className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${checked ? 'left-6' : 'left-1'}`}
          />
        </span>
      </button>
    </div>
  )
}

function Legend({ color, label, value }) {
  return (
    <li className="flex items-center gap-2 text-sm text-stone-700">
      <span className={`h-3 w-3 rounded-full ${color}`} aria-hidden="true" />
      {label} <span className="font-medium tabular-nums">{value}</span>
    </li>
  )
}

export default function HeadcountCard({ data, onSettings, onApply }) {
  const { headcount: h, occasion } = data
  const [pct, setPct] = useState(h.attendancePercent)
  const [override, setOverride] = useState(h.override ?? '')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    setPct(h.attendancePercent)
  }, [h.attendancePercent])
  useEffect(() => {
    setOverride(h.override ?? '')
  }, [h.override])

  const save = async (patch) => {
    setBusy(true)
    try {
      await onSettings(patch)
    } finally {
      setBusy(false)
    }
  }

  const apply = async () => {
    setBusy(true)
    try {
      await onApply(Math.min(5000, h.final))
    } finally {
      setBusy(false)
    }
  }

  const total = h.invited || 1
  const width = (n) => `${(n / total) * 100}%`
  const explain =
    h.override !== null
      ? `Set by you. The estimate would be ${h.estimate}.`
      : h.awaiting > 0
        ? `${h.coming} confirmed + ${h.attendancePercent}% of ${h.awaiting} still to reply`
        : `${h.coming} confirmed`

  return (
    <Card className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-stone-600">Expected guests</p>
          <p className="font-display text-5xl leading-none text-maroon tabular-nums" aria-live="polite">
            {h.final}
          </p>
          <p className="mt-2 text-sm text-stone-700">{explain}</p>
        </div>
        {h.final > 0 && h.final !== occasion.expectedGuests && (
          <div className="text-right">
            <p className="mb-2 text-xs text-stone-600">Your function says {occasion.expectedGuests}</p>
            <Button variant="secondary" busy={busy} onClick={apply}>
              Use {Math.min(5000, h.final)} as expected guests
            </Button>
          </div>
        )}
      </div>

      <div>
        <div
          role="img"
          aria-label={`${h.coming} coming, ${h.awaiting} awaiting a reply, ${h.notComing} not coming`}
          className="flex h-3 overflow-hidden rounded-full bg-gold/20"
        >
          <div className="bg-green-600 transition-[width] duration-500 motion-reduce:transition-none" style={{ width: width(h.coming) }} />
          <div className="bg-amber-400 transition-[width] duration-500 motion-reduce:transition-none" style={{ width: width(h.awaiting) }} />
          <div className="bg-stone-400 transition-[width] duration-500 motion-reduce:transition-none" style={{ width: width(h.notComing) }} />
        </div>
        <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-1">
          <Legend color="bg-green-600" label="Coming" value={h.coming} />
          <Legend color="bg-amber-400" label="Awaiting" value={h.awaiting} />
          <Legend color="bg-stone-400" label="Can't make it" value={h.notComing} />
        </ul>
        <p className="mt-2 text-xs text-stone-600">
          {h.families} {h.families === 1 ? 'family' : 'families'} · {h.invited} people invited
        </p>
      </div>

      <div className="space-y-5 border-t border-gold/30 pt-5">
        <Switch
          checked={occasion.collectReplies}
          busy={busy}
          onChange={(v) => save({ collectReplies: v })}
          label="Collect replies online"
          hint="Families can answer on their invitation page. You can always mark a reply yourself."
        />

        <div>
          <label htmlFor="pct" className="text-sm font-medium text-maroon-dark">
            Usually attend of those yet to reply: <span className="tabular-nums">{pct}%</span>
          </label>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <input
              id="pct"
              type="range"
              min={0}
              max={100}
              step={5}
              value={pct}
              onChange={(e) => setPct(Number(e.target.value))}
              className="min-w-[10rem] flex-1 accent-maroon"
            />
            {pct !== h.attendancePercent && (
              <Button variant="secondary" busy={busy} onClick={() => save({ attendancePercent: pct })}>
                Save
              </Button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <Input
            label="Set the number yourself (optional)"
            type="number"
            min={0}
            max={5000}
            className="w-56"
            value={override}
            onChange={(e) => setOverride(e.target.value)}
          />
          {String(override) !== String(h.override ?? '') && override !== '' && (
            <Button variant="secondary" busy={busy} onClick={() => save({ headcountOverride: Number(override) })}>
              Save
            </Button>
          )}
          {h.override !== null && (
            <Button variant="secondary" busy={busy} onClick={() => save({ headcountOverride: null })}>
              Use the estimate
            </Button>
          )}
        </div>
      </div>
    </Card>
  )
}