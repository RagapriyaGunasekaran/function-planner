import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Footer from '../components/Footer'
import { useAuth } from '../auth/AuthContext'

const input =
  'w-full rounded-xl border border-gold/50 bg-white px-4 py-3 outline-none focus:ring-2 focus:ring-gold'

const roles = [
  { id: 'HOST', label: 'Family (host)', hint: 'I am planning a function' },
  { id: 'VENDOR', label: 'Service provider', hint: 'I offer services to families' },
]

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', role: 'HOST' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await register(form)
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <section className="min-h-[70vh] bg-cream px-4 pb-16 pt-32">
        <form onSubmit={submit} className="mx-auto max-w-md space-y-4 rounded-3xl bg-white p-8 gold-border">
          <h1 className="font-display text-3xl text-maroon">Create an account</h1>

          <div className="grid grid-cols-2 gap-2">
            {roles.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setForm((f) => ({ ...f, role: r.id }))}
                className={`rounded-xl border p-3 text-left transition ${
                  form.role === r.id ? 'border-gold bg-gold/20 ring-1 ring-gold' : 'border-gray-200 hover:border-gold'
                }`}
              >
                <span className="block text-sm font-semibold text-maroon">{r.label}</span>
                <span className="block text-xs text-gray-600">{r.hint}</span>
              </button>
            ))}
          </div>

          <input className={input} placeholder="Full name" value={form.name} onChange={set('name')} required />
          <input
            className={input}
            type="email"
            placeholder="Email"
            autoComplete="email"
            value={form.email}
            onChange={set('email')}
            required
          />
          <input
            className={input}
            placeholder="Mobile number (optional)"
            inputMode="numeric"
            maxLength={10}
            value={form.phone}
            onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value.replace(/\D/g, '') }))}
          />
          <input
            className={input}
            type="password"
            placeholder="Password (at least 8 characters)"
            autoComplete="new-password"
            value={form.password}
            onChange={set('password')}
            required
          />

          {error && <p className="text-sm text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-full bg-maroon py-3 font-semibold text-gold disabled:opacity-50"
          >
            {busy ? 'Creating account...' : 'Create account'}
          </button>
          <p className="text-center text-sm text-gray-600">
            Already registered?{' '}
            <Link to="/login" className="text-maroon underline">
              Log in
            </Link>
          </p>
        </form>
      </section>
      <Footer />
    </>
  )
}