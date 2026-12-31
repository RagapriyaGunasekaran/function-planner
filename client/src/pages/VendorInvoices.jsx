import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import ProgressBar from '../components/ProgressBar'
import { Alert, Badge, Button, Card, EmptyState, PageHeader, Spinner } from '../components/ui'
import { useAuth } from '../auth/AuthContext'
import useFocusTick from '../hooks/useFocusTick'
import { api } from '../api'
import { formatDate, typeOf } from '../data/occasionTypes'
import { fmt } from '../data/pricing'

const needsInvoice = (b) => b.money.needs.advance || b.money.needs.final

const TABS = [
  { id: 'needs', label: 'Needs invoice', test: (b) => b.status === 'CONFIRMED' && !b.money.settled && needsInvoice(b) },
  { id: 'open', label: 'Awaiting payment', test: (b) => b.status === 'CONFIRMED' && !b.money.settled && !needsInvoice(b) },
  { id: 'settled', label: 'Settled', test: (b) => b.status === 'CONFIRMED' && b.money.settled },
  { id: 'cancelled', label: 'Cancelled', test: (b) => b.status === 'CANCELLED' },
]

function Stat({ value, label, tone = 'text-maroon' }) {
  return (
    <Card className="p-5">
      <div className={`font-display text-3xl ${tone}`}>{value}</div>
      <div className="mt-1 text-sm text-stone-700">{label}</div>
    </Card>
  )
}

export default function VendorInvoices() {
  const { token } = useAuth()
  const tick = useFocusTick()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [tab, setTab] = useState('needs')

  const load = useCallback(
    () =>
      api('/vendor/bookings', { token })
        .then(setData)
        .catch((e) => setError(e.message)),
    [token]
  )

  useEffect(() => {
    load()
  }, [load, tick])

  if (error && !data) {
    return (
      <>
        <PageHeader title="Invoices" />
        <Alert>{error}</Alert>
      </>
    )
  }
  if (!data) {
    return (
      <div className="flex justify-center py-24">
        <Spinner />
      </div>
    )
  }

  if (data.needsListing) {
    return (
      <>
        <PageHeader title="Invoices" />
        <EmptyState
          title="Create your listing first"
          text="Bookings and invoices belong to your listing."
          action={
            <Button as={Link} to="/listing">
              Create listing
            </Button>
          }
        />
      </>
    )
  }

  const current = TABS.find((t) => t.id === tab)
  const rows = data.bookings.filter(current.test)
  const count = (t) => data.bookings.filter(t.test).length
  const s = data.summary

  return (
    <>
      <PageHeader title="Invoices" subtitle="Your confirmed bookings, what has been invoiced, and what is still to collect." />

      <div className="grid gap-5 sm:grid-cols-3">
        <Stat value={fmt(s.toCollect)} label="Still to collect" />
        <Stat value={fmt(s.collected)} label="Collected" tone="text-green-800" />
        <Stat value={s.overdue} label="Overdue invoices" tone={s.overdue > 0 ? 'text-red-700' : 'text-maroon'} />
      </div>

      <div role="tablist" aria-label="Booking status" className="my-6 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`min-h-[44px] rounded-full border px-4 text-sm transition ${
              tab === t.id ? 'border-maroon bg-maroon text-cream' : 'border-gold/60 bg-white text-maroon hover:bg-gold/10'
            }`}
          >
            {t.label} ({count(t)})
          </button>
        ))}
      </div>

      {rows.length === 0 ? (
        <EmptyState
          title="Nothing here"
          text={tab === 'needs' ? 'Confirmed bookings that need an invoice appear here.' : undefined}
        />
      ) : (
        <div className="space-y-4">
          {rows.map((b) => (
            <Card key={b.id} className="space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-stone-600">
                    {b.quotation.number}
                    {b.quotation.version > 1 ? ` · version ${b.quotation.version}` : ''}
                  </p>
                  <h3 className="font-display text-xl text-maroon">
                    {typeOf(b.occasion.type).label} · {formatDate(b.date)}
                  </h3>
                  <p className="text-sm text-stone-600">
                    {b.occasion.city} · {b.guests} guests
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-display text-2xl text-maroon tabular-nums">{fmt(b.money.totalAmount)}</p>
                  <div className="mt-1 flex flex-wrap justify-end gap-2">
                    {b.money.overdueCount > 0 && <Badge tone="danger">{b.money.overdueCount} overdue</Badge>}
                    {b.status === 'CONFIRMED' && needsInvoice(b) && <Badge tone="warning">Needs invoice</Badge>}
                    {b.money.settled && <Badge tone="success">Settled</Badge>}
                  </div>
                </div>
              </div>

              {b.status === 'CONFIRMED' && (
                <>
                  <ProgressBar value={b.money.paid} max={b.money.totalAmount} label="Collected" />
                  <p className="text-sm text-stone-700">
                    Received {fmt(b.money.paid)} · to collect {fmt(b.money.outstanding)}
                  </p>
                </>
              )}
              <Button as={Link} to={`/vendor/bookings/${b.id}`} variant="secondary">
                {b.status === 'CONFIRMED' ? 'Manage' : 'View'}
              </Button>
            </Card>
          ))}
        </div>
      )}
    </>
  )
}
