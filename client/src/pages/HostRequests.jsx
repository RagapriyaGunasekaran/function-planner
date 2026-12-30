import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Search } from 'lucide-react'
import RequestCard from '../components/RequestCard'
import { Alert, Button, EmptyState, PageHeader, Select, Spinner } from '../components/ui'
import { useAuth } from '../auth/AuthContext'
import { api } from '../api'
import useFocusTick from '../hooks/useFocusTick'

const isActive = (r) => r.status === 'PENDING' || r.status === 'ACCEPTED'

export default function HostRequests() {
  const { token } = useAuth()
  const tick = useFocusTick()
  const [params, setParams] = useSearchParams()
  const filter = params.get('function') || ''
  const [requests, setRequests] = useState(null)
  const [error, setError] = useState('')

  const load = useCallback(
    () =>
      api('/requests', { token })
        .then((d) => setRequests(d.requests))
        .catch((e) => setError(e.message)),
    [token]
  )

  useEffect(() => {
    load()
  }, [load, tick])

  const cancel = async (id) => {
    setError('')
    try {
      await api(`/requests/${id}/cancel`, { method: 'PATCH', token })
      await load()
    } catch (e) {
      setError(e.message)
    }
  }

  const functions = useMemo(() => {
    const m = new Map()
    ;(requests ?? []).forEach((r) => m.set(r.occasion.id, r.occasion.title))
    return [...m]
  }, [requests])

  if (!requests && !error) {
    return (
      <div className="flex justify-center py-24">
        <Spinner />
      </div>
    )
  }

  const visible = (requests ?? []).filter((r) => !filter || String(r.occasion.id) === filter)
  const active = visible.filter(isActive)
  const closed = visible.filter((r) => !isActive(r))

  return (
    <>
      <PageHeader
        title="Requests"
        subtitle="Track every vendor you have asked for a quotation."
        actions={
          <Button as={Link} to="/browse" variant="secondary">
            <Search size={16} aria-hidden="true" /> Browse vendors
          </Button>
        }
      />

      {error && <Alert>{error}</Alert>}

      {functions.length > 1 && (
        <Select
          label="Function"
          value={filter}
          onChange={(e) => (e.target.value ? setParams({ function: e.target.value }) : setParams({}))}
          className="mb-6 max-w-xs"
        >
          <option value="">All functions</option>
          {functions.map(([id, title]) => (
            <option key={id} value={id}>
              {title}
            </option>
          ))}
        </Select>
      )}

      {visible.length === 0 ? (
        <EmptyState
          title="No requests yet"
          text="Browse vendors, pick one that is free on your date, and request a quotation."
          action={
            <Button as={Link} to="/browse">
              Browse vendors
            </Button>
          }
        />
      ) : (
        <div className="space-y-10">
          {active.length > 0 && (
            <section>
              <h2 className="mb-4 font-display text-2xl text-maroon">Active ({active.length})</h2>
              <div className="space-y-4">
                {active.map((r) => (
                  <RequestCard key={r.id} request={r} onCancel={cancel} showFunction />
                ))}
              </div>
            </section>
          )}
          {closed.length > 0 && (
            <section>
              <h2 className="mb-4 font-display text-2xl text-maroon">Closed ({closed.length})</h2>
              <div className="space-y-4">
                {closed.map((r) => (
                  <RequestCard key={r.id} request={r} onCancel={cancel} showFunction />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </>
  )
}