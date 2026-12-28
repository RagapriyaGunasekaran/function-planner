import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { CalendarDays, MapPin, Pencil, Trash2, Users } from 'lucide-react'
import FunctionForm from '../components/FunctionForm'
import Journey from '../components/Journey'
import { Alert, Badge, Button, Card, PageHeader, Photo, Spinner } from '../components/ui'
import { useAuth } from '../auth/AuthContext'
import { api } from '../api'
import { daysUntil, formatDate, typeOf } from '../data/occasionTypes'

const COMING = ['Plan and estimate', 'Vendor requests and quotations', 'Guests and invitation', 'Tasks and budget', 'Moi records']

export default function FunctionDetail() {
  const { id } = useParams()
  const { token } = useAuth()
  const navigate = useNavigate()
  const [occasion, setOccasion] = useState(null)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(false)
  const [confirming, setConfirming] = useState(false)

  useEffect(() => {
    let cancelled = false
    api(`/occasions/${id}`, { token })
      .then((d) => !cancelled && setOccasion(d.occasion))
      .catch((e) => !cancelled && setError(e.message))
    return () => {
      cancelled = true
    }
  }, [id, token])

  const save = async (data) => {
    const d = await api(`/occasions/${id}`, { method: 'PATCH', body: data, token })
    setOccasion(d.occasion)
    setEditing(false)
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

      {error && <Alert>{error}</Alert>}

      {confirming && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm text-red-900">Delete this function? This cannot be undone.</p>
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