import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Plus, Trash2 } from 'lucide-react'
import QuotationDocument from '../components/QuotationDocument'
import { Alert, Button, Card, PageHeader, Spinner, Textarea } from '../components/ui'
import { useAuth } from '../auth/AuthContext'
import { api } from '../api'
import { formatDate, typeOf } from '../data/occasionTypes'
import { fmt } from '../data/pricing'
import { ADVANCE_OPTIONS, suggestLines, totals } from '../data/quotations'

const cell =
  'mt-1 block w-full min-h-[44px] rounded-xl border border-gold/60 bg-white px-3 text-sm text-stone-900 outline-none focus:border-maroon focus:ring-2 focus:ring-gold/60'

const addDays = (n) => {
  const d = new Date()
  d.setDate(d.getDate() + n)
  return d.toLocaleDateString('en-CA') // YYYY-MM-DD in local time
}

export default function QuotationBuilder() {
  const { id } = useParams()
  const { token } = useAuth()
  const navigate = useNavigate()

  const [ctx, setCtx] = useState(null)
  const [error, setError] = useState('')
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [lines, setLines] = useState([])
  const [discount, setDiscount] = useState('0')
  const [advance, setAdvance] = useState(20)
  const [validUntil, setValidUntil] = useState('')
  const [terms, setTerms] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    let cancelled = false
    api(`/vendor/requests/${id}/builder`, { token })
      .then((d) => {
        if (cancelled) return
        setCtx(d)
        const prev = d.latest
        const base = prev?.items?.length
          ? prev.items
          : suggestLines(d.listing.category, d.listing.priceUnit, d.listing.priceFrom, d.request.guests)
        setLines(
          base.map((i) => ({
            description: i.description,
            quantity: String(i.quantity),
            unitPrice: String(i.unitPrice),
          }))
        )
        if (prev) {
          setDiscount(String(prev.discount))
          setAdvance(prev.advancePercent)
          setTerms(prev.terms ?? '')
          setMessage(prev.message ?? '')
        }
        const functionDay = d.request.date.slice(0, 10)
        const week = addDays(7)
        setValidUntil(week < functionDay ? week : functionDay)
      })
      .catch((e) => !cancelled && setError(e.message))
    return () => {
      cancelled = true
    }
  }, [id, token])

  const items = useMemo(
    () =>
      lines.map((l) => ({
        description: l.description,
        quantity: Number(l.quantity) || 0,
        unitPrice: Number(l.unitPrice) || 0,
      })),
    [lines]
  )
  const t = totals(items, Number(discount) || 0, advance)
  const discountTooHigh = (Number(discount) || 0) > t.subtotal

  const setLine = (i, key, value) => setLines((ls) => ls.map((l, k) => (k === i ? { ...l, [key]: value } : l)))
  const addLine = () =>
    setLines((ls) => (ls.length >= 20 ? ls : [...ls, { description: '', quantity: '1', unitPrice: '0' }]))
  const removeLine = (i) => setLines((ls) => (ls.length > 1 ? ls.filter((_, k) => k !== i) : ls))

  if (error) {
    return (
      <>
        <PageHeader back={{ to: '/vendor/requests', label: 'Requests' }} title="Quotation" />
        <Alert>{error}</Alert>
      </>
    )
  }
  if (!ctx) {
    return (
      <div className="flex justify-center py-24">
        <Spinner />
      </div>
    )
  }

  const functionDay = ctx.request.date.slice(0, 10)
  const today = addDays(0)
  const type = typeOf(ctx.request.type)

  if (ctx.blocker) {
    return (
      <>
        <PageHeader back={{ to: '/vendor/requests', label: 'Requests' }} title="Quotation" />
        <Alert>{ctx.blocker}</Alert>
        {ctx.latest && (
          <Button as={Link} to={`/quotations/${ctx.latest.id}`} variant="secondary" className="mt-4">
            View the current quotation
          </Button>
        )}
      </>
    )
  }

  const submit = async () => {
    setFormError('')
    if (lines.some((l) => l.description.trim().length < 2)) return setFormError('Describe each line (at least 2 characters)')
    if (discountTooHigh) return setFormError('The discount cannot be more than the subtotal')
    setBusy(true)
    try {
      const { quotation } = await api(`/vendor/requests/${id}/quotation`, {
        method: 'POST',
        token,
        body: {
          items,
          discount: Number(discount) || 0,
          advancePercent: advance,
          validUntil,
          ...(terms.trim() && { terms }),
          ...(message.trim() && { message }),
        },
      })
      navigate(`/quotations/${quotation.id}`)
    } catch (e) {
      setFormError(e.message)
      setBusy(false)
    }
  }

  const draft = {
    number: ctx.latest?.number,
    version: (ctx.latest?.version ?? 0) + 1,
    status: 'SENT',
    items,
    discount: Number(discount) || 0,
    advancePercent: advance,
    validUntil,
    terms,
    message,
  }

  return (
    <>
      <PageHeader
        back={{ to: '/vendor/requests', label: 'Requests' }}
        title={ctx.latest ? 'Send a new version' : 'Create quotation'}
        subtitle="The document on the right is exactly what the family will see."
        actions={
          <Button busy={busy} onClick={submit}>
            Send quotation
          </Button>
        }
      />

      {formError && (
        <div className="mb-6">
          <Alert>{formError}</Alert>
        </div>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[1.1fr_1fr]">
        <div className="space-y-6">
          <Card>
            <h2 className="font-display text-xl text-maroon">The request</h2>
            <p className="mt-2 text-sm text-stone-700">
              {type.label} · {ctx.request.city} · {formatDate(ctx.request.date)} · {ctx.request.guests} guests
            </p>
            {ctx.request.note && (
              <p className="mt-3 rounded-xl bg-gold/10 p-3 text-sm">
                <span className="font-medium">Family's note:</span> {ctx.request.note}
              </p>
            )}
            {ctx.latest?.hostNote && (
              <p className="mt-3 rounded-xl bg-blue-50 p-3 text-sm text-blue-900">
                <span className="font-medium">Revision requested:</span> {ctx.latest.hostNote}
              </p>
            )}
          </Card>

          <Card>
            <h2 className="font-display text-xl text-maroon">Lines</h2>
            <p className="mt-1 text-xs text-stone-600">
              The first line comes from your listing. Edit it, or add lines for extras.
            </p>
            <ul className="mt-4 space-y-3">
              {lines.map((l, i) => (
                <li key={i} className="rounded-xl border border-gold/30 p-3">
                  <div className="grid gap-3 sm:grid-cols-[1fr_84px_120px_auto] sm:items-end">
                    <label className="block text-xs font-medium text-maroon-dark">
                      Description
                      <input
                        className={cell}
                        value={l.description}
                        maxLength={120}
                        onChange={(e) => setLine(i, 'description', e.target.value)}
                      />
                    </label>
                    <label className="block text-xs font-medium text-maroon-dark">
                      Qty
                      <input
                        className={cell}
                        type="number"
                        min={1}
                        value={l.quantity}
                        onChange={(e) => setLine(i, 'quantity', e.target.value)}
                      />
                    </label>
                    <label className="block text-xs font-medium text-maroon-dark">
                      Rate (₹)
                      <input
                        className={cell}
                        type="number"
                        min={0}
                        value={l.unitPrice}
                        onChange={(e) => setLine(i, 'unitPrice', e.target.value)}
                      />
                    </label>
                    <div className="flex items-center justify-between gap-3 sm:justify-end">
                      <span className="text-sm font-medium tabular-nums">
                        {fmt((Number(l.quantity) || 0) * (Number(l.unitPrice) || 0))}
                      </span>
                      <button
                        type="button"
                        aria-label={`Remove line ${i + 1}`}
                        disabled={lines.length === 1}
                        onClick={() => removeLine(i)}
                        className="flex h-11 w-11 items-center justify-center rounded-full text-maroon hover:bg-gold/10 disabled:opacity-30"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <Button variant="secondary" onClick={addLine} disabled={lines.length >= 20} className="mt-4">
              <Plus size={16} aria-hidden="true" /> Add line
            </Button>

            <label className="mt-5 block max-w-xs text-sm font-medium text-maroon-dark">
              Discount (₹, optional)
              <input
                className={cell}
                type="number"
                min={0}
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
                aria-invalid={discountTooHigh || undefined}
              />
            </label>
            {discountTooHigh && <p className="mt-1 text-xs text-red-700">The discount is more than the subtotal.</p>}
          </Card>

          <Card className="space-y-5">
            <h2 className="font-display text-xl text-maroon">Advance and validity</h2>

            <div>
              <p id="adv" className="text-sm font-medium text-maroon-dark">
                Advance on confirmation
              </p>
              <div role="group" aria-labelledby="adv" className="mt-2 flex flex-wrap gap-2">
                {ADVANCE_OPTIONS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    aria-pressed={advance === p}
                    onClick={() => setAdvance(p)}
                    className={`min-h-[44px] rounded-full border px-4 text-sm transition ${
                      advance === p ? 'border-maroon bg-maroon text-cream' : 'border-gold/60 bg-white text-maroon hover:bg-gold/10'
                    }`}
                  >
                    {p}%
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-stone-600">
                Advance {fmt(t.advance)}, balance {fmt(t.balance)}
              </p>
            </div>

            <div>
              <label htmlFor="valid" className="text-sm font-medium text-maroon-dark">
                Valid until
              </label>
              <p className="text-xs text-stone-600">The date stays held for this family until then.</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <input
                  id="valid"
                  type="date"
                  min={today}
                  max={functionDay}
                  value={validUntil}
                  onChange={(e) => setValidUntil(e.target.value)}
                  className={`${cell} mt-0 w-auto`}
                />
                {[3, 7, 14].map((n) => {
                  const d = addDays(n)
                  return (
                    <button
                      key={n}
                      type="button"
                      disabled={d > functionDay}
                      onClick={() => setValidUntil(d)}
                      className="min-h-[44px] rounded-full border border-gold/60 px-4 text-sm text-maroon hover:bg-gold/10 disabled:opacity-40"
                    >
                      {n} days
                    </button>
                  )
                })}
              </div>
            </div>

            <Textarea
              label="Terms (optional)"
              hint="For example: what is included, and what the advance covers"
              rows={3}
              maxLength={1000}
              value={terms}
              onChange={(e) => setTerms(e.target.value)}
            />
            <Textarea
              label="Message to the family (optional)"
              rows={2}
              maxLength={500}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          </Card>

          <div className="flex gap-3">
            <Button busy={busy} onClick={submit}>
              Send quotation
            </Button>
            <Button as={Link} to="/vendor/requests" variant="secondary">
              Cancel
            </Button>
          </div>
        </div>

        <aside className="lg:sticky lg:top-6">
          <p className="mb-2 text-sm text-stone-600">Live preview</p>
          <QuotationDocument
            preview
            quote={draft}
            vendor={ctx.listing}
            client={{ typeLabel: type.label, city: ctx.request.city, date: ctx.request.date, guests: ctx.request.guests }}
          />
        </aside>
      </div>
    </>
  )
}