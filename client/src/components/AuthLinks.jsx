import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'

export default function AuthLinks() {
  const { user, loading, logout } = useAuth()
  if (loading) return null

  if (user) {
    return (
      <div className="flex items-center gap-3 text-sm text-cream">
        <Link to="/dashboard" className="max-w-[9rem] truncate hover:text-gold">
          {user.name}
        </Link>
        <button
          type="button"
          onClick={logout}
          className="rounded-full border border-gold px-3 py-1 hover:bg-gold hover:text-maroon-dark"
        >
          Log out
        </button>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-3 text-sm text-cream">
      <Link to="/login" className="hover:text-gold">
        Log in
      </Link>
      <Link to="/register" className="rounded-full bg-gold px-3 py-1 font-semibold text-maroon-dark">
        Register
      </Link>
    </div>
  )
}