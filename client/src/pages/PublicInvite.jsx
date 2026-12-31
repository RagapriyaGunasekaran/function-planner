import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { CalendarDays, Check, MapPin } from 'lucide-react'
import { Alert, Button, Photo, Spinner, Textarea } from '../components/ui'
import { api } from '../api'
import { REPLY_CHOICES, calendarHref, replyMeta } from '../data/guests'
import { formatDate, typeOf } from '../data/occasionTypes'

export default function PublicInvite() {
  const { token } = useParams()
  const [inv, setInv] = useState(null)
  const [error, setError] = useState('')
  const [choice, setChoice] = useState('')
  const [note, setNote] = useState('')
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState('')

  // keep invitation pages out of search engines
  useEffect(() => {
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex'
    document.head.appendChild(meta)
    return () => meta.remove()
  }, [])

  useEffect(() => {
    let cancelled = false
    api(`/public/invite/${token}`)
      .then(({ invitation }) => {
        if (cancelled) return
        setInv(invitation)
        setChoice(invitation.reply !== 'PENDING' ? invitation.reply : '')
        setNote(invitation.replyNote ?? '')
      })
      .catch((e) => !cancelled && setError(e.message))
    return () => {
      cancelled = true
    }
  }, [token])

  const send = async () => {
    setFormError('')
    if (!choice) return setFormError('Please choose a reply')
    setBusy(true)
    try {
      const { invitation } = await api(`/public/invite/${token}/reply`, {
        method: 'PATCH',
        body: { reply: choice, ...(note.trim() && { note }) },
      })
      setInv(invitation)
      setEditing(false)
    } catch (e) {
      setFormError(e.message)
    } finally {
      setBusy(false)
    }
  }

  const shell = (children) => (
    <div className="relative min-h-screen overflow-hidden bg-maroon-dark">
      <Photo src={inv ? typeOf(inv.type).image : null} className="absolute inset-0" />
      <div className="absolute inset-0 bg-maroon-dark/80" />
      <main className="relative mx-auto flex min-h-screen max-w-xl flex-col justify-center px-4 py-10">{children}</main>
    </div>
  )

  if (error) {
    return shell(
      <div className="rounded-3xl bg-cream p-8 text-center shadow-2xl">
        <h1 className="font-display text-2xl text-maroon">We could not open this invitation</h1>
        <p className="mt-2 text-sm text-stone-700">{error}. Please ask the host to send the link again.</p>
      </div>
    )
  }
  if (!inv) {
    return shell(
      <div className="flex justify-center">
        <Spinner />
      </div>
    )
  }

  const t = typeOf(inv.type)
  const replied = inv.reply !== 'PENDING'
  const showForm = inv.collectReplies && !inv.closed && (!replied || editing)

  return shell(
    <article className="rounded-3xl border border-gold/60 bg-cream p-6 text-center shadow-2xl sm:p-10">
      <p className="font-tamil text-lg text-gold">வணக்கம்</p>
      <p className="mt-3 text-sm text-stone-700">
        {inv.hostName} warmly invites the <span className="font-medium">{inv.familyName}</span> family to
      </p>
      <h1 className="mt-3 font-display text-4xl text-maroon sm:text-5xl">{inv.title}</h1>
      <p className="mt-1 font-tamil text-sm text-gold">{t.ta}</p>

      <dl className="mx-auto mt-6 flex max-w-xs flex-col gap-3 text-left text-sm text-stone-800">
        <div className="flex items-center gap-3">
          <CalendarDays size={18} className="shrink-0 text-maroon" aria-hidden="true" />
          <div>
            <dt className="sr-only">Date</dt>
            <dd>{formatDate(inv.date)}</dd>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <MapPin size={18} className="shrink-0 text-maroon" aria-hidden="true" />
          <div>
            <dt className="sr-only">City</dt>
            <dd>{inv.city}</dd>
          </div>
        </div>
      </dl>

      <a
        href={calendarHref({ title: inv.title, date: inv.date, city: inv.city })}
        download="invitation.ics"
        className="mt-5 inline-flex min-h-[44px] items-center rounded-xl border border-gold/60 px-4 text-sm text-maroon hover:bg-gold/10"
      >
        Add to calendar
      </a>

      <p className="mt-6 font-tamil text-sm text-stone-700">உங்கள் வருகையை எதிர்பார்க்கிறோம்</p>

      {inv.closed && <p className="mt-6 rounded-xl bg-gold/10 p-3 text-sm text-stone-700">This function has already taken place.</p>}

      {inv.collectReplies && !inv.closed && (
        <section className="mt-8 border-t border-gold/40 pt-6 text-left" aria-label="Your reply">
          {showForm ? (
            <div className="space-y-4">
              <h2 className="text-center font-display text-xl text-maroon">Will you be able to join us?</h2>
              <div role="group" aria-label="Choose a reply" className="grid gap-2">
                {REPLY_CHOICES.map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    aria-pressed={choice === c.value}
                    onClick={() => setChoice(c.value)}
                    className={`flex min-h-[52px] items-center justify-between rounded-xl border px-4 text-left transition ${
                      choice === c.value
                        ? 'border-maroon bg-maroon text-cream'
                        : 'border-gold/60 bg-white text-maroon hover:bg-gold/10'
                    }`}
                  >
                    <span className="text-sm font-medium">{c.label}</span>
                    <span className="font-tamil text-xs opacity-80">{c.ta}</span>
                  </button>
                ))}
              </div>
              <Textarea
                label="A message for the host (optional)"
                rows={2}
                maxLength={200}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
              {formError && <Alert>{formError}</Alert>}
              <div className="flex flex-wrap gap-3">
                <Button busy={busy} onClick={send}>
                  Send my reply
                </Button>
                {editing && (
                  <Button variant="secondary" onClick={() => setEditing(false)}>
                    Cancel
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <div className="text-center">
              <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-maroon text-cream">
                <Check size={20} aria-hidden="true" />
              </span>
              <p className="mt-3 font-display text-xl text-maroon">Thank you</p>
              <p className="text-sm text-stone-700">
                Your reply: <span className="font-medium">{replyMeta[inv.reply].label}</span>
              </p>
              {inv.replyNote && <p className="mt-2 text-sm italic text-stone-600">“{inv.replyNote}”</p>}
              <Button variant="secondary" className="mt-4" onClick={() => setEditing(true)}>
                Change my reply
              </Button>
            </div>
          )}
        </section>
      )}

      <p className="mt-8 text-xs text-stone-500">Demo project. This private link is for your family only.</p>
    </article>
  )
}