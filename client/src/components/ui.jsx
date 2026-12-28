import { useId } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'

/* ---------- buttons ---------- */
const variants = {
  primary: 'bg-maroon text-cream hover:bg-maroon-dark',
  secondary: 'border border-gold/60 bg-white text-maroon hover:bg-gold/10',
  danger: 'bg-red-700 text-white hover:bg-red-800',
  ghost: 'text-maroon hover:bg-gold/10',
}

export function Spinner({ small = false }) {
  return (
    <span
      role="status"
      aria-label="Loading"
      className={`inline-block animate-spin rounded-full border-2 border-gold border-t-transparent ${
        small ? 'h-4 w-4' : 'h-7 w-7'
      }`}
    />
  )
}

export function Button({ as: Tag = 'button', variant = 'primary', busy = false, className = '', children, ...props }) {
  const extra = Tag === 'button' ? { type: props.type ?? 'button', disabled: props.disabled || busy } : {}
  return (
    <Tag
      {...props}
      {...extra}
      className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-5 text-sm font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-maroon disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${className}`}
    >
      {busy && <Spinner small />}
      {children}
    </Tag>
  )
}

/* ---------- surfaces ---------- */
export function Card({ className = '', children, ...props }) {
  return (
    <div {...props} className={`rounded-2xl border border-gold/30 bg-white p-6 shadow-sm ${className}`}>
      {children}
    </div>
  )
}

const tones = {
  neutral: 'bg-stone-100 text-stone-700',
  success: 'bg-green-100 text-green-800',
  warning: 'bg-amber-100 text-amber-900',
  info: 'bg-blue-100 text-blue-800',
  danger: 'bg-red-100 text-red-800',
}

export function Badge({ tone = 'neutral', children }) {
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${tones[tone]}`}>{children}</span>
  )
}

export function Alert({ tone = 'danger', children }) {
  const style =
    tone === 'success'
      ? 'border-green-200 bg-green-50 text-green-800'
      : 'border-red-200 bg-red-50 text-red-800'
  return (
    <div role={tone === 'success' ? 'status' : 'alert'} className={`rounded-xl border px-4 py-3 text-sm ${style}`}>
      {children}
    </div>
  )
}

export function Photo({ src, className = '', children }) {
  return (
    <div className={`overflow-hidden bg-gradient-to-br from-maroon via-maroon-dark to-gold/70 ${className}`}>
      {src && (
        <img
          src={src}
          alt=""
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover"
          onError={(e) => (e.currentTarget.style.display = 'none')}
        />
      )}
      {children}
    </div>
  )
}

/* ---------- form fields ---------- */
const field =
  'mt-1.5 block w-full rounded-xl border border-gold/60 bg-white px-3.5 text-sm text-stone-900 outline-none transition placeholder:text-stone-500 focus:border-maroon focus:ring-2 focus:ring-gold/60 disabled:bg-stone-100'

function FieldShell({ id, label, hint, error, className, children }) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="text-sm font-medium text-maroon-dark">
          {label}
        </label>
      )}
      {children}
      {error ? (
        <p id={`${id}-msg`} className="mt-1 text-xs text-red-700">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-msg`} className="mt-1 text-xs text-stone-600">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

const aria = (id, error, hint) => ({
  'aria-invalid': error ? true : undefined,
  'aria-describedby': error || hint ? `${id}-msg` : undefined,
})

export function Input({ label, hint, error, className = '', ...props }) {
  const id = useId()
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} className={className}>
      <input id={id} {...aria(id, error, hint)} className={`${field} min-h-[44px]`} {...props} />
    </FieldShell>
  )
}

export function Select({ label, hint, error, className = '', children, ...props }) {
  const id = useId()
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} className={className}>
      <select id={id} {...aria(id, error, hint)} className={`${field} min-h-[44px]`} {...props}>
        {children}
      </select>
    </FieldShell>
  )
}

export function Textarea({ label, hint, error, className = '', ...props }) {
  const id = useId()
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} className={className}>
      <textarea id={id} {...aria(id, error, hint)} className={`${field} py-3`} {...props} />
    </FieldShell>
  )
}

/* ---------- page structure ---------- */
export function PageHeader({ eyebrow, title, subtitle, back, actions }) {
  return (
    <div className="mb-8">
      {back && (
        <Link to={back.to} className="mb-3 inline-flex items-center gap-1 text-sm text-maroon hover:underline">
          <ArrowLeft size={16} aria-hidden="true" /> {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          {eyebrow && <p className="text-sm text-stone-600">{eyebrow}</p>}
          <h1 className="font-display text-3xl text-maroon sm:text-4xl">{title}</h1>
          {subtitle && <p className="mt-1 max-w-2xl text-sm text-stone-600">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  )
}

export function EmptyState({ title, text, action }) {
  return (
    <div className="rounded-2xl border border-dashed border-gold/60 bg-white/60 px-6 py-14 text-center">
      <svg
        viewBox="0 0 64 64"
        width="56"
        height="56"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        className="mx-auto text-gold"
        aria-hidden="true"
      >
        <circle cx="32" cy="32" r="2" fill="currentColor" />
        <path d="M32 6c10 10 10 16 0 26-10-10-10-16 0-26Z" />
        <path d="M58 32c-10 10-16 10-26 0 10-10 16-10 26 0Z" />
        <path d="M32 58c-10-10-10-16 0-26 10 10 10 16 0 26Z" />
        <path d="M6 32c10-10 16-10 26 0-10 10-16 10-26 0Z" />
      </svg>
      <h2 className="mt-4 font-display text-2xl text-maroon">{title}</h2>
      {text && <p className="mx-auto mt-1 max-w-md text-sm text-stone-600">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}