import Footer from '../components/Footer'
import { useAuth } from '../auth/AuthContext'

export default function Dashboard() {
  const { user, logout } = useAuth()

  return (
    <>
      <section className="min-h-[70vh] bg-cream px-4 pb-16 pt-16">
        <div className="mx-auto max-w-3xl rounded-3xl bg-white p-8 gold-border">
          <h1 className="font-display text-3xl text-maroon">Welcome, {user.name}</h1>
          <p className="mt-2 text-gray-600">
            You are logged in as a {user.role === 'HOST' ? 'host (family)' : 'vendor'}.
          </p>
          <button
            type="button"
            onClick={logout}
            className="mt-6 rounded-full border border-gold px-6 py-2 text-maroon"
          >
            Log out
          </button>
        </div>
      </section>
      <Footer />
    </>
  )
}