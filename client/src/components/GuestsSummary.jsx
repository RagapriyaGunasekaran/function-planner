import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Alert, Button, Card } from './ui'
import { useAuth } from '../auth/AuthContext'
import { api } from '../api'

export default function GuestsSummary({ occasionId }) {
  const { token } = useAuth()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    api(`/invites?occasionId=${occasionId}`, { token })
      .then((d) => !cancelled && setData(d))
      .catch((e) => !cancelled && setError(e.message))
    return () => {
      cancelled = true
    }
  }, [occasionId, token])

  if (error) return <Alert>{error}</Alert>
  if (!data) return null
  const h = data.headcount

  return (
    <Card className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h2 className="font-display text-xl text-maroon">Guests</h2>
        {h.families === 0 ? (
          <p className="mt-1 text-sm text-stone-700">No families invited yet. Add them and send each a personal link.</p>
        ) : (
          <p className="mt-1 text-sm text-stone-700">
            <span className="font-display text-2xl text-maroon tabular-nums">{h.final}</span> expected guests ·{' '}
            {h.families} {h.families === 1 ? 'family' : 'families'} · {h.sent} sent
            {data.occasion.collectReplies && ` · ${h.familiesReplied} replied`}
          </p>
        )}
      </div>
      <Button as={Link} to={`/functions/${occasionId}/guests`}>
        {h.families === 0 ? 'Add guests' : 'Manage guests'}
      </Button>
    </Card>
  )
}