import { useState } from 'react'
import Dialog from './Dialog'
import { Alert, Button, Input, Textarea } from './ui'
import { useAuth } from '../auth/AuthContext'
import { api } from '../api'
import { METHODS, localToday } from '../data/invoices'
import { fmt } from '../data/pricing'

function QuickReplies({ options, onPick }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((s) => (
        <button
          key={s}
          type="button"
          onClick={() => onPick(s)}
          className="min-h-[36px] rounded-full border border-gold/60 px-3 text-xs text-maroon hover:bg-gold/10"
        >
          {s}
        </button>
      ))}
    </div>
  )
}

// the vendor records money received outside the app
export function RecordPaymentDialog({ invoice, onClose, onDone }) {
  const { token } = useAuth()
  const [amount, setAmount] = useState(invoice ? String(invoice.outstanding) : '')
  const [method, setMethod] = useState('UPI')
  const [paidOn, setPaidOn] = useState(localToday())
  const [reference, setReference] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async () => {
    setError('')
    const n = Number(amount)
    if (!Number.isInteger(n) || n < 1) return setError('Enter the amount in whole rupees')
    if (n > invoice.outstanding) return setError(`Only ${fmt(invoice.outstanding)} is outstanding on this invoice`)
    setBusy(true)
    try {
      await api(`/vendor/invoices/${invoice.id}/payments`, {
        method: 'POST',
        token,
        body: {
          amount: n,
          method,
          paidOn,
          ...(reference.trim() && { reference }),
          ...(note.trim() && { note }),
        },
      })
      onDone()
    } catch (e) {
      setError(e.message)
      setBusy(false)
    }
  }

  return (
    <Dialog open={Boolean(invoice)} onClose={onClose} title="Record a payment">
      {invoice && (
        <div className="space-y-4">
          <p className="text-sm text-stone-700">
            Invoice {invoice.number}: {fmt(invoice.outstanding)} is outstanding. Record only money you have actually
            received.
          </p>

          <div>
            <Input
              label="Amount received (₹)"
              type="number"
              min={1}
              max={invoice.outstanding}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
            <button
              type="button"
              onClick={() => setAmount(String(invoice.outstanding))}
              className="mt-1 text-xs text-maroon underline"
            >
              Use the full outstanding amount
            </button>
          </div>

          <div>
            <p id="method" className="text-sm font-medium text-maroon-dark">
              Paid by
            </p>
            <div role="group" aria-labelledby="method" className="mt-2 flex flex-wrap gap-2">
              {METHODS.map((m) => (
                <button
                  key={m.value}
                  type="button"
                  aria-pressed={method === m.value}
                  onClick={() => setMethod(m.value)}
                  className={`min-h-[44px] rounded-full border px-4 text-sm transition ${
                    method === m.value
                      ? 'border-maroon bg-maroon text-cream'
                      : 'border-gold/60 bg-white text-maroon hover:bg-gold/10'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Date received" type="date" max={localToday()} value={paidOn} onChange={(e) => setPaidOn(e.target.value)} />
            <Input
              label="Reference (optional)"
              hint="UPI id, cheque number"
              maxLength={60}
              value={reference}
              onChange={(e) => setReference(e.target.value)}
            />
          </div>
          <Textarea label="Note (optional)" rows={2} maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} />

          {error && <Alert>{error}</Alert>}
          <div className="flex gap-3">
            <Button busy={busy} onClick={submit}>
              Record payment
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

// a wrong entry is voided with a reason, so the history stays honest
export function VoidPaymentDialog({ payment, onClose, onDone }) {
  const { token } = useAuth()
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async () => {
    setError('')
    if (reason.trim().length < 3) return setError('Give a short reason')
    setBusy(true)
    try {
      await api(`/vendor/payments/${payment.id}/void`, { method: 'PATCH', token, body: { reason } })
      onDone()
    } catch (e) {
      setError(e.message)
      setBusy(false)
    }
  }

  return (
    <Dialog open={Boolean(payment)} onClose={onClose} title="Void this payment">
      {payment && (
        <div className="space-y-4">
          <p className="text-sm text-stone-700">
            The payment of {fmt(payment.amount)} stays in the history, marked as voided, and the invoice balance is
            restored.
          </p>
          <QuickReplies options={['Entered by mistake', 'Wrong amount', 'The payment did not go through']} onPick={setReason} />
          <Textarea label="Reason" rows={2} maxLength={200} value={reason} onChange={(e) => setReason(e.target.value)} />
          {error && <Alert>{error}</Alert>}
          <div className="flex gap-3">
            <Button variant="danger" busy={busy} onClick={submit}>
              Void payment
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

// the family reports a recorded payment that looks wrong
export function ReportPaymentDialog({ payment, onClose, onDone }) {
  const { token } = useAuth()
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async () => {
    setError('')
    if (note.trim().length < 3) return setError('Tell the vendor what is wrong')
    setBusy(true)
    try {
      await api(`/invoices/payments/${payment.id}/ack`, {
        method: 'PATCH',
        token,
        body: { action: 'DISPUTE', note },
      })
      onDone()
    } catch (e) {
      setError(e.message)
      setBusy(false)
    }
  }

  return (
    <Dialog open={Boolean(payment)} onClose={onClose} title="Report a problem">
      {payment && (
        <div className="space-y-4">
          <p className="text-sm text-stone-700">
            The vendor recorded {fmt(payment.amount)} as received. Tell them what does not match, and they can correct it.
          </p>
          <QuickReplies
            options={['I did not make this payment', 'The amount is different', 'The date is wrong']}
            onPick={setNote}
          />
          <Textarea label="What is wrong?" rows={3} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} />
          {error && <Alert>{error}</Alert>}
          <div className="flex gap-3">
            <Button busy={busy} onClick={submit}>
              Send to vendor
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