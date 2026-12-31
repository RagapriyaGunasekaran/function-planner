import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { MessageCircle } from 'lucide-react'
import ProgressBar from './ProgressBar'
import { Alert, Badge, Button, Card } from './ui'
import { useAuth } from '../auth/AuthContext'
import { api } from '../api'
import { catOf } from '../data/categories'
import { dueText, invoiceStatus, kindLabel, whatsappLink } from '../data/invoices'
import { formatDate } from '../data/occasionTypes'
import { fmt } from '../data/pricing'

function Stat({ label, value, tone = '' }) {
  return (
    <div>
      <p className="text-xs text-stone-600">{label}</p>
      <p className={`font-display text-2xl tabular-nums ${tone || 'text-maroon'}`}>{value}</p>
    </div>
  )
}

export default function MoneyPanel({ occasionId, title, watch }) {
  const { token } = useAuth()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    api(`/invoices?occasionId=${occasionId}`, { token })
      .then((d) => !cancelled && setData(d))
      .catch((e) => !cancelled && setError(e.message))
    return () => {
      cancelled = true
    }
  }, [occasionId, token, watch])

  if (error) return <Alert>{error}</Alert>
  if (!data || data.bookings.length === 0) return null

  const t = data.totals
  const summary = `Payment summary for ${title}: committed ${fmt(t.committed)}, paid ${fmt(t.paid)}, still to pay ${fmt(t.outstanding)}.`

  return (
    <section>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-2xl text-maroon">Money</h2>
        <Button as="a" href={whatsappLink('', summary)} target="_blank" rel="noopener noreferrer" variant="secondary">
          <MessageCircle size={16} aria-hidden="true" /> Share summary
        </Button>
      </div>

      <Card className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-4">
          <Stat label="Committed" value={fmt(t.committed)} />
          <Stat label="Invoiced" value={fmt(t.invoiced)} />
          <Stat label="Paid" value={fmt(t.paid)} tone="text-green-800" />
          <Stat label="Still to pay" value={fmt(t.outstanding)} tone={t.overdue > 0 ? 'text-red-700' : ''} />
        </div>
        <ProgressBar value={t.paid} max={t.committed} label="Paid so far" />
        {t.overdue > 0 && <Alert>{t.overdue} invoice(s) are past their due date.</Alert>}

        <ul className="divide-y divide-gold/20">
          {data.bookings.map((b) => {
            const invoices = b.money.invoices.filter((i) => i.status !== 'CANCELLED')
            return (
              <li key={b.id} className="space-y-2 py-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <p className="font-medium text-maroon-dark">{b.vendorName}</p>
                    <p className="text-xs text-stone-600">
                      {catOf(b.category).label} · {formatDate(b.date)}
                    </p>
                  </div>
                  <p className="text-sm tabular-nums text-stone-700">
                    {fmt(b.money.paid)} of {fmt(b.money.totalAmount)}
                    {b.money.settled && <Badge tone="success"> Settled</Badge>}
                  </p>
                </div>

                {invoices.length === 0 ? (
                  <p className="text-sm text-stone-600">The vendor has not issued an invoice yet.</p>
                ) : (
                  <ul className="space-y-2">
                    {invoices.map((i) => (
                      <li key={i.id}>
                        <Link
                          to={`/invoices/${i.id}`}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gold/30 px-4 py-3 text-sm hover:bg-gold/10"
                        >
                          <span>
                            {kindLabel[i.kind]} {i.number} · <span className="font-medium">{fmt(i.amount)}</span>
                          </span>
                          <span className="flex items-center gap-2">
                            <span className={i.overdue ? 'text-red-700' : 'text-stone-600'}>{dueText(i)}</span>
                            <Badge tone={invoiceStatus[i.status].tone}>{invoiceStatus[i.status].label}</Badge>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            )
          })}
        </ul>
      </Card>
    </section>
  )
}