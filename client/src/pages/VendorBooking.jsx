import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { MessageCircle } from 'lucide-react'
import Dialog from '../components/Dialog'
import ProgressBar from '../components/ProgressBar'
import { RecordPaymentDialog } from '../components/PaymentDialogs'
import { Alert, Badge, Button, Card, Input, PageHeader, Spinner, Textarea } from '../components/ui'
import { useAuth } from '../auth/AuthContext'
import useFocusTick from '../hooks/useFocusTick'
import { api } from '../api'
import { catOf } from '../data/categories'
import { defaultDue, dueText, invoiceStatus, kindLabel, localToday, whatsappLink } from '../data/invoices'
import { formatDate, typeOf } from '../data/occasionTypes'
import { fmt } from '../data/pricing'

function IssueDialog({ target, bookingId, functionDay, onClose, onDone }) {
  const { token } = useAuth()
  const [dueDate, setDueDate] = useState(target ? defaultDue(target.kind, functionDay) : '')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async () => {
    setError('')
    setBusy(true)
    try {
      await api(`/vendor/bookings/${bookingId}/invoices`, {
        method: 'POST',
        token,
        body: { kind: target.kind, dueDate, ...(note.trim() && { note }) },
      })
      onDone()
    } catch (e) {
      setError(e.message)
      setBusy(false)
    }
  }

  return (
    <Dialog open={Boolean(target)} onClose={onClose} title={target ? `Issue the ${kindLabel[target.kind].toLowerCase()}` : ''}>
      {target && (
        <div className="space-y-4">
          <p className="rounded-xl bg-gold/10 p-4 text-sm text-stone-800">
            Amount: <span className="font-display text-xl text-maroon">{fmt(target.amount)}</span>
            <span className="block text-xs text-stone-600">
              {target.kind === 'ADVANCE' ? 'The advance agreed in the quotation.' : 'The balance after the advance.'}
            </span>
          </p>
          <Input
            label="Due date"
            type="date"
            min={localToday()}
            max={functionDay}
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
          />
          <Textarea
            label="Note for the family (optional)"
            hint="For example: bank or UPI details"
            rows={2}
            maxLength={300}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          {error && <Alert>{error}</Alert>}
          <div className="flex gap-3">
            <Button busy={busy} onClick={submit}>
              Issue invoice
            </Button>
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
          </div>
        </div>
      )}
    </Dialog>
  )
}

function StepCard({ kind, step, amount, pct, invoice, blocker, locked, contact, vendorName, onIssue, onPay }) {
  const meta = invoice ? invoiceStatus[invoice.status] : null
  const remind = invoice
    ? `Hello ${contact?.name ?? ''}, a gentle reminder from ${vendorName}: invoice ${invoice.number} has ${fmt(invoice.outstanding)} outstanding (${dueText(invoice).toLowerCase()}). Thank you.`
    : ''

  return (
    <Card className="flex flex-col space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-wide text-stone-500">Step {step}</p>
          <h3 className="font-display text-xl text-maroon">{kind === 'ADVANCE' ? 'Advance' : 'Balance'}</h3>
          <p className="text-xs text-stone-600">{kind === 'ADVANCE' ? `${pct}% of the total` : 'After the advance'}</p>
        </div>
        <p className="font-display text-2xl text-maroon tabular-nums">{fmt(amount)}</p>
      </div>

      {!invoice && (
        <>
          <p className="text-sm text-stone-700">{blocker || 'No invoice issued yet.'}</p>
          <Button className="mt-auto w-full" disabled={locked} onClick={() => onIssue({ kind, amount })}>
            Issue {kind === 'ADVANCE' ? 'advance' : 'final'} invoice
          </Button>
        </>
      )}

      {invoice && (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={meta.tone}>{meta.label}</Badge>
            {invoice.overdue && <Badge tone="danger">Overdue</Badge>}
            <span className="text-xs text-stone-600">{invoice.number}</span>
          </div>
          <p className={`text-sm ${invoice.overdue ? 'font-medium text-red-700' : 'text-stone-700'}`}>{dueText(invoice)}</p>
          <ProgressBar value={invoice.paid} max={invoice.amount} label={`${kind} payment progress`} />
          <p className="text-sm text-stone-700">
            Received {fmt(invoice.paid)} of {fmt(invoice.amount)}
          </p>
          <div className="mt-auto flex flex-wrap gap-2">
            <Button as={Link} to={`/invoices/${invoice.id}`} variant="secondary">
              View invoice
            </Button>
            {invoice.outstanding > 0 && invoice.status !== 'CANCELLED' && (
              <Button onClick={() => onPay(invoice)}>Record payment</Button>
            )}
            {invoice.outstanding > 0 && contact?.phone && (
              <Button as="a" href={whatsappLink(contact.phone, remind)} target="_blank" rel="noopener noreferrer" variant="secondary">
                <MessageCircle size={16} aria-hidden="true" /> Remind
              </Button>
            )}
          </div>
        </>
      )}
    </Card>
  )
}

