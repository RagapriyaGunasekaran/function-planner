import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Clock } from 'lucide-react'
import { Alert, Badge, Button, Card, EmptyState, PageHeader, Spinner } from '../components/ui'
import { useAuth } from '../auth/AuthContext'
import useFocusTick from '../hooks/useFocusTick'
import { api } from '../api'
import { formatDate, typeOf } from '../data/occasionTypes'
import { fmt } from '../data/pricing'
import { quoteStatus, validityClass, validityLabel } from '../data/quotations'

const TABS = [
  { id: 'open', label: 'Open', match: ['SENT', 'REVISION_REQUESTED'] },
  { id: 'won', label: 'Accepted', match: ['ACCEPTED'] },
  { id: 'closed', label: 'Closed', match: ['DECLINED', 'EXPIRED', 'WITHDRAWN'] },
]

export default function VendorQuotations() {
  const { token } = useAuth()
  const tick = useFocusTick()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [tab, setTab] = useState('open')
  const [confirmId, setConfirmId] = useState(null)

  const load = useCallback(
    () =>
      api('/vendor/quotations', { token })
        .then(setData)
        .catch((e) => setError(e.message)),
    [token]
  )

  useEffect(() => {
    load()
  }, [load, tick])

  const withdraw = async (id) => {
    setError('')
    try {
      await api(`/vendor/quotations/${id}/withdraw`, { method: 'PATCH', token })
      setConfirmId(null)
      await load()
    } catch (e) {
      setError(e.message)
    }
  }

  if (!data && !error) {
    return (
      <div className="flex justify-center py-24">
        <Spinner />
      </div>
    )
  }

  const list = data?.quotations ?? []
  const current = TABS.find((t) => t.id === tab)
  const rows = list.filter((q) => current.match.includes(q.status))
  const count = (t) => list.filter((q) => t.match.includes(q.status)).length

  return (
    <>
      <PageHeader title="Quotations" subtitle="Every quotation you have sent. An open quotation holds the date for that family." />
      {error && (
        <div className="mb-6">
          <Alert>{error}</Alert>
        </div>
      )}

      <div role="tablist" aria-label="Quotation status" className="mb-6 flex flex-wrap gap-2">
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
          title="Nothing here yet"
          text="Accept a request, then send a quotation from the Requests page."
          action={
            <Button as={Link} to="/vendor/requests" variant="secondary">
              Go to requests
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {rows.map((q) => {
            const meta = quoteStatus[q.status]
            const canRevise = ['REVISION_REQUESTED', 'EXPIRED', 'WITHDRAWN'].includes(q.status) && q.requestStatus === 'ACCEPTED'
            return (
              <Card key={q.id} className="space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-stone-600">
                      {q.number}
                      {q.version > 1 ? ` · version ${q.version}` : ''}
                    </p>
                    <h3 className="font-display text-xl text-maroon">
                      {typeOf(q.request.type).label} · {formatDate(q.request.date)}
                    </h3>
                    <p className="text-sm text-stone-600">
                      {q.request.city} · {q.request.guests} guests
                    </p>
                  </div>
                  <div className="text-right">
                    <Badge tone={meta.tone}>{meta.label}</Badge>
                    <p className="mt-2 font-display text-2xl text-maroon">{fmt(q.totalAmount)}</p>
                  </div>
                </div>

                {q.status === 'SENT' && (
                  <p className={`flex items-center gap-1 text-xs ${validityClass(q.validUntil)}`}>
                    <Clock size={13} aria-hidden="true" /> {validityLabel(q.validUntil)}
                  </p>
                )}
                {q.hostNote && (
                  <p className="rounded-xl bg-gold/10 p-3 text-sm">
                    <span className="font-medium">Family's note:</span> {q.hostNote}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <Button as={Link} to={`/quotations/${q.id}`} variant="secondary">
                    View
                  </Button>
                  {canRevise && (
                    <Button as={Link} to={`/vendor/requests/${q.request.id}/quote`}>
                      Send a new version
                    </Button>
                  )}
                  {q.status === 'SENT' &&
                    (confirmId === q.id ? (
                      <>
                        <span className="text-sm text-stone-700">Withdraw and release the date?</span>
                        <Button variant="danger" onClick={() => withdraw(q.id)}>
                          Yes, withdraw
                        </Button>
                        <Button variant="secondary" onClick={() => setConfirmId(null)}>
                          Keep it
                        </Button>
                      </>
                    ) : (
                      <Button variant="secondary" onClick={() => setConfirmId(q.id)}>
                        Withdraw
                      </Button>
                    ))}
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </>
  )
}