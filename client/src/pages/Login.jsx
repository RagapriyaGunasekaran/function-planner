import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import Footer from '../components/Footer'
import { useAuth } from '../auth/AuthContext'

const input =
  'w-full rounded-xl border border-gold/50 bg-white px-4 py-3 outline-none focus:ring-2 focus:ring-gold'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await login(email, password)
      navigate(location.state?.from || '/dashboard', { replace: true })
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
          <h1 className="font-display text-3xl text-maroon">Log in</h1>
          <input
            className={input}
            type="email"
            placeholder="Email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            className={input}
            type="password"
            placeholder="Password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-full bg-maroon py-3 font-semibold text-gold disabled:opacity-50"
          >
            {busy ? 'Logging in...' : 'Log in'}
          </button>
          <p className="text-center text-sm text-gray-600">
            New here?{' '}
            <Link to="/register" className="text-maroon underline">
              Create an account
            </Link>
          </p>
        </form>
      </section>
      <Footer />
    </>
  )
}