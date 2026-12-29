import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import MonthCalendar, { todayStr } from '../components/MonthCalendar'
import { Alert, Button, Card, EmptyState, Input, PageHeader, Spinner } from '../components/ui'
import { useAuth } from '../auth/AuthContext'
import { api } from '../api'
import { formatDate } from '../data/occasionTypes'

export default function VendorCalendar() {
  const { token } = useAuth()
  const [month, setMonth] = useState(todayStr().slice(0, 7))
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [reason, setReason] = useState('')
  const [busyDate, setBusyDate] = useState('')

  const load = useCallback(
    () =>
      api(`/vendor/calendar?month=${month}`, { token })
        .then(setData)
        .catch((e) => setError(e.message)),
    [month, token]
  )

  useEffect(() => {
    load()
  }, [load])

  const { marks, idByDate } = useMemo(() => {
    const marks = {}
    const idByDate = {}
    data?.unavailable.forEach((u) => {
      const k = u.date.slice(0, 10)
      marks[k] = { ...marks[k], blocked: true }
      idByDate[k] = u.id
    })
    data?.requests.forEach((r) => {
      const k = r.date.slice(0, 10)
      const key = r.status === 'PENDING' ? 'pending' : 'accepted'
      marks[k] = { ...marks[k], [key]: (marks[k]?.[key] || 0) + 1 }
    })
    return { marks, idByDate }
  }, [data])

  const toggle = async (date) => {
    setError('')
    setNotice('')
    setBusyDate(date)
    try {
      if (idByDate[date]) {
        await api(`/vendor/calendar/${idByDate[date]}`, { method: 'DELETE', token })
        setNotice('The date is open again.')
      } else {
        const res = await api('/vendor/calendar', {
          method: 'POST',
          token,
          body: { date, ...(reason.trim() && { reason }) },
        })
        setNotice(
          res.affectedPending
            ? `Date blocked. ${res.affectedPending} pending request(s) for this date cannot be accepted until you unblock it.`
            : 'Date blocked.'
        )
      }
      await load()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusyDate('')
    }
  }

  if (!data && !error) {
    return (
      <div className="flex justify-center py-24">
        <Spinner />
      </div>
    )
  }

  if (data?.needsListing) {
    return (
      <>
        <PageHeader title="Calendar" />
        <EmptyState
          title="Create your listing first"
          text="Your calendar belongs to your listing. Create it, then mark the dates you cannot take."
          action={
            <Button as={Link} to="/listing">
              Create listing
            </Button>
          }
        />
      </>
    )
  }

  return (
    <>
      <PageHeader
        title="Calendar"
        subtitle="Tap a date to block it, for example when you are booked outside this app. Tap it again to open it."
      />

      <div className="grid items-start gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card className="space-y-4">
          <Input
            label="Reason for new blocks (optional)"
            placeholder="For example: booked offline"
            maxLength={100}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          {error && <Alert>{error}</Alert>}
          {notice && <Alert tone="success">{notice}</Alert>}
          <MonthCalendar month={month} onMonthChange={setMonth} marks={marks} onPick={toggle} busyDate={busyDate} />
        </Card>

        <Card>
          <h2 className="font-display text-xl text-maroon">Blocked this month</h2>
          {data?.unavailable.length === 0 ? (
            <p className="mt-3 text-sm text-stone-600">No blocked dates in this month.</p>
          ) : (
            <ul className="mt-3 divide-y divide-gold/20">
              {data?.unavailable.map((u) => (
                <li key={u.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <div>
                    <div className="font-medium">{formatDate(u.date)}</div>
                    {u.reason && <div className="text-xs text-stone-600">{u.reason}</div>}
                  </div>
                  <Button variant="secondary" onClick={() => toggle(u.date.slice(0, 10))}>
                    Unblock
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  )
}