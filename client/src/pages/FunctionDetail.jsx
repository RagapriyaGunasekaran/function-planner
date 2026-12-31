import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { CalendarDays, MapPin, Pencil, Trash2, Users } from 'lucide-react'
import FunctionForm from '../components/FunctionForm'
import Journey from '../components/Journey'
import RequestCard from '../components/RequestCard'
import { Alert, Badge, Button, Card, PageHeader, Photo, Spinner } from '../components/ui'
import { useAuth } from '../auth/AuthContext'
import { api } from '../api'
import { daysUntil, formatDate, typeOf } from '../data/occasionTypes'
import ComparePanel from '../components/ComparePanel'
import MoneyPanel from '../components/MoneyPanel'
import GuestsSummary from '../components/GuestsSummary'

const COMING = ['Invitation designs', 'Tasks and budget', 'Moi records']

export default function FunctionDetail() {
  const { id } = useParams()
  const { token } = useAuth()
  const navigate = useNavigate()
  const [occasion, setOccasion] = useState(null)
  const [requests, setRequests] = useState([])
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [editing, setEditing] = useState(false)
  const [confirming, setConfirming] = useState(false)

  const loadRequests = useCallback(
    () =>
      api(`/requests?occasionId=${id}`, { token })
        .then((d) => setRequests(d.requests))
        .catch((e) => setError(e.message)),
    [id, token]
  )

  useEffect(() => {
    let cancelled = false
    api(`/occasions/${id}`, { token })
      .then((d) => !cancelled && setOccasion(d.occasion))
      .catch((e) => !cancelled && setError(e.message))
    loadRequests()
    return () => {
      cancelled = true
    }
  }, [id, token, loadRequests])

  const save = async (data) => {
    const d = await api(`/occasions/${id}`, { method: 'PATCH', body: data, token })
    setOccasion(d.occasion)
    setEditing(false)
    if (d.cancelledRequests) {
      setNotice(`The date changed, so ${d.cancelledRequests} active vendor request(s) were cancelled. Request those vendors again.`)
      loadRequests()
    }
  }

  const cancelRequest = async (rid) => {
    setError('')
    try {
      await api(`/requests/${rid}/cancel`, { method: 'PATCH', token })
      await loadRequests()
    } catch (e) {
      setError(e.message)
    }
  }

  const remove = async () => {
    try {
      await api(`/occasions/${id}`, { method: 'DELETE', token })
      navigate('/dashboard', { replace: true })
    } catch (e) {
      setError(e.message)
    }
  }

  if (error && !occasion) {
    return (
      <>
        <PageHeader back={{ to: '/dashboard', label: 'Overview' }} title="Function not found" />
        <Alert>{error}</Alert>
      </>
    )
  }
  if (!occasion) {
    return (
      <div className="flex justify-center py-24">
        <Spinner />
      </div>
    )
  }

  const t = typeOf(occasion.type)
  const d = daysUntil(occasion.date)
  const activeCount = requests.filter((r) => r.status === 'PENDING' || r.status === 'ACCEPTED').length

  return (
    <>
      <PageHeader
        back={{ to: '/dashboard', label: 'Overview' }}
        eyebrow={`${t.label} · ${t.ta}`}
        title={occasion.title}
        actions={
          !editing && (
            <>
              <Button variant="secondary" onClick={() => setEditing(true)}>
                <Pencil size={16} aria-hidden="true" /> Edit
              </Button>
              <Button variant="secondary" onClick={() => setConfirming(true)}>
                <Trash2 size={16} aria-hidden="true" /> Delete
              </Button>
            </>
          )
        }
      />

      <div className="mb-6 space-y-3">
        {error && <Alert>{error}</Alert>}
        {notice && <Alert tone="success">{notice}</Alert>}
      </div>

      {confirming && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm text-red-900">Delete this function and its requests? This cannot be undone.</p>
          <div className="flex gap-2">
            <Button variant="danger" onClick={remove}>
              Yes, delete
            </Button>
            <Button variant="secondary" onClick={() => setConfirming(false)}>
              Keep it
            </Button>
          </div>
        </div>
      )}

      {editing ? (
        <Card className="max-w-xl">
          {activeCount > 0 && (
            <p className="mb-5 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
              You have {activeCount} active vendor request(s). Changing the date will cancel them, because the vendors
              replied for the old date.
            </p>
          )}
          <FunctionForm
            initial={occasion}
            submitLabel="Save changes"
            onSubmit={save}
            onCancel={() => setEditing(false)}
          />
        </Card>
      ) : (
        <div className="space-y-6">
          <section className="relative overflow-hidden rounded-3xl text-cream">
            <Photo src={t.image} className="absolute inset-0" />
            <div className="absolute inset-0 bg-gradient-to-r from-maroon-dark via-maroon-dark/85 to-maroon-dark/40" />
            <div className="relative flex flex-wrap items-end justify-between gap-6 p-6 sm:p-8">
              <dl className="grid gap-3 text-sm sm:grid-cols-3 sm:gap-8">
                <div>
                  <dt className="flex items-center gap-1 text-gold">
                    <CalendarDays size={14} aria-hidden="true" /> Date
                  </dt>
                  <dd>{formatDate(occasion.date)}</dd>
                </div>
                <div>
                  <dt className="flex items-center gap-1 text-gold">
                    <MapPin size={14} aria-hidden="true" /> City
                  </dt>
                  <dd>{occasion.city}</dd>
                </div>
                <div>
                  <dt className="flex items-center gap-1 text-gold">
                    <Users size={14} aria-hidden="true" /> Expected guests
                  </dt>
                  <dd>{occasion.expectedGuests}</dd>
                </div>
              </dl>
              {d >= 0 && (
                <div className="text-right">
                  <div className="font-display text-5xl leading-none text-gold">{d}</div>
                  <div className="text-sm text-cream/85">{d === 1 ? 'day to go' : 'days to go'}</div>
                </div>
              )}
            </div>
          </section>

          <Journey date={occasion.date} />
          <ComparePanel occasionId={occasion.id} watch={requests} />
          <MoneyPanel occasionId={occasion.id} title={occasion.title} watch={requests} />
          <GuestsSummary occasionId={occasion.id} />

          <section>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-2xl text-maroon">Vendor requests</h2>
              <Button as={Link} to="/browse" variant="secondary">
                Browse vendors
              </Button>
            </div>
            {requests.length === 0 ? (
              <p className="rounded-xl border border-dashed border-gold/60 bg-white/60 p-6 text-sm text-stone-600">
                No requests yet. Browse vendors who are free on {formatDate(occasion.date)} and request a quotation.
              </p>
            ) : (
              <div className="space-y-4">
                {requests.map((r) => (
                  <RequestCard key={r.id} request={r} onCancel={cancelRequest} />
                ))}
              </div>
            )}
          </section>

          <Card>
            <h2 className="font-display text-xl text-maroon">Coming next</h2>
            <ul className="mt-4 grid gap-2 sm:grid-cols-2">
              {COMING.map((c) => (
                <li key={c} className="flex items-center justify-between rounded-xl border border-gold/30 px-4 py-3 text-sm">
                  {c} <Badge>Soon</Badge>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      )}
    </>
  )
}