export default function VendorBooking() {
  const { id } = useParams()
  const { token } = useAuth()
  const tick = useFocusTick()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [issue, setIssue] = useState(null)
  const [payTarget, setPayTarget] = useState(null)

  const load = useCallback(
    () =>
      api(`/vendor/bookings/${id}`, { token })
        .then(setData)
        .catch((e) => setError(e.message)),
    [id, token]
  )

  useEffect(() => {
    load()
  }, [load, tick])

  if (error && !data) {
    return (
      <>
        <PageHeader back={{ to: '/vendor/invoices', label: 'Invoices' }} title="Booking" />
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

  const { booking: b, vendorName } = data
  const m = b.money
  const live = b.status === 'CONFIRMED'
  const active = m.invoices.filter((i) => i.status !== 'CANCELLED')
  const advanceInv = active.find((i) => i.kind === 'ADVANCE')
  const finalInv = active.find((i) => i.kind === 'FINAL')
  const functionDay = b.date.slice(0, 10)
  const type = typeOf(b.occasion.type)
  const steps = []
  if (m.advance > 0) steps.push('ADVANCE')
  if (m.balance > 0) steps.push('FINAL')

  return (
    <>
      <PageHeader
        back={{ to: '/vendor/invoices', label: 'Invoices' }}
        eyebrow={`${catOf(b.category).label} · ${type.label}`}
        title={b.occasion.title || `${type.label}, ${formatDate(b.date)}`}
        subtitle={`${formatDate(b.date)} · ${b.occasion.city} · ${b.guests} guests`}
        actions={
          <Button as={Link} to={`/quotations/${b.quotation.id}`} variant="secondary">
            Quotation {b.quotation.number}
          </Button>
        }
      />

      {error && (
        <div className="mb-6">
          <Alert>{error}</Alert>
        </div>
      )}
      {!live && (
        <div className="mb-6">
          <Alert>This booking was cancelled by the family, so no new invoices can be issued.</Alert>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_1.6fr]">
        <div className="space-y-5">
          <Card className="space-y-3">
            <h2 className="font-display text-xl text-maroon">Money</h2>
            <ProgressBar value={m.paid} max={m.totalAmount} label="Collected so far" />
            <dl className="space-y-1.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-stone-600">Contract total</dt>
                <dd className="tabular-nums">{fmt(m.totalAmount)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-stone-600">Received</dt>
                <dd className="tabular-nums">{fmt(m.paid)}</dd>
              </div>
              <div className="flex justify-between border-t border-gold/30 pt-2 font-medium">
                <dt className="text-maroon-dark">Still to collect</dt>
                <dd className="tabular-nums">{fmt(m.outstanding)}</dd>
              </div>
            </dl>
            {m.settled && <Badge tone="success">Settled in full</Badge>}
            {m.overdueCount > 0 && <Badge tone="danger">{m.overdueCount} overdue</Badge>}
          </Card>

          {b.contact && (
            <Card className="space-y-2">
              <h2 className="font-display text-xl text-maroon">Family</h2>
              <p className="text-sm text-stone-800">{b.contact.name}</p>
              {b.contact.phone ? (
                <p className="text-sm text-stone-700">{b.contact.phone}</p>
              ) : (
                <p className="text-sm text-stone-600">No phone number was shared.</p>
              )}
            </Card>
          )}
        </div>

        <div>
          <h2 className="mb-3 font-display text-2xl text-maroon">Payment schedule</h2>
          {steps.length === 0 ? (
            <Alert>This booking has nothing to invoice.</Alert>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2">
              {steps.map((kind, i) => {
                const inv = kind === 'ADVANCE' ? advanceInv : finalInv
                const needsAdvanceFirst = kind === 'FINAL' && m.advance > 0 && !advanceInv
                return (
                  <StepCard
                    key={kind}
                    kind={kind}
                    step={i + 1}
                    amount={kind === 'ADVANCE' ? m.advance : m.balance}
                    pct={m.advancePercent}
                    invoice={inv}
                    blocker={needsAdvanceFirst ? 'Issue the advance invoice first.' : null}
                    locked={!live || needsAdvanceFirst}
                    contact={b.contact}
                    vendorName={vendorName}
                    onIssue={setIssue}
                    onPay={setPayTarget}
                  />
                )
              })}
            </div>
          )}
        </div>
      </div>

      <IssueDialog
        key={issue ? `issue-${issue.kind}` : 'issue-none'}
        target={issue}
        bookingId={b.id}
        functionDay={functionDay}
        onClose={() => setIssue(null)}
        onDone={() => {
          setIssue(null)
          load()
        }}
      />
      <RecordPaymentDialog
        key={payTarget ? `pay-${payTarget.id}` : 'pay-none'}
        invoice={payTarget}
        onClose={() => setPayTarget(null)}
        onDone={() => {
          setPayTarget(null)
          load()
        }}
      />
    </>
  )
}