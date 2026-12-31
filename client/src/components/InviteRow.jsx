import { useState } from 'react'
import { Check, Copy, MessageCircle, Minus, Plus } from 'lucide-react'
import { Badge, Button } from './ui'
import { inviteMessage, inviteUrl, replyMeta, shortDay } from '../data/guests'
import { whatsappLink } from '../data/invoices'

const MARK = [
  { value: 'COMING', label: 'Coming' },
  { value: 'MAYBE', label: 'Not sure' },
  { value: 'NOT_COMING', label: "Can't make it" },
  { value: 'PENDING', label: 'Clear reply' },
]

export default function InviteRow({ invite: i, occasion, busy, onPatch, onRemove, onRegenerate }) {
  const [copied, setCopied] = useState('')
  const [more, setMore] = useState(false)
  const [confirm, setConfirm] = useState('')
  const meta = replyMeta[i.reply]
  const url = inviteUrl(i.token)
  const text = inviteMessage({
    familyName: i.family.name,
    title: occasion.title,
    date: occasion.date,
    city: occasion.city,
    url,
  })

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied('yes')
    } catch {
      setCopied('no')
    }
    setTimeout(() => setCopied(''), 2500)
  }

  return (
    <li className="rounded-2xl border border-gold/30 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-medium text-maroon-dark">{i.family.name}</p>
          <p className="text-xs text-stone-600">
            {[i.family.relation, i.family.phone].filter(Boolean).join(' · ') || 'No details added'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label={`Members of ${i.family.name}`}
            className="flex items-center rounded-xl border border-gold/60"
          >
            <button
              type="button"
              aria-label="Fewer members"
              disabled={busy || i.members <= 1}
              onClick={() => onPatch(i.id, { members: i.members - 1 })}
              className="flex h-11 w-11 items-center justify-center text-maroon disabled:opacity-30"
            >
              <Minus size={16} aria-hidden="true" />
            </button>
            <span className="min-w-[5rem] text-center text-sm tabular-nums">
              {i.members} {i.members === 1 ? 'member' : 'members'}
            </span>
            <button
              type="button"
              aria-label="More members"
              disabled={busy || i.members >= 30}
              onClick={() => onPatch(i.id, { members: i.members + 1 })}
              className="flex h-11 w-11 items-center justify-center text-maroon disabled:opacity-30"
            >
              <Plus size={16} aria-hidden="true" />
            </button>
          </div>
          <Badge tone={meta.tone}>{meta.label}</Badge>
        </div>
      </div>

      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-stone-600">
        <span>{i.sentAt ? `Sent ${shortDay(i.sentAt)}` : 'Not sent yet'}</span>
        {i.openedAt && <span>Opened {shortDay(i.openedAt)}</span>}
        {i.repliedAt && (
          <span>
            {i.repliedBy === 'HOST' ? 'Marked by you' : 'Replied'} {shortDay(i.repliedAt)}
          </span>
        )}
      </div>
      {i.replyNote && <p className="mt-2 rounded-xl bg-gold/10 p-3 text-sm text-stone-800">“{i.replyNote}”</p>}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button
          as="a"
          href={whatsappLink(i.family.phone, text)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => {
            if (!i.sentAt) onPatch(i.id, { sent: true })
          }}
        >
          <MessageCircle size={16} aria-hidden="true" /> Send on WhatsApp
        </Button>
        <Button variant="secondary" onClick={copy}>
          {copied === 'yes' ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
          {copied === 'yes' ? 'Copied' : copied === 'no' ? 'Could not copy' : 'Copy link'}
        </Button>
        <Button variant="ghost" aria-expanded={more} onClick={() => setMore((m) => !m)}>
          {more ? 'Less' : 'More'}
        </Button>
      </div>

      {more && (
        <div className="mt-3 space-y-3 border-t border-gold/20 pt-3">
          <div>
            <p className="text-xs text-stone-600">Record a reply for them, for example after a phone call</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {MARK.map((m) => (
                <button
                  key={m.value}
                  type="button"
                  disabled={busy || i.reply === m.value}
                  onClick={() => onPatch(i.id, { reply: m.value })}
                  className="min-h-[40px] rounded-full border border-gold/60 px-3 text-xs text-maroon hover:bg-gold/10 disabled:opacity-40"
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {confirm === 'regen' ? (
              <>
                <span className="text-sm text-stone-700">The old link will stop working. Continue?</span>
                <Button
                  variant="danger"
                  busy={busy}
                  onClick={async () => {
                    await onRegenerate(i.id)
                    setConfirm('')
                  }}
                >
                  Yes, new link
                </Button>
                <Button variant="secondary" onClick={() => setConfirm('')}>
                  Keep it
                </Button>
              </>
            ) : confirm === 'remove' ? (
              <>
                <span className="text-sm text-stone-700">Remove this family from the function?</span>
                <Button variant="danger" busy={busy} onClick={() => onRemove(i.id)}>
                  Yes, remove
                </Button>
                <Button variant="secondary" onClick={() => setConfirm('')}>
                  Keep it
                </Button>
              </>
            ) : (
              <>
                <Button variant="secondary" onClick={() => setConfirm('regen')}>
                  New link
                </Button>
                <Button variant="secondary" onClick={() => setConfirm('remove')}>
                  Remove
                </Button>
                {i.sentAt && (
                  <Button variant="ghost" onClick={() => onPatch(i.id, { sent: false })}>
                    Mark as not sent
                  </Button>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </li>
  )
}