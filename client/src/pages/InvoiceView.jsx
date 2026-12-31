import { useCallback, useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { MessageCircle, Printer } from 'lucide-react'
import InvoiceDocument from '../components/InvoiceDocument'
import ProgressBar from '../components/ProgressBar'
import { RecordPaymentDialog, ReportPaymentDialog, VoidPaymentDialog } from '../components/PaymentDialogs'
import { Alert, Badge, Button, Card, PageHeader, Spinner } from '../components/ui'
import { useAuth } from '../auth/AuthContext'
import useFocusTick from '../hooks/useFocusTick'
import { api } from '../api'
import { dueText, invoiceStatus, kindLabel, whatsappLink } from '../data/invoices'
import { formatDate } from '../data/occasionTypes'
import { fmt } from '../data/pricing'

export default function InvoiceView() {
  const { id } = useParams()
  const { user, token } = useAuth()
  const tick = useFocusTick()
  const isHost = user.role === 'HOST'
  const base = isHost ? '/invoices' : '/vendor/invoices'

  const [doc, setDoc] = useState(null)
  const [error, setError] = useState('')
  const [payTarget, setPayTarget] = useState(null)
  const [voidTarget, setVoidTarget] = useState(null)
  const [reportTarget, setReportTarget] = useState(null)
  const [busyId, setBusyId] = useState(null)
  const [cancelling, setCancelling] = useState(false)
  const [confirmCancel, setConfirmCancel] = useState(false)

  const load = useCallback(
    () =>
      api(`${base}/${id}`, { token })
        .then(setDoc)
        .catch((e) => setError(e.message)),
    [base, id, token]
  )

  useEffect(() => {
    load()
  }, [load, tick])

  if (error && !doc) {
    return (
      <>
        <PageHeader back={{ to: '/dashboard', label: 'Overview' }} title="Invoice" />
        <Alert>{error}</Alert>
      </>
    )
  }
  if (!doc) {
    return (
      <div className="flex justify-center py-24">
        <Spinner />
      </div>
    )
  }

  const { invoice: inv, booking, vendor, occasion, contact } = doc
  const meta = invoiceStatus[inv.status]
  const open = booking.status === 'CONFIRMED' && (inv.status === 'ISSUED' || inv.status === 'PARTLY_PAID')
  const backTo = isHost ? `/functions/${occasion.id}` : `/vendor/bookings/${booking.id}`
  const hasPayments = inv.payments.some((p) => p.status === 'RECORDED')

  const agree = async (pid) => {
    setBusyId(pid)
    setError('')
    try {
      await api(`/invoices/payments/${pid}/ack`, { method: 'PATCH', token, body: { action: 'AGREE' } })
      await load()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusyId(null)
    }
  }

  const cancelInvoice = async () => {
    setCancelling(true)
    setError('')
    try {
      await api(`/vendor/invoices/${inv.id}/cancel`, { method: 'PATCH', token })
      setConfirmCancel(false)
      await load()
    } catch (e) {
      setError(e.message)
    } finally {
      setCancelling(false)
    }
  }

  const paymentActions = (p) => {
    if (p.status !== 'RECORDED') return null
    if (isHost) {
      return (
        <div className="flex flex-wrap gap-2">
          {p.hostAck !== 'AGREED' && (
            <Button variant="secondary" busy={busyId === p.id} onClick={() => agree(p.id)}>
              Agree
            </Button>
          )}
          {p.hostAck !== 'DISPUTED' && (
            <Button variant="secondary" onClick={() => setReportTarget(p)}>
              Report a problem
            </Button>
          )}
        </div>
      )
    }
    return (
      <Button variant="secondary" onClick={() => setVoidTarget(p)}>
        Void
      </Button>
    )
  }

  const shareText = isHost
    ? `Invoice ${inv.number} from ${vendor.name}: ${fmt(inv.amount)}, ${dueText(inv).toLowerCase()}. Paid so far ${fmt(inv.paid)}.`
    : ''
  const remindText = !isHost
    ? `Hello ${contact?.name ?? ''}, a gentle reminder from ${vendor.name}: invoice ${inv.number} has ${fmt(inv.outstanding)} outstanding (${dueText(inv).toLowerCase()}). Thank you.`
    : ''

  return (
    <>
      <div className="print:hidden">
        <PageHeader
          back={{ to: backTo, label: isHost ? 'Function' : 'Booking' }}
          eyebrow={`${kindLabel[inv.kind]} · ${vendor.name}`}
          title={inv.number}
          actions={
            <>
              <Badge tone={meta.tone}>{meta.label}</Badge>
              <Button variant="secondary" onClick={() => window.print()}>
                <Printer size={16} aria-hidden="true" /> Print or save PDF
              </Button>
            </>
          }
        />
        {error && (
          <div className="mb-6">
            <Alert>{error}</Alert>
          </div>
        )}
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[1.4fr_1fr] print:block">
        <InvoiceDocument
          doc={doc}
          viewer={user.role}
          vendorPhone={isHost ? contact?.phone : null}
          paymentActions={paymentActions}
        />

        <div className="space-y-5 lg:sticky lg:top-6 print:hidden">
          <Card className="space-y-3">
            <h2 className="font-display text-xl text-maroon">Payment status</h2>
            <p className={`text-sm ${inv.overdue ? 'font-medium text-red-700' : 'text-stone-700'}`}>{dueText(inv)}</p>
            <ProgressBar value={inv.paid} max={inv.amount} label="Amount received" />
            <p className="text-sm text-stone-700">
              Received <span className="font-medium">{fmt(inv.paid)}</span> of {fmt(inv.amount)}
              {inv.outstanding > 0 && (
                <>
                  {' '}
                  · <span className="font-medium">{fmt(inv.outstanding)}</span> to go
                </>
              )}
            </p>
            {booking.status === 'CANCELLED' && <Alert>This booking was cancelled.</Alert>}
            {inv.status === 'CANCELLED' && booking.status === 'CONFIRMED' && (
              <p className="text-sm text-stone-600">This invoice was cancelled. The vendor can issue a new one.</p>
            )}
          </Card>

          {!isHost && open && (
            <Card className="space-y-3">
              <Button className="w-full" onClick={() => setPayTarget(inv)}>
                Record a payment
              </Button>
              {contact?.phone && inv.outstanding > 0 && (
                <Button
                  as="a"
                  href={whatsappLink(contact.phone, remindText)}
                  target="_blank"
                  rel="noopener noreferrer"
                  variant="secondary"
                  className="w-full"
                >
                  <MessageCircle size={16} aria-hidden="true" /> Remind on WhatsApp
                </Button>
              )}
              {inv.status === 'ISSUED' &&
                !hasPayments &&
                (confirmCancel ? (
                  <div className="space-y-2">
                    <p className="text-sm text-stone-700">Cancel this invoice? You can issue a new one afterwards.</p>
                    <div className="flex gap-2">
                      <Button variant="danger" busy={cancelling} onClick={cancelInvoice}>
                        Yes, cancel
                      </Button>
                      <Button variant="secondary" onClick={() => setConfirmCancel(false)}>
                        Keep it
                      </Button>
                    </div>
                  </div>
                ) : (
                  <Button variant="secondary" className="w-full" onClick={() => setConfirmCancel(true)}>
                    Cancel invoice
                  </Button>
                ))}
            </Card>
          )}

          {isHost && (
            <Card className="space-y-3">
              <h2 className="font-display text-xl text-maroon">Paying this invoice</h2>
              <p className="text-sm text-stone-700">
                Pay the vendor directly. The vendor records each payment here, and you can agree with it or report a
                problem.
              </p>
              {contact?.phone && (
                <p className="rounded-xl bg-gold/10 p-3 text-sm">
                  <span className="font-medium">Vendor contact:</span> {contact.name} · {contact.phone}
                </p>
              )}
              <Button
                as="a"
                href={whatsappLink('', shareText)}
                target="_blank"
                rel="noopener noreferrer"
                variant="secondary"
                className="w-full"
              >
                <MessageCircle size={16} aria-hidden="true" /> Share on WhatsApp
              </Button>
            </Card>
          )}
        </div>
      </div>

      {!isHost && (
        <>
          <RecordPaymentDialog
            key={payTarget ? `pay-${payTarget.id}` : 'pay-none'}
            invoice={payTarget}
            onClose={() => setPayTarget(null)}
            onDone={() => {
              setPayTarget(null)
              load()
            }}
          />
          <VoidPaymentDialog
            key={voidTarget ? `void-${voidTarget.id}` : 'void-none'}
            payment={voidTarget}
            onClose={() => setVoidTarget(null)}
            onDone={() => {
              setVoidTarget(null)
              load()
            }}
          />
        </>
      )}
      {isHost && (
        <ReportPaymentDialog
          key={reportTarget ? `rep-${reportTarget.id}` : 'rep-none'}
          payment={reportTarget}
          onClose={() => setReportTarget(null)}
          onDone={() => {
            setReportTarget(null)
            load()
          }}
        />
      )}
    </>
  )
}