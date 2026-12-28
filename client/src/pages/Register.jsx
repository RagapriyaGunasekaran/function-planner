import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { Store, Users } from 'lucide-react'
import AuthLayout from '../components/AuthLayout'
import { Alert, Button, Input } from '../components/ui'
import { useAuth } from '../auth/AuthContext'

const roles = [
  { id: 'HOST', label: 'Family (host)', hint: 'Plan a function', icon: Users },
  { id: 'VENDOR', label: 'Service provider', hint: 'Offer services to families', icon: Store },
]

export default function Register() {
  const { user, loading, register } = useAuth()
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', role: 'HOST' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (!loading && user) return <Navigate to="/dashboard" replace />

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await register(form)
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <AuthLayout
      title="Create your account"
      subtitle="It takes less than a minute."
      footer={
        <>
          Already registered?{' '}
          <Link to="/login" className="font-medium text-maroon underline">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <fieldset>
          <legend className="text-sm font-medium text-maroon-dark">I am a</legend>
          <div className="mt-1.5 grid grid-cols-2 gap-3">
            {roles.map((r) => {
              const Icon = r.icon
              const on = form.role === r.id
              return (
                <label
                  key={r.id}
                  className={`flex cursor-pointer flex-col gap-1 rounded-xl border p-3 transition focus-within:ring-2 focus-within:ring-gold/60 ${
                    on ? 'border-maroon bg-gold/15' : 'border-gold/50 bg-white hover:border-maroon'
                  }`}
                >
                  <input
                    type="radio"
                    name="role"
                    value={r.id}
                    checked={on}
                    onChange={set('role')}
                    className="sr-only"
                  />
                  <Icon size={20} className="text-maroon" aria-hidden="true" />
                  <span className="text-sm font-semibold text-maroon-dark">{r.label}</span>
                  <span className="text-xs text-stone-600">{r.hint}</span>
                </label>
              )
            })}
          </div>
        </fieldset>

        <Input label="Full name" value={form.name} onChange={set('name')} required />
        <Input label="Email" type="email" autoComplete="email" value={form.email} onChange={set('email')} required />
        <Input
          label="Mobile number (optional)"
          inputMode="numeric"
          maxLength={10}
          value={form.phone}
          onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value.replace(/\D/g, '') }))}
        />
        <Input
          label="Password"
          type="password"
          autoComplete="new-password"
          hint="At least 8 characters"
          value={form.password}
          onChange={set('password')}
          required
        />
        {error && <Alert>{error}</Alert>}
        <Button type="submit" busy={busy} className="w-full">
          Create account
        </Button>
      </form>
    </AuthLayout>
  )
}